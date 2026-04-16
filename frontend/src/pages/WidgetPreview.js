import { useState, useEffect, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { ArrowLeft, Globe, Copy, Check, Warning, Rocket } from "@phosphor-icons/react";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import axios from "axios";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;
const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

export default function WidgetPreview() {
  const [searchParams] = useSearchParams();
  const [config, setConfig] = useState(null);
  const [targetUrl, setTargetUrl] = useState("");
  const [proxyUrl, setProxyUrl] = useState("");
  const [loadedUrl, setLoadedUrl] = useState("");
  const [copied, setCopied] = useState(false);
  const [activating, setActivating] = useState(false);

  const loadConfig = useCallback(async () => {
    try {
      const { data } = await axios.get(`${API}/setup/load`);
      if (data && data.widget_key) {
        setConfig(data);
        const defaultUrl = data.target_app_domain || data.website_url || "";
        setTargetUrl(defaultUrl);
      }
    } catch (error) {
      console.error("Failed to load config:", error);
    }
  }, []);

  useEffect(() => { loadConfig(); }, [loadConfig]);

  const activateProxy = async () => {
    if (!targetUrl.trim()) return;
    setActivating(true);
    try {
      // Save the target domain first
      if (config) {
        await axios.post(`${API}/setup/save`, { ...config, target_app_domain: targetUrl, website_url: targetUrl });
      }
      const { data } = await axios.post(`${API}/proxy/activate`);
      setProxyUrl(data.proxy_url);
      setLoadedUrl(data.proxy_url);
    } catch (error) {
      console.error("Proxy activation failed:", error);
    } finally {
      setActivating(false);
    }
  };

  const copyUrl = () => {
    navigator.clipboard.writeText(proxyUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Also inject widget on this page
  useEffect(() => {
    if (!config || !config.widget_key) return;
    const old = document.getElementById("cw-preview-script");
    if (old) old.remove();
    const c = document.getElementById("cw-container");
    if (c) c.remove();
    window.__cw_loaded = false;

    const script = document.createElement("script");
    script.id = "cw-preview-script";
    script.src = `${BACKEND_URL}/api/widget.js`;
    script.setAttribute("data-widget-key", config.widget_key);
    script.async = true;
    document.body.appendChild(script);

    return () => {
      const s = document.getElementById("cw-preview-script");
      if (s) s.remove();
      const cont = document.getElementById("cw-container");
      if (cont) cont.remove();
      window.__cw_loaded = false;
    };
  }, [config]);

  return (
    <div className="min-h-screen bg-[#f5f3ee] flex flex-col" data-testid="widget-preview-page">
      {/* Top bar */}
      <div className="bg-white border-b border-zinc-200 px-4 py-2.5 flex items-center gap-4 shrink-0">
        <a href="/control-center" className="text-zinc-400 hover:text-zinc-700 transition-colors">
          <ArrowLeft size={18} />
        </a>
        <div className="flex items-center gap-2 flex-1">
          <Globe size={16} className="text-zinc-400" />
          <Input
            data-testid="preview-url-input"
            value={targetUrl}
            onChange={(e) => setTargetUrl(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && activateProxy()}
            className="h-8 rounded-lg border-zinc-200 text-sm font-mono flex-1 max-w-lg"
            placeholder="https://ewm.10creativesolutions.com/home.php"
          />
          <Button
            onClick={activateProxy}
            disabled={activating || !targetUrl.trim()}
            className="bg-zinc-900 hover:bg-zinc-800 text-white rounded-lg h-8 px-4 text-xs"
            data-testid="preview-activate-btn"
          >
            <Rocket size={12} className="mr-1" /> {activating ? "Loading..." : "Plug In Chatbot"}
          </Button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 relative">
        {!loadedUrl ? (
          <div className="flex flex-col items-center justify-center h-full py-20 px-8">
            <div className="bg-white rounded-2xl shadow-sm border border-zinc-200 p-8 max-w-xl w-full">
              <h2 className="font-heading text-3xl text-zinc-900 mb-2">Plug In Chatbot</h2>
              <p className="text-sm text-zinc-500 font-body mb-6">
                Enter your website/app URL above and click "Plug In Chatbot". The AI chatbot will automatically appear on your website — no code changes needed.
              </p>

              <div className="space-y-3 mb-6">
                <div className="flex items-start gap-3 bg-zinc-50 border border-zinc-100 rounded-lg p-3">
                  <span className="w-6 h-6 rounded-full bg-zinc-900 text-white text-xs flex items-center justify-center shrink-0 mt-0.5">1</span>
                  <p className="text-sm text-zinc-700 font-body">Enter your website/app URL</p>
                </div>
                <div className="flex items-start gap-3 bg-zinc-50 border border-zinc-100 rounded-lg p-3">
                  <span className="w-6 h-6 rounded-full bg-zinc-900 text-white text-xs flex items-center justify-center shrink-0 mt-0.5">2</span>
                  <p className="text-sm text-zinc-700 font-body">Click "Plug In Chatbot" — done!</p>
                </div>
                <div className="flex items-start gap-3 bg-zinc-50 border border-zinc-100 rounded-lg p-3">
                  <span className="w-6 h-6 rounded-full bg-zinc-900 text-white text-xs flex items-center justify-center shrink-0 mt-0.5">3</span>
                  <p className="text-sm text-zinc-700 font-body">Chatbot appears on all pages <strong>except login page</strong></p>
                </div>
              </div>

              <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3">
                <p className="text-xs text-emerald-700 font-body">
                  No source code needed. No browser extension. No embed code. Just enter the URL.
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-col h-full">
            {/* Proxy URL bar */}
            {proxyUrl && (
              <div className="bg-emerald-50 border-b border-emerald-200 px-4 py-2 flex items-center gap-3">
                <Check size={16} className="text-emerald-600" />
                <span className="text-xs text-emerald-800 font-body flex-1">
                  Chatbot is active! Share this URL:
                  <code className="bg-emerald-100 px-2 py-0.5 rounded ml-1 font-mono text-[11px]">{proxyUrl}</code>
                </span>
                <Button onClick={copyUrl} variant="outline" className="h-6 px-2 text-[10px] border-emerald-300 text-emerald-700 rounded">
                  {copied ? <Check size={10} /> : <Copy size={10} />}
                </Button>
              </div>
            )}
            <iframe
              src={loadedUrl}
              className="flex-1 w-full border-none"
              style={{ minHeight: "calc(100vh - 88px)" }}
              title="Website with Chatbot"
              data-testid="proxy-iframe"
            />
          </div>
        )}
      </div>
    </div>
  );
}
