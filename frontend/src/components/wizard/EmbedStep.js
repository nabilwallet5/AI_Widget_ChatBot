import { useState } from "react";
import { Button } from "../ui/button";
import { Copy, Check, DownloadSimple, Globe, Code } from "@phosphor-icons/react";

export default function EmbedStep({ config }) {
  const [copied, setCopied] = useState(false);
  const [copiedGtm, setCopiedGtm] = useState(false);
  const url = config.runtime_url || "";
  const key = config.widget_key || "loading...";

  const snippet = `<script>\n(function(){\n  var w=document.createElement('script');\n  w.src='${url}/widget.js';\n  w.setAttribute('data-widget-key','${key}');\n  w.async=true;\n  document.head.appendChild(w);\n})();\n</script>`;

  const gtm = `<script>\n  window.ChatbotWidgetConfig = {\n    widgetKey: '${key}',\n    apiUrl: '${url}'\n  };\n</script>\n<script src="${url}/widget.js" async></script>`;

  const copy = (text, setter) => { navigator.clipboard.writeText(text); setter(true); setTimeout(() => setter(false), 2000); };

  return (
    <div data-testid="wizard-embed-step">
      {/* Snippet */}
      <section className="mb-6">
        <h3 className="font-heading text-sm text-zinc-900 mb-2">Loader snippet</h3>
        <div className="relative">
          <pre className="bg-zinc-950 text-zinc-300 p-4 rounded-xl text-xs font-mono overflow-x-auto leading-relaxed">{snippet}</pre>
          <Button data-testid="copy-snippet" variant="outline" onClick={() => copy(snippet, setCopied)}
            className="absolute top-2 right-2 h-7 px-2 text-[10px] bg-zinc-800 border-zinc-700 text-zinc-300 hover:bg-zinc-700 rounded-md">
            {copied ? <><Check size={10} className="mr-0.5" /> Copied</> : <><Copy size={10} className="mr-0.5" /> Copy snippet</>}
          </Button>
        </div>
      </section>

      {/* Preview */}
      <section className="border border-zinc-200 rounded-xl p-5 mb-6">
        <h3 className="font-heading text-sm text-zinc-900 mb-1">Preview</h3>
        <p className="text-xs text-zinc-400 font-body mb-3">Preview your widget live at the runtime base URL.</p>
        <Button data-testid="open-preview" variant="outline" className="border-zinc-200 text-zinc-700 h-9 text-sm rounded-lg">
          <Globe size={14} className="mr-1" /> Open preview
        </Button>
      </section>

      {/* Platform integrations */}
      <section className="border border-zinc-200 rounded-xl p-5">
        <h3 className="font-heading text-sm text-zinc-900 mb-1">Platform integrations</h3>
        <p className="text-xs text-zinc-400 font-body mb-4">Install the chatbot on any CMS without touching code.</p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="border border-zinc-200 rounded-lg p-3">
            <p className="font-heading text-xs text-zinc-900 mb-2">WordPress Plugin</p>
            <Button variant="outline" data-testid="dl-wp" className="w-full border-zinc-200 text-zinc-700 h-8 text-xs rounded-lg">
              <DownloadSimple size={12} className="mr-1" /> Download WordPress Plugin (.zip)
            </Button>
          </div>
          <div className="border border-zinc-200 rounded-lg p-3">
            <p className="font-heading text-xs text-zinc-900 mb-2">Google Tag Manager</p>
            <Button data-testid="copy-gtm" variant="outline" onClick={() => copy(gtm, setCopiedGtm)}
              className="w-full border-zinc-200 text-zinc-700 h-8 text-xs rounded-lg">
              {copiedGtm ? <><Check size={12} className="mr-1" /> Copied</> : <><Code size={12} className="mr-1" /> Copy GTM snippet</>}
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
