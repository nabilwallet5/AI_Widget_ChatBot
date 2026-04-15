import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useAppState } from "../App";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import {
  CheckCircle, WarningCircle, SignOut, Gear, Plugs, ChatCircleDots,
  Code, PaperPlaneTilt, Export, ArrowClockwise, CloudArrowUp, Lock
} from "@phosphor-icons/react";
import { motion } from "framer-motion";
import axios from "axios";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function ControlCenter() {
  const { setActivated, setSetupCompleted } = useAppState();
  const navigate = useNavigate();
  const [config, setConfig] = useState(null);
  const [tab, setTab] = useState("status");
  const [checks, setChecks] = useState(null);
  const [conversations, setConversations] = useState([]);
  const [activeConv, setActiveConv] = useState(null);
  const [messages, setMessages] = useState([]);
  const [chatInput, setChatInput] = useState("");
  const [sending, setSending] = useState(false);
  const [files, setFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [adminAuth, setAdminAuth] = useState(false);
  const [adminPw, setAdminPw] = useState("");
  const [loginError, setLoginError] = useState("");

  const loadConfig = useCallback(async () => {
    try {
      const { data } = await axios.get(`${API}/setup/load`);
      if (data && data.bot_name) setConfig(data);
      else navigate("/setup");
    } catch { navigate("/setup"); }
  }, [navigate]);

  useEffect(() => { loadConfig(); }, [loadConfig]);

  const handleAdminLogin = async (e) => {
    e.preventDefault();
    setLoginError("");
    try {
      await axios.post(`${API}/admin/login`, { password: adminPw });
      setAdminAuth(true);
    } catch (err) {
      setLoginError(err.response?.data?.detail || "Invalid password");
    }
  };

  const saveConfig = async (updates) => {
    if (!config) return;
    const updated = { ...config, ...updates };
    setConfig(updated);
    try { await axios.post(`${API}/setup/save`, updated); } catch {}
  };

  const runHealth = async () => {
    try { const { data } = await axios.get(`${API}/health`); setChecks(data); } catch {}
  };

  const loadConvs = async () => {
    try { const { data } = await axios.get(`${API}/conversations`); setConversations(data); } catch {}
  };

  const loadMsgs = async (cid) => {
    try { const { data } = await axios.get(`${API}/messages/${cid}`); setMessages(data); setActiveConv(cid); } catch {}
  };

  const sendMsg = async () => {
    if (!chatInput.trim() || sending) return;
    setSending(true);
    try {
      const { data } = await axios.post(`${API}/chat`, { message: chatInput, conversation_id: activeConv });
      if (!activeConv) setActiveConv(data.conversation_id);
      setMessages(p => [...p, data.user_message, data.ai_message]);
      setChatInput("");
      loadConvs();
    } catch (err) { console.error("Chat error:", err); }
    finally { setSending(false); }
  };

  const exportChat = async (fmt) => {
    if (!activeConv) return;
    try {
      const { data } = await axios.post(`${API}/export/conversation`, { conversation_id: activeConv, format: fmt }, { responseType: fmt === "json" ? "json" : "blob" });
      const blob = fmt === "json" ? new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }) : new Blob([data]);
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `chat.${fmt}`; a.click();
    } catch {}
  };

  const loadFiles = async () => {
    try { const { data } = await axios.get(`${API}/files`); setFiles(data); } catch {}
  };

  const handleUpload = async (e) => {
    const file = e.target.files?.[0]; if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData(); fd.append("file", file);
      await axios.post(`${API}/upload`, fd, { headers: { "Content-Type": "multipart/form-data" } });
      loadFiles();
    } catch {} finally { setUploading(false); }
  };

  useEffect(() => {
    if (config && adminAuth && tab === "status") runHealth();
    if (config && adminAuth && tab === "widget") { loadConvs(); loadFiles(); }
  }, [config, adminAuth, tab]); // eslint-disable-line

  const handleLogout = () => {
    setAdminAuth(false);
    setAdminPw("");
  };

  if (!config) return <div className="min-h-screen flex items-center justify-center bg-[#f5f3ee]"><div className="animate-pulse text-zinc-400 font-body text-sm">Loading...</div></div>;

  // Admin login gate
  if (!adminAuth) return (
    <div className="min-h-screen flex items-center justify-center bg-[#f5f3ee]" data-testid="admin-login-page">
      <div className="bg-white rounded-2xl shadow-sm border border-zinc-200/60 p-8 w-full max-w-sm">
        <div className="flex justify-center mb-4"><Lock size={32} className="text-zinc-400" /></div>
        <h2 className="font-heading text-2xl tracking-tight text-zinc-900 text-center mb-1">Control Center</h2>
        <p className="text-sm text-zinc-400 font-body text-center mb-6">Enter admin password</p>
        {loginError && <div className="bg-red-50 border border-red-200 text-red-600 text-sm px-3 py-2 rounded-lg mb-4 font-body text-center">{loginError}</div>}
        <form onSubmit={handleAdminLogin} className="space-y-4">
          <Input data-testid="admin-login-input" type="password" value={adminPw} onChange={e => setAdminPw(e.target.value)}
            className="h-11 rounded-lg border-zinc-200 text-center" placeholder="Admin password" required />
          <Button data-testid="admin-login-submit" type="submit" className="w-full h-11 bg-zinc-900 hover:bg-zinc-800 text-white rounded-lg font-body">
            Login
          </Button>
        </form>
      </div>
    </div>
  );

  const si = (s) => s === "ok" ? <CheckCircle size={16} weight="fill" className="text-green-500" /> : <WarningCircle size={16} weight="fill" className="text-amber-500" />;

  return (
    <div className="min-h-screen bg-[#f5f3ee] flex" data-testid="control-center">
      {/* Sidebar */}
      <div className="w-52 bg-white border-r border-zinc-200 flex flex-col py-6 px-3 shrink-0">
        <div className="flex items-center gap-2 mb-6 px-2">
          <div className="w-7 h-7 rounded-full flex items-center justify-center text-white text-[10px] font-bold" style={{ backgroundColor: config.accent_color || "#14746F" }}>
            {config.icon_text || "LS"}
          </div>
          <span className="font-heading text-sm text-zinc-900 truncate">{config.bot_name}</span>
        </div>
        <nav className="space-y-0.5 flex-1">
          {[
            { key: "status", icon: CheckCircle, label: "STATUS" },
            { key: "runtime", icon: Gear, label: "RUNTIME" },
            { key: "connectors", icon: Plugs, label: "CONNECTORS" },
            { key: "widget", icon: ChatCircleDots, label: "WIDGET" },
            { key: "embed", icon: Code, label: "EMBED" },
          ].map(item => (
            <button key={item.key} data-testid={`cc-tab-${item.key}`} onClick={() => setTab(item.key)}
              className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-body uppercase tracking-[0.1em] transition-colors ${
                tab === item.key ? "bg-zinc-100 text-zinc-900 font-medium" : "text-zinc-400 hover:bg-zinc-50"
              }`}>
              <item.icon size={14} weight={tab === item.key ? "bold" : "regular"} /> {item.label}
            </button>
          ))}
        </nav>
        <button onClick={handleLogout} data-testid="cc-logout" className="flex items-center gap-2 px-3 py-2 text-xs font-body text-zinc-400 hover:text-red-500 transition-colors">
          <SignOut size={14} /> Logout
        </button>
      </div>

      {/* Main */}
      <div className="flex-1 overflow-auto p-8">
        <motion.div key={tab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.15 }} className="max-w-4xl">

          {tab === "status" && (
            <div data-testid="cc-status">
              <div className="flex items-center justify-between mb-6">
                <h2 className="font-heading text-2xl tracking-tight text-zinc-900">Status</h2>
                <Button onClick={runHealth} variant="outline" className="border-zinc-200 h-8 text-xs rounded-lg" data-testid="cc-refresh"><ArrowClockwise size={12} className="mr-1" /> Refresh</Button>
              </div>
              {checks ? (
                <div className="space-y-2">
                  {Object.entries(checks).map(([k, v]) => (
                    <div key={k} className="bg-white border border-zinc-200 rounded-lg p-3 flex items-center gap-3">
                      {si(v.status)}
                      <div className="flex-1">
                        <span className="text-sm font-body text-zinc-900 capitalize">{k.replace(/_/g, " ")}</span>
                        <span className={`ml-2 text-xs ${v.status === "ok" ? "text-green-600" : "text-amber-600"}`}>{v.status === "ok" ? "OK" : "Needs attention"}</span>
                      </div>
                      <p className="text-xs text-zinc-400 font-body max-w-xs truncate">{v.message}</p>
                    </div>
                  ))}
                </div>
              ) : <p className="text-sm text-zinc-400 font-body">Loading health checks...</p>}
            </div>
          )}

          {tab === "runtime" && (
            <div data-testid="cc-runtime" className="max-w-lg space-y-4">
              <h2 className="font-heading text-2xl tracking-tight text-zinc-900 mb-4">Runtime</h2>
              <div><Label className="text-sm font-body text-zinc-600 mb-1 block">Runtime URL</Label>
                <Input value={config.runtime_url} onChange={e => saveConfig({ runtime_url: e.target.value })} className="h-10 rounded-lg border-zinc-200 font-mono text-sm" /></div>
              <div><Label className="text-sm font-body text-zinc-600 mb-1 block">AI Provider</Label>
                <Select value={config.ai_provider} onValueChange={v => saveConfig({ ai_provider: v })}>
                  <SelectTrigger className="h-10 rounded-lg border-zinc-200"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="placeholder">Placeholder</SelectItem><SelectItem value="openai">OpenAI</SelectItem>
                    <SelectItem value="anthropic">Anthropic</SelectItem><SelectItem value="gemini">Gemini</SelectItem>
                    <SelectItem value="ollama">Ollama</SelectItem>
                  </SelectContent>
                </Select></div>
              {config.ai_provider !== "placeholder" && (<>
                <div><Label className="text-sm font-body text-zinc-600 mb-1 block">Model</Label>
                  <Input value={config.ai_model} onChange={e => saveConfig({ ai_model: e.target.value })} className="h-10 rounded-lg border-zinc-200 font-mono text-sm" /></div>
                <div><Label className="text-sm font-body text-zinc-600 mb-1 block">API key</Label>
                  <Input type="password" value={config.custom_api_key} onChange={e => saveConfig({ custom_api_key: e.target.value })} className="h-10 rounded-lg border-zinc-200" placeholder="Leave empty for default" /></div>
              </>)}
            </div>
          )}

          {tab === "connectors" && (
            <div data-testid="cc-connectors" className="space-y-4">
              <h2 className="font-heading text-2xl tracking-tight text-zinc-900 mb-4">Connectors</h2>
              <div className="bg-white border border-zinc-200 rounded-lg p-4">
                <h3 className="font-heading text-sm text-zinc-900 mb-2">Website URL</h3>
                <Input value={config.website_url} onChange={e => saveConfig({ website_url: e.target.value })} className="h-9 rounded-lg border-zinc-200 font-mono text-sm" />
              </div>
              <div className="bg-white border border-zinc-200 rounded-lg p-4">
                <h3 className="font-heading text-sm text-zinc-900 mb-2">FAQ ({(config.faqs || []).length} entries)</h3>
                {(config.faqs || []).map((f, i) => (
                  <div key={i} className="bg-zinc-50 rounded-lg p-2 mb-1 text-xs font-body"><b>Q:</b> {f.question} <br/><span className="text-zinc-500">A: {f.answer}</span></div>
                ))}
              </div>
            </div>
          )}

          {tab === "widget" && (
            <div data-testid="cc-widget">
              <h2 className="font-heading text-2xl tracking-tight text-zinc-900 mb-6">Widget & Chat</h2>
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-white border border-zinc-200 rounded-xl flex flex-col" style={{ height: 460 }}>
                  <div className="p-3 border-b border-zinc-100 flex items-center justify-between bg-zinc-50 rounded-t-xl">
                    <span className="text-sm font-heading text-zinc-900">Chat</span>
                    <div className="flex gap-1">{["json", "txt", "csv"].map(f => (
                      <Button key={f} variant="outline" onClick={() => exportChat(f)} disabled={!activeConv}
                        className="h-6 px-2 text-[10px] border-zinc-200 rounded" data-testid={`export-${f}`}><Export size={8} className="mr-0.5" />{f.toUpperCase()}</Button>
                    ))}</div>
                  </div>
                  <div className="flex-1 overflow-auto p-4 space-y-2">
                    {messages.length === 0 && <p className="text-sm text-zinc-400 text-center font-body mt-16">Start a conversation</p>}
                    {messages.map((m, i) => (
                      <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                        <div className={`max-w-[75%] px-3 py-2 rounded-xl text-sm font-body ${m.role === "user" ? "bg-zinc-900 text-white" : "bg-zinc-100 text-zinc-900"}`} data-testid={`msg-${m.role}`}>
                          {m.content}
                        </div>
                      </div>
                    ))}
                    {sending && <div className="flex justify-start"><div className="bg-zinc-100 px-3 py-2 rounded-xl text-sm text-zinc-400 animate-pulse">Thinking...</div></div>}
                  </div>
                  <div className="border-t border-zinc-100 p-3 flex gap-2">
                    <Input data-testid="chat-input" value={chatInput} onChange={e => setChatInput(e.target.value)} onKeyDown={e => e.key === "Enter" && sendMsg()}
                      placeholder="Type a message..." className="h-10 rounded-lg border-zinc-200 flex-1" />
                    <Button onClick={sendMsg} disabled={sending || !chatInput.trim()} className="bg-zinc-900 hover:bg-zinc-800 text-white rounded-lg h-10 px-4" data-testid="chat-send">
                      <PaperPlaneTilt size={16} />
                    </Button>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="bg-white border border-zinc-200 rounded-xl p-3">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-body uppercase tracking-[0.1em] text-zinc-400">Conversations</span>
                      <Button variant="outline" onClick={() => { setActiveConv(null); setMessages([]); }}
                        className="h-6 px-2 text-[10px] border-zinc-200 rounded" data-testid="new-chat">New</Button>
                    </div>
                    <div className="space-y-1 max-h-36 overflow-auto">
                      {conversations.map(c => (
                        <button key={c.id} onClick={() => loadMsgs(c.id)} data-testid={`conv-${c.id}`}
                          className={`w-full text-left px-2 py-1.5 rounded text-xs font-body truncate ${activeConv === c.id ? "bg-zinc-100 text-zinc-900" : "text-zinc-600 hover:bg-zinc-50"}`}>
                          {c.title || "Untitled"}
                        </button>
                      ))}
                      {conversations.length === 0 && <p className="text-xs text-zinc-400 text-center py-2">None yet</p>}
                    </div>
                  </div>
                  <div className="bg-white border border-zinc-200 rounded-xl p-3">
                    <span className="text-xs font-body uppercase tracking-[0.1em] text-zinc-400 mb-2 block">Files</span>
                    <label className="border-2 border-dashed border-zinc-200 rounded-lg p-3 flex flex-col items-center cursor-pointer hover:bg-zinc-50 transition-colors mb-2" data-testid="cc-upload">
                      <CloudArrowUp size={18} className="text-zinc-300 mb-0.5" />
                      <span className="text-[10px] text-zinc-400">{uploading ? "Uploading..." : "Upload"}</span>
                      <input type="file" className="hidden" onChange={handleUpload} disabled={uploading} accept=".pdf,.docx,.pptx,.xlsx,.txt,.csv,.png,.jpg,.jpeg,.gif,.webp" />
                    </label>
                    <div className="space-y-1 max-h-24 overflow-auto">
                      {files.map(f => (
                        <div key={f.id} className="text-[10px] text-zinc-600 bg-zinc-50 rounded px-2 py-1 font-body truncate">{f.original_filename}</div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === "embed" && (
            <div data-testid="cc-embed">
              <h2 className="font-heading text-2xl tracking-tight text-zinc-900 mb-6">Embed</h2>
              <div className="mb-4">
                <p className="text-xs text-zinc-400 font-body mb-1">Widget Key</p>
                <code className="bg-zinc-950 text-zinc-300 px-3 py-1.5 rounded-lg text-sm font-mono">{config.widget_key}</code>
              </div>
              <pre className="bg-zinc-950 text-zinc-300 p-4 rounded-xl text-xs font-mono overflow-x-auto leading-relaxed">
{`<script>
(function(){
  var w=document.createElement('script');
  w.src='${config.runtime_url || ""}/widget.js';
  w.setAttribute('data-widget-key','${config.widget_key || ""}');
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
