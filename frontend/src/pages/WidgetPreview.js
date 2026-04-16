import { useState, useEffect, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { ArrowLeft, Globe, Copy, Check, Warning } from "@phosphor-icons/react";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import axios from "axios";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;
const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

export default function WidgetPreview() {
  const [searchParams] = useSearchParams();
  const [config, setConfig] = useState(null);
  const [targetUrl, setTargetUrl] = useState("");
  const [loadedUrl, setLoadedUrl] = useState("");
  const [iframeError, setIframeError] = useState(false);
  const [copied, setCopied] = useState(false);

  const loadConfig = useCallback(async () => {
    try {
      const { data } = await axios.get(`${API}/setup/load`);
      if (data && data.widget_key) {
        setConfig(data);
        // Use website_url or allowed_domains as default preview URL
        const defaultUrl = data.website_url || (data.allowed_domains && data.allowed_domains[0]) || "";
        setTargetUrl(defaultUrl);
      }
    } catch (error) {
      console.error("Failed to load config:", error);
    }
  }, []);

  useEffect(() => { loadConfig(); }, [loadConfig]);

  // Inject widget.js into page (outside iframe)
  useEffect(() => {
    if (!config || !config.widget_key) return;
    // Remove old widget
    const oldScript = document.getElementById("cw-preview-script");
    if (oldScript) oldScript.remove();
    const oldContainer = document.getElementById("cw-container");
    if (oldContainer) oldContainer.remove();

    const script = document.createElement("script");
    script.id = "cw-preview-script";
    script.src = `${BACKEND_URL}/api/widget.js`;
    script.setAttribute("data-widget-key", config.widget_key);
    script.async = true;
    document.body.appendChild(script);

    return () => {
      const s = document.getElementById("cw-preview-script");
      if (s) s.remove();
      const c = document.getElementById("cw-container");
      if (c) c.remove();
      window.__cw_loaded = false;
    };
  }, [config]);

  const loadPreview = () => {
    if (!targetUrl) return;
    let url = targetUrl.trim();
    if (!url.startsWith("http")) url = "https://" + url;
    setLoadedUrl(url);
    setIframeError(false);
  };

  const embedCode = config ? `<script>
(function(){
  var w=document.createElement('script');
  w.src='${BACKEND_URL}/api/widget.js';
  w.setAttribute('data-widget-key','${config.widget_key}');
  w.async=true;
  document.head.appendChild(w);
})();
</script>` : "";

  const copyEmbed = () => {
    navigator.clipboard.writeText(embedCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!config) {
    return (
      <div className="min-h-screen bg-[#f5f3ee] flex items-center justify-center">
        <div className="animate-pulse text-zinc-400 font-body text-sm">Loading...</div>
      </div>
    );
  }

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
            onKeyDown={(e) => e.key === "Enter" && loadPreview()}
            className="h-8 rounded-lg border-zinc-200 text-sm font-mono flex-1 max-w-lg"
            placeholder="https://ewm.10creativesolutions.com/home.php"
          />
          <Button
            onClick={loadPreview}
            className="bg-zinc-900 hover:bg-zinc-800 text-white rounded-lg h-8 px-4 text-xs"
            data-testid="preview-load-btn"
          >
            Load
          </Button>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-zinc-400 font-body">Widget Key:</span>
          <code className="text-xs font-mono text-zinc-600 bg-zinc-100 px-2 py-0.5 rounded">{config.widget_key?.slice(0, 12)}...</code>
        </div>
      </div>

      {/* Main content */}
      <div className="flex-1 relative">
        {!loadedUrl ? (
          <div className="flex flex-col items-center justify-center h-full py-20 px-8">
            <div className="bg-white rounded-2xl shadow-sm border border-zinc-200 p-8 max-w-xl w-full">
              <h2 className="font-heading text-2xl text-zinc-900 mb-2">Widget Preview</h2>
              <p className="text-sm text-zinc-500 font-body mb-6">
                Enter your website URL above and click "Load" to preview the chatbot widget on your website.
                The chatbot widget appears at the bottom-right corner.
              </p>

              {/* Embed instructions */}
              <div className="border border-zinc-200 rounded-xl p-5 mb-6">
                <h3 className="font-heading text-sm text-zinc-900 mb-2">How to install on your website</h3>
                <p className="text-xs text-zinc-500 font-body mb-3">
                  Paste this code before the closing <code className="bg-zinc-100 px-1 rounded text-zinc-700">&lt;/body&gt;</code> tag in your website's HTML:
                </p>
                <div className="relative">
                  <pre className="bg-zinc-950 text-zinc-300 p-4 rounded-lg text-xs font-mono overflow-x-auto leading-relaxed">
                    {embedCode}
                  </pre>
                  <Button
                    variant="outline"
                    onClick={copyEmbed}
                    className="absolute top-2 right-2 h-7 px-2 text-[10px] bg-zinc-800 border-zinc-700 text-zinc-300 hover:bg-zinc-700 rounded"
                    data-testid="copy-embed-btn"
                  >
                    {copied ? <><Check size={10} className="mr-0.5" /> Copied</> : <><Copy size={10} className="mr-0.5" /> Copy</>}
                  </Button>
                </div>
              </div>

              {/* For PHP users */}
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                <div className="flex items-start gap-2">
                  <Warning size={16} className="text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs text-amber-800 font-body font-medium mb-1">For PHP websites (like EWM Portal)</p>
                    <p className="text-xs text-amber-700 font-body leading-relaxed">
                      Add the embed code to your main template file (e.g., <code className="bg-amber-100 px-1 rounded">footer.php</code>, <code className="bg-amber-100 px-1 rounded">template.php</code>, or <code className="bg-amber-100 px-1 rounded">layout.php</code>) before <code className="bg-amber-100 px-1 rounded">&lt;/body&gt;</code>. This ensures the chatbot appears on every page after login.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* The widget.js is already injected and should show at bottom-right */}
            <p className="text-xs text-zinc-400 font-body mt-6 text-center">
              The chatbot widget should be visible at the bottom-right corner of this page.
            </p>
          </div>
        ) : (
          <>
            {/* iframe with user's website */}
            <iframe
              src={loadedUrl}
              className="w-full h-full border-none"
              style={{ minHeight: "calc(100vh - 44px)" }}
              title="Website Preview"
              sandbox="allow-same-origin allow-scripts allow-forms allow-popups"
              onError={() => setIframeError(true)}
              data-testid="preview-iframe"
            />
            {iframeError && (
              <div className="absolute inset-0 flex items-center justify-center bg-white/90">
                <div className="bg-white rounded-xl border border-zinc-200 p-6 max-w-md text-center">
                  <Warning size={32} className="text-amber-500 mx-auto mb-3" />
                  <h3 className="font-heading text-lg text-zinc-900 mb-2">Cannot load in preview</h3>
                  <p className="text-sm text-zinc-500 font-body mb-4">
                    This website blocks iframe loading. To see the widget, add the embed code directly to your website.
                  </p>
                  <Button onClick={copyEmbed} className="bg-zinc-900 text-white rounded-lg h-9 px-5 text-sm">
                    <Copy size={14} className="mr-1" /> Copy Embed Code
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
