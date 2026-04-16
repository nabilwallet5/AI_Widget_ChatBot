import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useAppState } from "../App";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import {
  CheckCircle, SignOut, Gear, Plugs, ChatCircleDots, Code, Lock, ChartBar,
  DownloadSimple, Globe, Database, PlugsConnected, PuzzlePiece, Copy,
} from "@phosphor-icons/react";
import { motion } from "framer-motion";
import axios from "axios";
import { HealthMonitor } from "../components/control-center/HealthMonitor";
import { ConversationList, ChatPanel } from "../components/control-center/ChatComponents";
import { FileManager } from "../components/control-center/FileManager";
import { AnalyticsDashboard } from "../components/control-center/AnalyticsDashboard";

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
    } catch (error) {
      console.error("Failed to load config:", error);
      navigate("/setup");
    }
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
    try {
      await axios.post(`${API}/setup/save`, updated);
    } catch (error) {
      console.error("Failed to save config:", error);
    }
  };

  const runHealth = useCallback(async () => {
    try {
      const { data } = await axios.get(`${API}/health`);
      setChecks(data);
    } catch (error) {
      console.error("Health check failed:", error);
    }
  }, []);

  const loadConvs = useCallback(async () => {
    try {
      const { data } = await axios.get(`${API}/conversations`);
      setConversations(data);
    } catch (error) {
      console.error("Failed to load conversations:", error);
    }
  }, []);

  const loadMsgs = async (cid) => {
    try {
      const { data } = await axios.get(`${API}/messages/${cid}`);
      setMessages(data);
      setActiveConv(cid);
    } catch (error) {
      console.error("Failed to load messages:", error);
    }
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
    } catch (error) {
      console.error("Chat error:", error);
    } finally {
      setSending(false);
    }
  };

  const exportChat = async (fmt) => {
    if (!activeConv) return;
    try {
      const { data } = await axios.post(
        `${API}/export/conversation`,
        { conversation_id: activeConv, format: fmt },
        { responseType: fmt === "json" ? "json" : "blob" }
      );
      const blob = fmt === "json"
        ? new Blob([JSON.stringify(data, null, 2)], { type: "application/json" })
        : new Blob([data]);
      const anchor = document.createElement("a");
      anchor.href = URL.createObjectURL(blob);
      anchor.download = `chat.${fmt}`;
      anchor.click();
      URL.revokeObjectURL(anchor.href);
    } catch (error) {
      console.error("Export failed:", error);
    }
  };

  const loadFiles = useCallback(async () => {
    try {
      const { data } = await axios.get(`${API}/files`);
      setFiles(data);
    } catch (error) {
      console.error("Failed to load files:", error);
    }
  }, []);

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      await axios.post(`${API}/upload`, fd, { headers: { "Content-Type": "multipart/form-data" } });
      loadFiles();
    } catch (error) {
      console.error("Upload failed:", error);
    } finally {
      setUploading(false);
    }
  };

  useEffect(() => {
    if (config && adminAuth && tab === "status") runHealth();
    if (config && adminAuth && tab === "widget") { loadConvs(); loadFiles(); }
  }, [config, adminAuth, tab, runHealth, loadConvs, loadFiles]);

  const handleLogout = () => {
    setAdminAuth(false);
    setAdminPw("");
  };

  const handleNewChat = () => {
    setActiveConv(null);
    setMessages([]);
  };

  const [dbTestResult, setDbTestResult] = useState(null);
  const [dbTesting, setDbTesting] = useState(false);

  const testDbConnection = async () => {
    if (!config) return;
    setDbTesting(true);
    setDbTestResult(null);
    try {
      const { data } = await axios.post(`${API}/test-db-connection`, {
        db_host: config.db_host, db_port: config.db_port, db_name: config.db_name,
        db_user: config.db_user, db_password: config.db_password, search_table: config.search_table
      });
      setDbTestResult({ success: true, ...data });
    } catch (err) {
      setDbTestResult({ success: false, error: err.response?.data?.detail || "Connection failed" });
    } finally {
      setDbTesting(false);
    }
  };

  const downloadWpPlugin = () => {
    window.open(`${API}/wordpress-plugin`, "_blank");
  };

  const openWidgetPreview = () => {
    const key = config?.widget_key || "";
    window.open(`/widget-preview?key=${key}`, "_blank");
  };

  if (!config) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f5f3ee]">
        <div className="animate-pulse text-zinc-400 font-body text-sm">Loading...</div>
      </div>
    );
  }

  if (!adminAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f5f3ee]" data-testid="admin-login-page">
        <div className="bg-white rounded-2xl shadow-sm border border-zinc-200/60 p-8 w-full max-w-sm">
          <div className="flex justify-center mb-4"><Lock size={32} className="text-zinc-400" /></div>
          <h2 className="font-heading text-2xl tracking-tight text-zinc-900 text-center mb-1">Control Center</h2>
          <p className="text-sm text-zinc-400 font-body text-center mb-6">Enter admin password</p>
          {loginError && (
            <div className="bg-red-50 border border-red-200 text-red-600 text-sm px-3 py-2 rounded-lg mb-4 font-body text-center">
              {loginError}
            </div>
          )}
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
  }

  const NAV_ITEMS = [
    { key: "status", icon: CheckCircle, label: "STATUS" },
    { key: "runtime", icon: Gear, label: "RUNTIME" },
    { key: "connectors", icon: Plugs, label: "CONNECTORS" },
    { key: "widget", icon: ChatCircleDots, label: "WIDGET" },
    { key: "embed", icon: Code, label: "EMBED" },
    { key: "analytics", icon: ChartBar, label: "ANALYTICS" },
  ];

  return (
    <div className="min-h-screen bg-[#f5f3ee] flex" data-testid="control-center">
      {/* Sidebar */}
      <div className="w-52 bg-white border-r border-zinc-200 flex flex-col py-6 px-3 shrink-0">
        <div className="flex items-center gap-2 mb-6 px-2">
          <div className="w-7 h-7 rounded-full flex items-center justify-center text-white text-[10px] font-bold"
            style={{ backgroundColor: config.accent_color || "#14746F" }}>
            {config.icon_text || "LS"}
          </div>
          <span className="font-heading text-sm text-zinc-900 truncate">{config.bot_name}</span>
        </div>
        <nav className="space-y-0.5 flex-1">
          {NAV_ITEMS.map(item => (
            <button key={item.key} data-testid={`cc-tab-${item.key}`} onClick={() => setTab(item.key)}
              className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-body uppercase tracking-[0.1em] transition-colors ${
                tab === item.key ? "bg-zinc-100 text-zinc-900 font-medium" : "text-zinc-400 hover:bg-zinc-50"
              }`}>
              <item.icon size={14} weight={tab === item.key ? "bold" : "regular"} /> {item.label}
            </button>
          ))}
        </nav>
        <button onClick={handleLogout} data-testid="cc-logout"
          className="flex items-center gap-2 px-3 py-2 text-xs font-body text-zinc-400 hover:text-red-500 transition-colors">
          <SignOut size={14} /> Logout
        </button>
      </div>

      {/* Main */}
      <div className="flex-1 overflow-auto p-8">
        <motion.div key={tab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.15 }} className="max-w-4xl">

          {tab === "status" && <HealthMonitor checks={checks} onRefresh={runHealth} />}

          {tab === "runtime" && (
            <div data-testid="cc-runtime" className="max-w-lg space-y-4">
              <h2 className="font-heading text-2xl tracking-tight text-zinc-900 mb-4">Runtime</h2>
              <div>
                <Label className="text-sm font-body text-zinc-600 mb-1 block">Runtime URL</Label>
                <Input value={config.runtime_url} onChange={e => saveConfig({ runtime_url: e.target.value })} className="h-10 rounded-lg border-zinc-200 font-mono text-sm" />
              </div>
              <div>
                <Label className="text-sm font-body text-zinc-600 mb-1 block">AI Provider</Label>
                <Select value={config.ai_provider} onValueChange={v => saveConfig({ ai_provider: v })}>
                  <SelectTrigger className="h-10 rounded-lg border-zinc-200"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="placeholder">Placeholder</SelectItem>
                    <SelectItem value="openai">OpenAI</SelectItem>
                    <SelectItem value="anthropic">Anthropic</SelectItem>
                    <SelectItem value="gemini">Gemini</SelectItem>
                    <SelectItem value="ollama">Ollama</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {config.ai_provider !== "placeholder" && (
                <>
                  <div>
                    <Label className="text-sm font-body text-zinc-600 mb-1 block">Model</Label>
                    <Input value={config.ai_model} onChange={e => saveConfig({ ai_model: e.target.value })} className="h-10 rounded-lg border-zinc-200 font-mono text-sm"
                      placeholder={config.ai_provider === "ollama" ? "phi3.5" : "gpt-4o-mini"} />
                  </div>
                  {config.ai_provider === "ollama" && (
                    <div>
                      <Label className="text-sm font-body text-zinc-600 mb-1 block">Ollama endpoint</Label>
                      <Input value={config.custom_api_endpoint} onChange={e => saveConfig({ custom_api_endpoint: e.target.value })}
                        className="h-10 rounded-lg border-zinc-200 font-mono text-sm" placeholder="http://10.10.10.24:11434" />
                      <p className="text-xs text-amber-600 font-body mt-1">Smart fallback: If Ollama unavailable, auto-uses OpenAI as backup.</p>
                    </div>
                  )}
                  {config.ai_provider !== "ollama" && (
                    <div>
                      <Label className="text-sm font-body text-zinc-600 mb-1 block">API key</Label>
                      <Input type="password" value={config.custom_api_key} onChange={e => saveConfig({ custom_api_key: e.target.value })} className="h-10 rounded-lg border-zinc-200" placeholder="Leave empty for default" />
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {tab === "connectors" && (
            <div data-testid="cc-connectors" className="space-y-4">
              <h2 className="font-heading text-2xl tracking-tight text-zinc-900 mb-4">Connectors</h2>
              <div className="bg-white border border-zinc-200 rounded-lg p-4">
                <h3 className="font-heading text-sm text-zinc-900 mb-2">Website URL</h3>
                <Input value={config.website_url} onChange={e => saveConfig({ website_url: e.target.value })} className="h-9 rounded-lg border-zinc-200 font-mono text-sm" placeholder="https://example.com" />
              </div>
              <div className="bg-white border border-zinc-200 rounded-lg p-4">
                <h3 className="font-heading text-sm text-zinc-900 mb-2">FAQ ({(config.faqs || []).length} entries)</h3>
                {(config.faqs || []).map((faq, idx) => (
                  <div key={`cc-faq-${faq.question}-${idx}`} className="bg-zinc-50 rounded-lg p-2 mb-1 text-xs font-body">
                    <b>Q:</b> {faq.question} <br/><span className="text-zinc-500">A: {faq.answer}</span>
                  </div>
                ))}
              </div>
              {/* Database connection test */}
              <div className="bg-white border border-zinc-200 rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <Database size={16} className="text-zinc-500" />
                    <h3 className="font-heading text-sm text-zinc-900">Target Database</h3>
                  </div>
                  <Button onClick={testDbConnection} disabled={dbTesting || !config.db_host}
                    variant="outline" className="border-zinc-200 h-7 text-[10px] rounded-lg" data-testid="test-db-btn">
                    <PlugsConnected size={10} className="mr-1" /> {dbTesting ? "Testing..." : "Test Connection"}
                  </Button>
                </div>
                <p className="text-xs text-zinc-500 font-body mb-2">
                  {config.db_host ? `${config.db_user || ""}@${config.db_host}:${config.db_port || "3306"}/${config.db_name || ""}` : "Not configured"}
                </p>
                {dbTestResult && (
                  <div className={`text-xs font-body px-3 py-2 rounded-lg ${dbTestResult.success ? "bg-green-50 text-green-700 border border-green-200" : "bg-red-50 text-red-600 border border-red-200"}`}>
                    {dbTestResult.success
                      ? `Connected to ${dbTestResult.database}. ${dbTestResult.tables?.length || 0} table(s) found.`
                      : dbTestResult.error}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === "widget" && (
            <div data-testid="cc-widget">
              <h2 className="font-heading text-2xl tracking-tight text-zinc-900 mb-6">Widget & Chat</h2>
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <ChatPanel
                  messages={messages}
                  chatInput={chatInput}
                  setChatInput={setChatInput}
                  onSend={sendMsg}
                  sending={sending}
                  activeConv={activeConv}
                  onExport={exportChat}
                />
                <div className="space-y-4">
                  <ConversationList
                    conversations={conversations}
                    activeConv={activeConv}
                    onSelect={loadMsgs}
                    onNewChat={handleNewChat}
                  />
                  <FileManager files={files} uploading={uploading} onUpload={handleUpload} />
                </div>
              </div>
            </div>
          )}

          {tab === "embed" && (
            <div data-testid="cc-embed">
              <h2 className="font-heading text-2xl tracking-tight text-zinc-900 mb-4">Install Chatbot</h2>
              <p className="text-sm text-zinc-500 font-body mb-6">Choose how to install the chatbot on your website. No source code access needed.</p>

              <div className="mb-4">
                <p className="text-xs text-zinc-400 font-body mb-1">Widget Key</p>
                <code className="bg-zinc-950 text-zinc-300 px-3 py-1.5 rounded-lg text-sm font-mono">{config.widget_key}</code>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                {/* Chrome Extension - Recommended */}
                <div className="border-2 border-zinc-900 rounded-xl p-4 relative">
                  <span className="absolute -top-2 left-3 bg-zinc-900 text-white text-[9px] font-body px-2 py-0.5 rounded-full">RECOMMENDED</span>
                  <h3 className="font-heading text-sm text-zinc-900 mb-1 mt-1">Chrome / Edge Extension</h3>
                  <p className="text-[11px] text-zinc-500 font-body mb-3">No code needed. Auto-injects on your domains.</p>
                  <Button onClick={() => window.open(`${API}/chrome-extension`, "_blank")}
                    className="w-full bg-zinc-900 hover:bg-zinc-800 text-white rounded-lg h-9 text-xs" data-testid="dl-ext-btn">
                    <DownloadSimple size={12} className="mr-1" /> Download Extension (.zip)
                  </Button>
                </div>

                {/* Bookmarklet */}
                <div className="border border-zinc-200 rounded-xl p-4">
                  <h3 className="font-heading text-sm text-zinc-900 mb-1">Bookmarklet</h3>
                  <p className="text-[11px] text-zinc-500 font-body mb-3">Drag to bookmark bar, click to activate.</p>
                  <Button onClick={async () => {
                    try {
                      const { data } = await axios.get(`${API}/bookmarklet`);
                      await navigator.clipboard.writeText(data.bookmarklet);
                      alert("Bookmarklet copied! Create a new bookmark and paste as URL.");
                    } catch (err) { console.error(err); }
                  }} variant="outline" className="w-full border-zinc-200 text-zinc-700 h-9 text-xs rounded-lg" data-testid="bm-copy-btn">
                    <Copy size={12} className="mr-1" /> Copy Bookmarklet
                  </Button>
                </div>

                {/* Tampermonkey */}
                <div className="border border-zinc-200 rounded-xl p-4">
                  <h3 className="font-heading text-sm text-zinc-900 mb-1">Tampermonkey Userscript</h3>
                  <p className="text-[11px] text-zinc-500 font-body mb-3">Auto-runs on configured domains.</p>
                  <Button onClick={() => window.open(`${API}/userscript`, "_blank")}
                    variant="outline" className="w-full border-zinc-200 text-zinc-700 h-9 text-xs rounded-lg" data-testid="dl-us-btn">
                    <DownloadSimple size={12} className="mr-1" /> Download Userscript
                  </Button>
                </div>

                {/* WordPress */}
                <div className="border border-zinc-200 rounded-xl p-4">
                  <h3 className="font-heading text-sm text-zinc-900 mb-1">WordPress Plugin</h3>
                  <p className="text-[11px] text-zinc-500 font-body mb-3">Upload via WP Admin &gt; Plugins.</p>
                  <Button onClick={downloadWpPlugin} variant="outline"
                    className="w-full border-zinc-200 text-zinc-700 h-9 text-xs rounded-lg" data-testid="wp-download-btn">
                    <DownloadSimple size={12} className="mr-1" /> Download Plugin (.zip)
                  </Button>
                </div>
              </div>

              {/* Live Preview */}
              <Button onClick={openWidgetPreview} variant="outline"
                className="border-zinc-200 text-zinc-700 h-10 rounded-lg text-sm mb-6" data-testid="preview-btn">
                <Globe size={14} className="mr-1.5" /> Open Live Preview
              </Button>

              {/* Manual code (collapsed) */}
              <details className="border border-zinc-200 rounded-xl">
                <summary className="px-4 py-3 text-xs text-zinc-500 font-body cursor-pointer hover:bg-zinc-50">
                  Advanced: Manual embed code (for developers with source code access)
                </summary>
                <pre className="bg-zinc-950 text-zinc-300 p-4 text-[11px] font-mono overflow-x-auto leading-relaxed rounded-b-xl">
{`<script>
(function(){
  var w=document.createElement('script');
  w.src='${process.env.REACT_APP_BACKEND_URL}/api/widget.js';
  w.setAttribute('data-widget-key','${config.widget_key || ""}');
  w.async=true;
  document.head.appendChild(w);
})();
</script>`}
                </pre>
              </details>
            </div>
          )}

          {tab === "analytics" && <AnalyticsDashboard />}
        </motion.div>
      </div>
    </div>
  );
}
