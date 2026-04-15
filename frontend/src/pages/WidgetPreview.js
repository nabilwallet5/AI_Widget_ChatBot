import { useState, useEffect, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import axios from "axios";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function WidgetPreview() {
  const [searchParams] = useSearchParams();
  const [config, setConfig] = useState(null);
  const [error, setError] = useState("");

  const widgetKey = searchParams.get("key") || "";

  const loadConfig = useCallback(async () => {
    if (!widgetKey) {
      // Load from setup config
      try {
        const { data } = await axios.get(`${API}/setup/load`);
        if (data && data.widget_key) {
          setConfig(data);
        } else {
          setError("No widget configured. Complete setup first.");
        }
      } catch (err) {
        console.error("Failed to load config:", err);
        setError("Failed to load widget configuration.");
      }
    } else {
      try {
        const { data } = await axios.get(`${API}/widget/config/${widgetKey}`);
        setConfig({ ...data, widget_key: widgetKey });
      } catch (err) {
        console.error("Failed to load widget config:", err);
        setError("Widget not found.");
      }
    }
  }, [widgetKey]);

  useEffect(() => { loadConfig(); }, [loadConfig]);

  useEffect(() => {
    if (!config || !config.widget_key) return;
    // Inject widget.js
    const existing = document.getElementById("cw-preview-script");
    if (existing) existing.remove();
    const cw = document.getElementById("cw-container");
    if (cw) cw.remove();

    const script = document.createElement("script");
    script.id = "cw-preview-script";
    script.src = `${process.env.REACT_APP_BACKEND_URL}/api/widget.js`;
    script.setAttribute("data-widget-key", config.widget_key);
    script.async = true;
    document.body.appendChild(script);

    return () => {
      const s = document.getElementById("cw-preview-script");
      if (s) s.remove();
      const c = document.getElementById("cw-container");
      if (c) c.remove();
    };
  }, [config]);

  if (error) {
    return (
      <div className="min-h-screen bg-zinc-100 flex items-center justify-center" data-testid="widget-preview-error">
        <div className="bg-white rounded-xl p-8 shadow-sm border border-zinc-200 text-center">
          <p className="text-red-500 font-body">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white" data-testid="widget-preview-page">
      {/* Simulated website */}
      <header className="border-b border-zinc-200 px-8 py-4 flex items-center justify-between bg-white">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-zinc-900 flex items-center justify-center text-white text-xs font-bold">
            {config?.icon_text || "W"}
          </div>
          <span className="font-heading text-lg text-zinc-900">{config?.bot_name || "Website"}</span>
        </div>
        <nav className="flex gap-6 text-sm text-zinc-500 font-body">
          <span>Home</span><span>About</span><span>Products</span><span>Contact</span>
        </nav>
      </header>
      <main className="max-w-4xl mx-auto px-8 py-16">
        <h1 className="font-heading text-4xl text-zinc-900 mb-4">Widget Preview</h1>
        <p className="text-zinc-500 font-body text-base mb-8 max-w-lg">
          This is a simulated page showing how the chatbot widget appears on your website.
          The widget should appear in the bottom-right (or bottom-left) corner.
        </p>
        <div className="bg-zinc-50 border border-zinc-200 rounded-xl p-6 mb-6">
          <h2 className="font-heading text-lg text-zinc-900 mb-2">Sample Content</h2>
          <p className="text-sm text-zinc-600 font-body leading-relaxed">
            Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor
            incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud
            exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.
          </p>
        </div>
        <div className="grid grid-cols-3 gap-4">
          {["Feature A", "Feature B", "Feature C"].map((f) => (
            <div key={f} className="border border-zinc-200 rounded-lg p-4">
              <h3 className="font-heading text-sm text-zinc-900 mb-1">{f}</h3>
              <p className="text-xs text-zinc-500 font-body">Sample feature description.</p>
            </div>
          ))}
        </div>
      </main>
      <div className="fixed bottom-4 left-4 bg-zinc-900 text-white text-xs font-body px-3 py-1.5 rounded-full shadow-lg z-[100]">
        Widget Preview Mode
      </div>
    </div>
  );
}
