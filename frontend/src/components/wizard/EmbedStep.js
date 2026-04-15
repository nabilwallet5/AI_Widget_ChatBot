import { useState } from "react";
import { Button } from "../ui/button";
import { Copy, Check, DownloadSimple, Globe, Code } from "@phosphor-icons/react";

export default function EmbedStep({ config, botId }) {
  const [copied, setCopied] = useState(false);
  const [copiedGtm, setCopiedGtm] = useState(false);

  const runtimeUrl = config.runtime_url || process.env.REACT_APP_BACKEND_URL || "";
  const widgetKey = config.widget_key || "loading...";

  const snippet = `<script>
(function(){
  var w=document.createElement('script');
  w.src='${runtimeUrl}/widget.js';
  w.setAttribute('data-widget-key','${widgetKey}');
  w.async=true;
  document.head.appendChild(w);
})();
</script>`;

  const gtmSnippet = `<script>
  window.ChatbotWidgetConfig = {
    widgetKey: '${widgetKey}',
    apiUrl: '${runtimeUrl}'
  };
</script>
<script src="${runtimeUrl}/widget.js" async></script>`;

  const copyToClipboard = (text, setter) => {
    navigator.clipboard.writeText(text);
    setter(true);
    setTimeout(() => setter(false), 2000);
  };

  return (
    <div data-testid="wizard-embed-step">
      <p className="uppercase text-xs tracking-[0.2em] text-[#71717A] font-body mb-2">Step 7 of 8</p>
      <h1 className="font-heading text-4xl tracking-tight text-[#0A0A0A] mb-2">Embed</h1>
      <p className="text-[#71717A] font-body text-base mb-8">Get your widget embed code.</p>

      {/* Loader snippet */}
      <div className="mb-8">
        <h3 className="font-heading text-sm text-[#0A0A0A] mb-3">Loader snippet</h3>
        <div className="relative">
          <pre className="bg-zinc-950 text-zinc-300 p-4 rounded-md text-xs font-mono overflow-x-auto leading-relaxed">
            {snippet}
          </pre>
          <Button
            data-testid="copy-snippet-button"
            variant="outline"
            onClick={() => copyToClipboard(snippet, setCopied)}
            className="absolute top-2 right-2 h-8 px-3 text-xs bg-zinc-800 border-zinc-700 text-zinc-300 hover:bg-zinc-700 rounded-md"
          >
            {copied ? <><Check size={12} className="mr-1" /> Copied</> : <><Copy size={12} className="mr-1" /> Copy snippet</>}
          </Button>
        </div>
      </div>

      {/* Preview */}
      <div className="mb-8 border border-[#E4E4E7] rounded-md p-5">
        <h3 className="font-heading text-sm text-[#0A0A0A] mb-2">Preview</h3>
        <p className="text-xs text-[#71717A] font-body mb-3">Preview your widget live at the runtime base URL.</p>
        <Button
          data-testid="open-preview-button"
          variant="outline"
          onClick={() => window.open(`${runtimeUrl}/widget-preview?key=${widgetKey}`, '_blank')}
          className="border-[#E4E4E7] text-[#0A0A0A] hover:bg-[#FAFAFA] rounded-md h-9 text-sm"
        >
          <Globe size={14} className="mr-1" /> Open preview
        </Button>
      </div>

      {/* Platform integrations */}
      <div className="border border-[#E4E4E7] rounded-md p-5">
        <h3 className="font-heading text-sm text-[#0A0A0A] mb-1">Platform integrations</h3>
        <p className="text-xs text-[#71717A] font-body mb-4">Install the chatbot on any CMS without touching code.</p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="border border-[#E4E4E7] rounded-md p-4">
            <p className="font-heading text-sm text-[#0A0A0A] mb-2">WordPress Plugin</p>
            <Button variant="outline" className="border-[#E4E4E7] text-[#0A0A0A] hover:bg-[#FAFAFA] rounded-md h-9 text-sm w-full"
              data-testid="download-wp-plugin">
              <DownloadSimple size={14} className="mr-1" /> Download Plugin (.zip)
            </Button>
          </div>
          <div className="border border-[#E4E4E7] rounded-md p-4">
            <p className="font-heading text-sm text-[#0A0A0A] mb-2">Google Tag Manager</p>
            <Button
              data-testid="copy-gtm-button"
              variant="outline"
              onClick={() => copyToClipboard(gtmSnippet, setCopiedGtm)}
              className="border-[#E4E4E7] text-[#0A0A0A] hover:bg-[#FAFAFA] rounded-md h-9 text-sm w-full"
            >
              {copiedGtm ? <><Check size={14} className="mr-1" /> Copied</> : <><Code size={14} className="mr-1" /> Copy GTM snippet</>}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
