import { useState } from "react";
import { Button } from "../ui/button";
import { Copy, Check, DownloadSimple, Globe, Code, Warning } from "@phosphor-icons/react";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function EmbedStep({ config }) {
  const [copied, setCopied] = useState(false);
  const [copiedGtm, setCopiedGtm] = useState(false);
  const key = config.widget_key || "loading...";

  // Always use our backend URL for widget.js, NOT user's website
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

  const gtm = `<script>
  window.ChatbotWidgetConfig = {
    widgetKey: '${key}',
    apiUrl: '${BACKEND_URL}'
  };
</script>
<script src="${widgetSrc}" async></script>`;

  const copy = (text, setter) => {
    navigator.clipboard.writeText(text);
    setter(true);
    setTimeout(() => setter(false), 2000);
  };

  const openPreview = () => {
    window.open(`/widget-preview?key=${key}`, "_blank");
  };

  const downloadWp = () => {
    window.open(`${API}/wordpress-plugin`, "_blank");
  };

  return (
    <div data-testid="wizard-embed-step">
      {/* Important notice */}
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-6">
        <div className="flex items-start gap-2">
          <Warning size={16} className="text-amber-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-xs text-amber-800 font-body font-medium mb-1">Installation required</p>
            <p className="text-xs text-amber-700 font-body leading-relaxed">
              Copy the embed code below and paste it into your website's HTML before the closing <code className="bg-amber-100 px-1 rounded">&lt;/body&gt;</code> tag. For PHP websites, add it to your main template file (footer.php, template.php, or layout.php).
            </p>
          </div>
        </div>
      </div>

      {/* Snippet */}
      <section className="mb-6">
        <h3 className="font-heading text-sm text-zinc-900 mb-2">Embed code</h3>
        <p className="text-xs text-zinc-400 font-body mb-2">Paste this before &lt;/body&gt; in your website HTML</p>
        <div className="relative">
          <pre className="bg-zinc-950 text-zinc-300 p-4 rounded-xl text-xs font-mono overflow-x-auto leading-relaxed">{snippet}</pre>
          <Button data-testid="copy-snippet" variant="outline" onClick={() => copy(snippet, setCopied)}
            className="absolute top-2 right-2 h-7 px-2 text-[10px] bg-zinc-800 border-zinc-700 text-zinc-300 hover:bg-zinc-700 rounded-md">
            {copied ? <><Check size={10} className="mr-0.5" /> Copied</> : <><Copy size={10} className="mr-0.5" /> Copy</>}
          </Button>
        </div>
      </section>

      {/* Preview */}
      <section className="border border-zinc-200 rounded-xl p-5 mb-6">
        <h3 className="font-heading text-sm text-zinc-900 mb-1">Live Preview</h3>
        <p className="text-xs text-zinc-400 font-body mb-3">Preview the chatbot widget with your website loaded in the background.</p>
        <Button data-testid="open-preview" variant="outline" onClick={openPreview}
          className="border-zinc-200 text-zinc-700 h-9 text-sm rounded-lg">
          <Globe size={14} className="mr-1.5" /> Open Preview
        </Button>
      </section>

      {/* Platform integrations */}
      <section className="border border-zinc-200 rounded-xl p-5">
        <h3 className="font-heading text-sm text-zinc-900 mb-1">Platform integrations</h3>
        <p className="text-xs text-zinc-400 font-body mb-4">Install the chatbot on any CMS.</p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="border border-zinc-200 rounded-lg p-3">
            <p className="font-heading text-xs text-zinc-900 mb-2">WordPress Plugin</p>
            <Button variant="outline" data-testid="dl-wp" onClick={downloadWp}
              className="w-full border-zinc-200 text-zinc-700 h-8 text-xs rounded-lg">
              <DownloadSimple size={12} className="mr-1" /> Download Plugin (.zip)
            </Button>
          </div>
          <div className="border border-zinc-200 rounded-lg p-3">
            <p className="font-heading text-xs text-zinc-900 mb-2">Google Tag Manager</p>
            <Button data-testid="copy-gtm" variant="outline" onClick={() => copy(gtm, setCopiedGtm)}
              className="w-full border-zinc-200 text-zinc-700 h-8 text-xs rounded-lg">
              {copiedGtm ? <><Check size={12} className="mr-1" /> Copied</> : <><Code size={12} className="mr-1" /> Copy GTM</>}
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
