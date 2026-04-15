import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Textarea } from "../components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Label } from "../components/ui/label";
import { Switch } from "../components/ui/switch";
import {
  CheckCircle, WarningCircle, SignOut, Gear, Plugs, ChatCircleDots,
  Code, PaperPlaneTilt, Export, Trash, ArrowClockwise, CloudArrowUp
} from "@phosphor-icons/react";
import { motion } from "framer-motion";
import axios from "axios";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function ControlCenter() {
  const { user, logout, getAuthHeader } = useAuth();
  const navigate = useNavigate();
  const [bot, setBot] = useState(null);
  const [tab, setTab] = useState("status");
  const [checks, setChecks] = useState(null);
  const [conversations, setConversations] = useState([]);
  const [activeConv, setActiveConv] = useState(null);
  const [messages, setMessages] = useState([]);
  const [chatInput, setChatInput] = useState("");
  const [sending, setSending] = useState(false);
  const [files, setFiles] = useState([]);
  const [uploading, setUploading] = useState(false);

  const headers = getAuthHeader();

  const loadBot = useCallback(async () => {
    try {
      const { data } = await axios.get(`${API}/bots`, { headers, withCredentials: true });
      if (data.length > 0) setBot(data[0]);
      else navigate("/setup");
    } catch { navigate("/login"); }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { loadBot(); }, [loadBot]);

  const saveBot = async (updates) => {
    if (!bot) return;
    const updated = { ...bot, ...updates };
    setBot(updated);
    try {
      await axios.put(`${API}/bots/${bot.id}`, updated, { headers, withCredentials: true });
    } catch (err) { console.error("Save error:", err); }
  };

  const runHealth = async () => {
    if (!bot) return;
    try {
      const { data } = await axios.get(`${API}/health/${bot.id}`, { headers, withCredentials: true });
      setChecks(data);
    } catch {}
  };

  const loadConversations = async () => {
    if (!bot) return;
    try {
      const { data } = await axios.get(`${API}/conversations/${bot.id}`, { headers, withCredentials: true });
      setConversations(data);
    } catch {}
  };

  const loadMessages = async (convId) => {
    try {
      const { data } = await axios.get(`${API}/messages/${convId}`, { headers, withCredentials: true });
      setMessages(data);
      setActiveConv(convId);
    } catch {}
  };

  const sendMessage = async () => {
    if (!chatInput.trim() || !bot || sending) return;
    setSending(true);
    try {
      const { data } = await axios.post(`${API}/chat/${bot.id}`, {
        message: chatInput, conversation_id: activeConv
      }, { headers, withCredentials: true });
      if (!activeConv) setActiveConv(data.conversation_id);
      setMessages(prev => [...prev, data.user_message, data.ai_message]);
      setChatInput("");
      loadConversations();
    } catch (err) { console.error("Chat error:", err); }
    finally { setSending(false); }
  };

  const exportChat = async (format) => {
    if (!activeConv) return;
    try {
      const { data } = await axios.post(`${API}/export/conversation`, {
        conversation_id: activeConv, format
      }, { headers, withCredentials: true, responseType: format === "json" ? "json" : "blob" });

      const blob = format === "json"
        ? new Blob([JSON.stringify(data, null, 2)], { type: "application/json" })
        : new Blob([data], { type: format === "csv" ? "text/csv" : "text/plain" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `chat_${activeConv}.${format}`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) { console.error("Export error:", err); }
  };

  const loadFiles = async () => {
    if (!bot) return;
    try {
      const { data } = await axios.get(`${API}/files/${bot.id}`, { headers, withCredentials: true });
      setFiles(data);
    } catch {}
  };

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !bot) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      await axios.post(`${API}/upload/${bot.id}`, formData, {
        headers: { ...headers, "Content-Type": "multipart/form-data" }, withCredentials: true
      });
      loadFiles();
    } catch (err) { console.error("Upload error:", err); }
    finally { setUploading(false); }
  };

  useEffect(() => {
    if (bot && tab === "status") runHealth();
    if (bot && tab === "widget") { loadConversations(); loadFiles(); }
  }, [bot, tab]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleLogout = async () => { await logout(); navigate("/login"); };

  if (!bot) return (
    <div className="min-h-screen flex items-center justify-center bg-white">
      <div className="animate-pulse text-[#71717A] font-body">Loading...</div>
    </div>
  );

  const statusIcon = (s) => s === "ok"
    ? <CheckCircle size={18} weight="fill" className="text-[#00C853]" />
    : <WarningCircle size={18} weight="fill" className="text-[#FFD600]" />;

  return (
    <div className="min-h-screen bg-white flex" data-testid="control-center">
      {/* Sidebar */}
      <div className="w-56 border-r border-[#E4E4E7] bg-[#FAFAFA] flex flex-col py-6 px-4 shrink-0">
        <div className="flex items-center gap-2 mb-8 px-2">
          <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold"
            style={{ backgroundColor: bot.accent_color || "#0052FF" }}>
            {bot.icon_text || "SA"}
          </div>
          <span className="font-heading text-sm text-[#0A0A0A] truncate">{bot.bot_name}</span>
        </div>
        <nav className="space-y-0.5 flex-1">
          {[
            { key: "status", icon: CheckCircle, label: "STATUS" },
            { key: "runtime", icon: Gear, label: "RUNTIME" },
            { key: "connectors", icon: Plugs, label: "CONNECTORS" },
            { key: "widget", icon: ChatCircleDots, label: "WIDGET" },
            { key: "embed", icon: Code, label: "EMBED" },
          ].map(item => (
            <button key={item.key} data-testid={`cc-tab-${item.key}`}
              onClick={() => setTab(item.key)}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-xs font-body uppercase tracking-[0.1em] transition-colors duration-200 ${
                tab === item.key ? "bg-white border border-[#E4E4E7] text-[#0A0A0A] font-medium shadow-sm" : "text-[#71717A] hover:bg-white/60"
              }`}>
              <item.icon size={16} weight={tab === item.key ? "bold" : "regular"} />
              {item.label}
            </button>
          ))}
        </nav>
        <button onClick={handleLogout} data-testid="cc-logout-button"
          className="flex items-center gap-2 px-3 py-2 text-xs font-body text-[#71717A] hover:text-red-600 transition-colors">
          <SignOut size={16} /> Logout
        </button>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-auto">
        <motion.div key={tab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}
          className="p-8 max-w-4xl">

          {/* STATUS TAB */}
          {tab === "status" && (
            <div data-testid="cc-status-tab">
              <h2 className="font-heading text-2xl tracking-tight text-[#0A0A0A] mb-6">Health Status</h2>
              <Button onClick={runHealth} variant="outline" className="mb-6 border-[#E4E4E7] rounded-md h-9 text-sm" data-testid="cc-refresh-health">
                <ArrowClockwise size={14} className="mr-1" /> Refresh
              </Button>
              {checks ? (
                <div className="space-y-2">
                  {Object.entries(checks).map(([key, val]) => (
                    <div key={key} className="border border-[#E4E4E7] rounded-md p-3 flex items-center gap-3">
                      {statusIcon(val.status)}
                      <div className="flex-1">
                        <span className="text-sm font-body text-[#0A0A0A] capitalize">{key.replace(/_/g, " ")}</span>
                      </div>
                      <span className={`text-xs font-body ${val.status === "ok" ? "text-[#00C853]" : "text-[#FFD600]"}`}>
                        {val.status === "ok" ? "OK" : "Attention"}
                      </span>
                    </div>
                  ))}
                </div>
              ) : <p className="text-sm text-[#71717A] font-body">Click refresh to run health checks.</p>}
            </div>
          )}

          {/* RUNTIME TAB */}
          {tab === "runtime" && (
            <div data-testid="cc-runtime-tab" className="space-y-5 max-w-lg">
              <h2 className="font-heading text-2xl tracking-tight text-[#0A0A0A] mb-6">Runtime Configuration</h2>
              <div>
                <Label className="text-sm font-body text-[#0A0A0A] mb-1.5 block">Runtime base URL</Label>
                <Input value={bot.runtime_url || ""} onChange={e => saveBot({ runtime_url: e.target.value })}
                  className="h-10 rounded-md border-[#E4E4E7] font-mono text-sm" data-testid="cc-runtime-url" />
              </div>
              <div>
                <Label className="text-sm font-body text-[#0A0A0A] mb-1.5 block">AI Provider</Label>
                <Select value={bot.ai_provider || "openai"} onValueChange={v => saveBot({ ai_provider: v })}>
                  <SelectTrigger className="h-10 rounded-md border-[#E4E4E7]" data-testid="cc-ai-provider">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="openai">OpenAI</SelectItem>
                    <SelectItem value="anthropic">Anthropic</SelectItem>
                    <SelectItem value="gemini">Gemini</SelectItem>
                    <SelectItem value="ollama">Ollama</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-sm font-body text-[#0A0A0A] mb-1.5 block">Model</Label>
                <Input value={bot.ai_model || ""} onChange={e => saveBot({ ai_model: e.target.value })}
                  className="h-10 rounded-md border-[#E4E4E7] font-mono text-sm" data-testid="cc-ai-model" />
              </div>
              <div>
                <Label className="text-sm font-body text-[#0A0A0A] mb-1.5 block">Custom API key</Label>
                <Input type="password" value={bot.custom_api_key || ""} onChange={e => saveBot({ custom_api_key: e.target.value })}
                  className="h-10 rounded-md border-[#E4E4E7]" placeholder="Leave empty for default" data-testid="cc-api-key" />
              </div>
            </div>
          )}

          {/* CONNECTORS TAB */}
          {tab === "connectors" && (
            <div data-testid="cc-connectors-tab" className="space-y-5">
              <h2 className="font-heading text-2xl tracking-tight text-[#0A0A0A] mb-6">Connectors</h2>
              <div className="border border-[#E4E4E7] rounded-md p-4">
                <h3 className="font-heading text-sm text-[#0A0A0A] mb-2">Website URL</h3>
                <Input value={bot.website_url || ""} onChange={e => saveBot({ website_url: e.target.value })}
                  className="h-10 rounded-md border-[#E4E4E7] font-mono text-sm" placeholder="https://example.com" />
              </div>
              <div className="border border-[#E4E4E7] rounded-md p-4">
                <h3 className="font-heading text-sm text-[#0A0A0A] mb-2">REST API</h3>
                <Input value={bot.rest_api_url || ""} onChange={e => saveBot({ rest_api_url: e.target.value })}
                  className="h-10 rounded-md border-[#E4E4E7] font-mono text-sm" placeholder="https://api.example.com" />
              </div>
              <div className="border border-[#E4E4E7] rounded-md p-4">
                <h3 className="font-heading text-sm text-[#0A0A0A] mb-2">FAQ Entries ({(bot.faqs || []).length})</h3>
                {(bot.faqs || []).map((f, i) => (
                  <div key={i} className="bg-[#FAFAFA] rounded-md p-2 mb-2 text-xs">
                    <p className="font-medium text-[#0A0A0A]">Q: {f.question}</p>
                    <p className="text-[#71717A]">A: {f.answer}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* WIDGET TAB - Chat + Files */}
          {tab === "widget" && (
            <div data-testid="cc-widget-tab">
              <h2 className="font-heading text-2xl tracking-tight text-[#0A0A0A] mb-6">Widget & Chat</h2>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Chat Area */}
                <div className="lg:col-span-2 border border-[#E4E4E7] rounded-md flex flex-col" style={{ height: 480 }}>
                  <div className="p-3 border-b border-[#E4E4E7] flex items-center justify-between bg-[#FAFAFA]">
                    <span className="text-sm font-heading text-[#0A0A0A]">Chat Preview</span>
                    <div className="flex gap-1">
                      {["json", "txt", "csv"].map(fmt => (
                        <Button key={fmt} variant="outline" onClick={() => exportChat(fmt)} disabled={!activeConv}
                          className="h-7 px-2 text-[10px] border-[#E4E4E7] rounded-md" data-testid={`export-${fmt}`}>
                          <Export size={10} className="mr-0.5" /> {fmt.toUpperCase()}
                        </Button>
                      ))}
                    </div>
                  </div>
                  <div className="flex-1 overflow-auto p-4 space-y-3">
                    {messages.length === 0 && (
                      <p className="text-sm text-[#71717A] text-center font-body mt-10">
                        Start a conversation to test your bot.
                      </p>
                    )}
                    {messages.map((m, i) => (
                      <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                        <div className={`max-w-[70%] px-3 py-2 rounded-lg text-sm font-body ${
                          m.role === "user"
                            ? "bg-[#0052FF] text-white"
                            : "bg-[#FAFAFA] border border-[#E4E4E7] text-[#0A0A0A]"
                        }`} data-testid={`chat-message-${m.role}`}>
                          {m.content}
                        </div>
                      </div>
                    ))}
                    {sending && (
                      <div className="flex justify-start">
                        <div className="bg-[#FAFAFA] border border-[#E4E4E7] px-3 py-2 rounded-lg text-sm text-[#71717A]">
                          Thinking...
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="border-t border-[#E4E4E7] p-3 flex gap-2">
                    <Input
                      data-testid="chat-input"
                      value={chatInput}
                      onChange={e => setChatInput(e.target.value)}
                      onKeyDown={e => e.key === "Enter" && sendMessage()}
                      placeholder="Type a message..."
                      className="h-10 rounded-md border-[#E4E4E7] flex-1"
                    />
                    <Button onClick={sendMessage} disabled={sending || !chatInput.trim()}
                      className="bg-[#0052FF] hover:bg-[#003ECC] text-white rounded-md h-10 px-4" data-testid="chat-send-button">
                      <PaperPlaneTilt size={16} />
                    </Button>
                  </div>
                </div>

                {/* Sidebar: Conversations + Files */}
                <div className="space-y-4">
                  <div className="border border-[#E4E4E7] rounded-md p-3">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-body uppercase tracking-[0.1em] text-[#71717A]">Conversations</span>
                      <Button variant="outline" onClick={() => { setActiveConv(null); setMessages([]); }}
                        className="h-6 px-2 text-[10px] border-[#E4E4E7] rounded" data-testid="new-chat-button">New</Button>
                    </div>
                    <div className="space-y-1 max-h-40 overflow-auto">
                      {conversations.map(c => (
                        <button key={c.id} onClick={() => loadMessages(c.id)}
                          data-testid={`conv-${c.id}`}
                          className={`w-full text-left px-2 py-1.5 rounded text-xs font-body truncate transition-colors ${
                            activeConv === c.id ? "bg-[#0052FF]/10 text-[#0052FF]" : "text-[#0A0A0A] hover:bg-[#FAFAFA]"
                          }`}>
                          {c.title || "Untitled"}
                        </button>
                      ))}
                      {conversations.length === 0 && (
                        <p className="text-xs text-[#71717A] text-center py-2">No conversations yet.</p>
                      )}
                    </div>
                  </div>

                  <div className="border border-[#E4E4E7] rounded-md p-3">
                    <span className="text-xs font-body uppercase tracking-[0.1em] text-[#71717A] mb-2 block">Uploaded Files</span>
                    <label className="border-2 border-dashed border-[#E4E4E7] rounded-lg p-4 flex flex-col items-center cursor-pointer hover:bg-[#FAFAFA] transition-colors mb-2" data-testid="cc-file-upload">
                      <CloudArrowUp size={20} className="text-[#71717A] mb-1" />
                      <span className="text-xs text-[#71717A]">{uploading ? "Uploading..." : "Upload file"}</span>
                      <input type="file" className="hidden" onChange={handleUpload} disabled={uploading}
                        accept=".pdf,.docx,.pptx,.xlsx,.txt,.csv,.png,.jpg,.jpeg,.gif,.webp" />
                    </label>
                    <div className="space-y-1 max-h-32 overflow-auto">
                      {files.map(f => (
                        <div key={f.id} className="flex items-center gap-1 text-xs text-[#0A0A0A] bg-[#FAFAFA] rounded px-2 py-1.5">
                          <CloudArrowUp size={10} className="text-[#0052FF] shrink-0" />
                          <span className="truncate flex-1">{f.original_filename}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* EMBED TAB */}
          {tab === "embed" && (
            <div data-testid="cc-embed-tab">
              <h2 className="font-heading text-2xl tracking-tight text-[#0A0A0A] mb-6">Embed Code</h2>
              <div className="mb-6">
                <p className="text-xs text-[#71717A] font-body mb-2">Widget Key</p>
                <code className="bg-zinc-950 text-zinc-300 px-3 py-1.5 rounded-md text-sm font-mono" data-testid="widget-key-display">
                  {bot.widget_key}
                </code>
              </div>
              <pre className="bg-zinc-950 text-zinc-300 p-4 rounded-md text-xs font-mono overflow-x-auto leading-relaxed" data-testid="embed-snippet">
{`<script>
(function(){
  var w=document.createElement('script');
  w.src='${bot.runtime_url || ""}/widget.js';
  w.setAttribute('data-widget-key','${bot.widget_key || ""}');
  w.async=true;
  document.head.appendChild(w);
})();
</script>`}
              </pre>
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
}
