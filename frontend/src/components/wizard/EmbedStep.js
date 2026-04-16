import { useState, useEffect, useCallback } from "react";
import { Button } from "../ui/button";
import { Copy, Check, DownloadSimple, Globe, Code, Warning, PuzzlePiece, BookmarkSimple, Terminal } from "@phosphor-icons/react";
import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function EmbedStep({ config }) {
  const [copied, setCopied] = useState(false);
  const [copiedBm, setCopiedBm] = useState(false);
  const [bookmarklet, setBookmarklet] = useState("");
  const key = config.widget_key || "loading...";
  const widgetSrc = `${BACKEND_URL}/api/widget.js`;

  const snippet = `<script>
(function(){
  var w=document.createElement('script');
  w.src='${widgetSrc}';
  w.setAttribute('data-widget-key','${key}');
  w.async=true;
  document.head.appendChild(w);
})();
</script>`;

  const copy = (text, setter) => {
    navigator.clipboard.writeText(text);
    setter(true);
    setTimeout(() => setter(false), 2000);
  };

  useEffect(() => {
    const loadBookmarklet = async () => {
      try {
        const { data } = await axios.get(`${API}/bookmarklet`);
        setBookmarklet(data.bookmarklet);
      } catch (err) {
        console.error("Failed to load bookmarklet:", err);
      }
    };
    if (config.widget_key) loadBookmarklet();
  }, [config.widget_key]);

  const openPreview = () => window.open(`/widget-preview?key=${key}`, "_blank");
  const downloadWp = () => window.open(`${API}/wordpress-plugin`, "_blank");
  const downloadExt = () => window.open(`${API}/chrome-extension`, "_blank");
  const downloadScript = () => window.open(`${API}/userscript`, "_blank");

  return (
    <div data-testid="wizard-embed-step" className="space-y-6">
      {/* No-code install banner */}
      <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4">
        <h3 className="text-sm font-heading text-emerald-900 mb-1">No source code needed</h3>
        <p className="text-xs text-emerald-700 font-body leading-relaxed">
          Install the chatbot widget on any website without touching code. Choose the method that works best for you.
        </p>
      </div>

      {/* Method 1: Chrome Extension (Recommended) */}
      <section className="border-2 border-zinc-900 rounded-xl p-5 relative">
        <span className="absolute -top-2.5 left-4 bg-zinc-900 text-white text-[10px] font-body px-2 py-0.5 rounded-full">RECOMMENDED</span>
        <div className="flex items-center gap-2 mb-2">
          <PuzzlePiece size={18} className="text-zinc-900" />
          <h3 className="font-heading text-sm text-zinc-900">Chrome / Edge Extension</h3>
        </div>
        <p className="text-xs text-zinc-500 font-body mb-3">
          Install the extension in your browser. It automatically injects the chatbot on your configured domains. No source code access needed.
        </p>
        <div className="flex gap-2">
          <Button onClick={downloadExt} className="bg-zinc-900 hover:bg-zinc-800 text-white rounded-lg h-9 px-4 text-sm" data-testid="dl-ext">
            <DownloadSimple size={14} className="mr-1.5" /> Download Extension (.zip)
          </Button>
          <Button onClick={openPreview} variant="outline" className="border-zinc-200 text-zinc-700 h-9 text-sm rounded-lg" data-testid="open-preview">
            <Globe size={14} className="mr-1.5" /> Live Preview
          </Button>
        </div>
        <div className="mt-3 bg-zinc-50 border border-zinc-200 rounded-lg p-3">
          <p className="text-[10px] text-zinc-500 font-body leading-relaxed">
            <strong>How to install:</strong> 1) Download .zip  2) Unzip  3) Open <code className="bg-zinc-200 px-1 rounded">chrome://extensions</code>  4) Enable "Developer mode"  5) Click "Load unpacked" and select the unzipped folder  6) Done! The chatbot will appear on your website.
          </p>
        </div>
      </section>

      {/* Method 2: Bookmarklet */}
      <section className="border border-zinc-200 rounded-xl p-5">
        <div className="flex items-center gap-2 mb-2">
          <BookmarkSimple size={18} className="text-zinc-700" />
          <h3 className="font-heading text-sm text-zinc-900">Bookmarklet (Quick Test)</h3>
        </div>
        <p className="text-xs text-zinc-500 font-body mb-3">
          Drag the button below to your bookmark bar. Click it on any page to activate the chatbot instantly.
        </p>
        {bookmarklet ? (
          <div className="flex items-center gap-3">
            <a href={bookmarklet} className="inline-flex items-center gap-1.5 bg-zinc-900 text-white text-xs font-body px-4 py-2 rounded-full no-underline hover:bg-zinc-700 transition-colors cursor-grab"
              onClick={(e) => e.preventDefault()} draggable="true" data-testid="bookmarklet-link">
              <BookmarkSimple size={12} /> {config.bot_name || "Chatbot"}
            </a>
            <span className="text-[10px] text-zinc-400 font-body">Drag to bookmark bar</span>
            <Button variant="outline" onClick={() => copy(bookmarklet, setCopiedBm)} className="h-7 px-2 text-[10px] border-zinc-200 rounded ml-auto">
              {copiedBm ? <Check size={10} /> : <Copy size={10} />}
            </Button>
          </div>
        ) : (
          <p className="text-xs text-zinc-400 font-body">Loading bookmarklet...</p>
        )}
      </section>

      {/* Method 3: Tampermonkey Userscript */}
      <section className="border border-zinc-200 rounded-xl p-5">
        <div className="flex items-center gap-2 mb-2">
          <Terminal size={18} className="text-zinc-700" />
          <h3 className="font-heading text-sm text-zinc-900">Tampermonkey / Greasemonkey Userscript</h3>
        </div>
        <p className="text-xs text-zinc-500 font-body mb-3">
          Install Tampermonkey extension first, then download this userscript. It runs automatically on configured domains.
        </p>
        <Button onClick={downloadScript} variant="outline" className="border-zinc-200 text-zinc-700 h-9 text-sm rounded-lg" data-testid="dl-userscript">
          <DownloadSimple size={14} className="mr-1.5" /> Download Userscript (.user.js)
        </Button>
      </section>

      {/* Method 4: WordPress Plugin */}
      <section className="border border-zinc-200 rounded-xl p-5">
        <div className="flex items-center gap-2 mb-2">
          <Code size={18} className="text-zinc-700" />
          <h3 className="font-heading text-sm text-zinc-900">WordPress Plugin</h3>
        </div>
        <p className="text-xs text-zinc-500 font-body mb-3">For WordPress sites. Upload via Plugins &gt; Add New &gt; Upload Plugin.</p>
        <Button onClick={downloadWp} variant="outline" className="border-zinc-200 text-zinc-700 h-9 text-sm rounded-lg" data-testid="dl-wp">
          <DownloadSimple size={14} className="mr-1.5" /> Download Plugin (.zip)
        </Button>
      </section>

      {/* Method 5: Manual embed (advanced) */}
      <section className="border border-zinc-200 rounded-xl p-5">
        <div className="flex items-center gap-2 mb-2">
          <Code size={18} className="text-zinc-400" />
          <h3 className="font-heading text-sm text-zinc-900">Manual Embed Code</h3>
          <span className="text-[10px] text-zinc-400 font-body bg-zinc-100 px-2 py-0.5 rounded-full">ADVANCED</span>
        </div>
        <p className="text-xs text-zinc-500 font-body mb-2">For developers with source code access. Paste before &lt;/body&gt;.</p>
        <div className="relative">
          <pre className="bg-zinc-950 text-zinc-300 p-3 rounded-lg text-[11px] font-mono overflow-x-auto leading-relaxed">{snippet}</pre>
          <Button variant="outline" onClick={() => copy(snippet, setCopied)}
            className="absolute top-1.5 right-1.5 h-6 px-2 text-[10px] bg-zinc-800 border-zinc-700 text-zinc-300 hover:bg-zinc-700 rounded">
            {copied ? <><Check size={10} className="mr-0.5" /> Copied</> : <><Copy size={10} className="mr-0.5" /> Copy</>}
          </Button>
        </div>
      </section>
    </div>
  );
}
