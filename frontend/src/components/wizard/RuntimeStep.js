import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Textarea } from "../ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { Globe, Lightning } from "@phosphor-icons/react";

export default function RuntimeStep({ config, updateConfig }) {
  return (
    <div data-testid="wizard-runtime-step">
      <p className="uppercase text-xs tracking-[0.2em] text-[#71717A] font-body mb-2">Step 4 of 8</p>
      <h1 className="font-heading text-4xl tracking-tight text-[#0A0A0A] mb-2">Runtime</h1>
      <p className="text-[#71717A] font-body text-base mb-8">Configure runtime URL, binding, and AI provider.</p>

      <div className="max-w-xl space-y-5">
        <div>
          <Label className="text-sm font-body text-[#0A0A0A] mb-1.5 block">Preferred runtime base URL</Label>
          <Input
            data-testid="runtime-url-input"
            value={config.runtime_url}
            onChange={e => updateConfig({ runtime_url: e.target.value })}
            className="h-11 rounded-md border-[#E4E4E7] font-mono text-sm"
            placeholder="https://chatbot.company.com"
          />
          <p className="text-xs text-[#71717A] font-body mt-1">URL used for embed generation and widget runtime.</p>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label className="text-sm font-body text-[#0A0A0A] mb-1.5 block">Local bind host</Label>
            <Input
              data-testid="runtime-host-input"
              value={config.bind_host}
              onChange={e => updateConfig({ bind_host: e.target.value })}
              className="h-11 rounded-md border-[#E4E4E7] font-mono text-sm"
              placeholder="0.0.0.0"
            />
          </div>
          <div>
            <Label className="text-sm font-body text-[#0A0A0A] mb-1.5 block">Local bind port</Label>
            <Input
              data-testid="runtime-port-input"
              value={config.bind_port}
              onChange={e => updateConfig({ bind_port: e.target.value })}
              className="h-11 rounded-md border-[#E4E4E7] font-mono text-sm"
              placeholder="8001"
            />
          </div>
        </div>

        <div>
          <Label className="text-sm font-body text-[#0A0A0A] mb-1.5 block">Allowed domains</Label>
          <Textarea
            data-testid="runtime-domains-input"
            value={(config.allowed_domains || []).join("\n")}
            onChange={e => updateConfig({ allowed_domains: e.target.value.split("\n").filter(d => d.trim()) })}
            className="rounded-md border-[#E4E4E7] min-h-[80px] font-mono text-sm"
            placeholder={"localhost:3000\n127.0.0.1:3000"}
          />
        </div>

        <div className="border-t border-[#E4E4E7] pt-5">
          <div className="flex items-center gap-2 mb-4">
            <Lightning size={18} weight="bold" className="text-[#0052FF]" />
            <h3 className="font-heading text-sm text-[#0A0A0A]">AI Provider Configuration</h3>
          </div>

          <div className="space-y-4">
            <div>
              <Label className="text-sm font-body text-[#0A0A0A] mb-1.5 block">AI provider</Label>
              <Select value={config.ai_provider} onValueChange={v => updateConfig({ ai_provider: v })}>
                <SelectTrigger data-testid="runtime-provider-select" className="h-11 rounded-md border-[#E4E4E7]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="openai">OpenAI (GPT)</SelectItem>
                  <SelectItem value="anthropic">Anthropic (Claude)</SelectItem>
                  <SelectItem value="gemini">Google (Gemini)</SelectItem>
                  <SelectItem value="ollama">Ollama (Self-hosted)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-sm font-body text-[#0A0A0A] mb-1.5 block">Model</Label>
              <Input
                data-testid="runtime-model-input"
                value={config.ai_model}
                onChange={e => updateConfig({ ai_model: e.target.value })}
                className="h-11 rounded-md border-[#E4E4E7] font-mono text-sm"
                placeholder="gpt-4o-mini"
              />
            </div>

            <div>
              <Label className="text-sm font-body text-[#0A0A0A] mb-1.5 block">Custom API key (optional)</Label>
              <Input
                data-testid="runtime-apikey-input"
                type="password"
                value={config.custom_api_key}
                onChange={e => updateConfig({ custom_api_key: e.target.value })}
                className="h-11 rounded-md border-[#E4E4E7]"
                placeholder="Leave empty to use default key"
              />
              <p className="text-xs text-[#71717A] font-body mt-1">If empty, the platform default key is used.</p>
            </div>

            {config.ai_provider === "ollama" && (
              <div>
                <Label className="text-sm font-body text-[#0A0A0A] mb-1.5 block">Ollama endpoint</Label>
                <Input
                  data-testid="runtime-ollama-endpoint"
                  value={config.custom_api_endpoint}
                  onChange={e => updateConfig({ custom_api_endpoint: e.target.value })}
                  className="h-11 rounded-md border-[#E4E4E7] font-mono text-sm"
                  placeholder="http://10.10.10.24:11434"
                />
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="mt-8 bg-[#FAFAFA] border border-[#E4E4E7] rounded-md p-4 max-w-xl">
        <p className="text-xs text-[#71717A] font-body">
          Customer systems stay behind a connector layer and are never accessed directly by the widget.
        </p>
      </div>
    </div>
  );
}
