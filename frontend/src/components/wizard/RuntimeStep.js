import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Textarea } from "../ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";

function getModelPlaceholder(provider) {
  if (provider === "openai") return "gpt-4o-mini";
  if (provider === "ollama") return "phi3.5";
  return "";
}

export default function RuntimeStep({ config, updateConfig }) {
  return (
    <div data-testid="wizard-runtime-step">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Left form */}
        <div className="space-y-4">
          <div>
            <Label className="text-sm font-body text-zinc-700 mb-1.5 block">Preferred runtime base URL</Label>
            <Input data-testid="runtime-url-input" value={config.runtime_url}
              onChange={e => updateConfig({ runtime_url: e.target.value })}
              className="h-11 rounded-lg border-zinc-200 font-mono text-sm"
              placeholder="https://chatbot.company.com" />
            <p className="text-xs text-zinc-400 font-body mt-1">Use the URL you want embed generation and widget runtime to use consistently. Example: https://chatbot.company.com</p>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="text-sm font-body text-zinc-700 mb-1.5 block">Local bind host</Label>
              <Input data-testid="runtime-host-input" value={config.bind_host}
                onChange={e => updateConfig({ bind_host: e.target.value })}
                className="h-11 rounded-lg border-zinc-200 font-mono text-sm"
                placeholder="0.0.0.0" />
            </div>
            <div>
              <Label className="text-sm font-body text-zinc-700 mb-1.5 block">Local bind port</Label>
              <Input data-testid="runtime-port-input" value={config.bind_port}
                onChange={e => updateConfig({ bind_port: e.target.value })}
                className="h-11 rounded-lg border-zinc-200 font-mono text-sm"
                placeholder="8001" />
            </div>
          </div>
          <div>
            <Label className="text-sm font-body text-zinc-700 mb-1.5 block">Allowed domains</Label>
            <Textarea data-testid="runtime-domains-input"
              value={(config.allowed_domains || []).join("\n")}
              onChange={e => updateConfig({ allowed_domains: e.target.value.split("\n").filter(d => d.trim()) })}
              className="rounded-lg border-zinc-200 min-h-[100px] font-mono text-sm"
              placeholder={"localhost:3000\n127.0.0.1:3000\nlocalhost"} />
          </div>
          <div>
            <Label className="text-sm font-body text-zinc-700 mb-1.5 block">AI provider mode</Label>
            <Select value={config.ai_provider} onValueChange={v => updateConfig({ ai_provider: v })}>
              <SelectTrigger data-testid="runtime-provider-select" className="h-11 rounded-lg border-zinc-200">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="placeholder">Placeholder replies</SelectItem>
                <SelectItem value="openai">OpenAI (GPT)</SelectItem>
                <SelectItem value="anthropic">Anthropic (Claude)</SelectItem>
                <SelectItem value="gemini">Google (Gemini)</SelectItem>
                <SelectItem value="ollama">Ollama (Self-hosted)</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {config.ai_provider !== "placeholder" && (
            <div className="space-y-3">
              <div>
                <Label className="text-sm font-body text-zinc-700 mb-1.5 block">Model name</Label>
                <Input data-testid="runtime-model-input" value={config.ai_model}
                  onChange={e => updateConfig({ ai_model: e.target.value })}
                  className="h-10 rounded-lg border-zinc-200 font-mono text-sm"
                  placeholder={getModelPlaceholder(config.ai_provider)} />
              </div>
              <div>
                <Label className="text-sm font-body text-zinc-700 mb-1.5 block">API key (optional)</Label>
                <Input data-testid="runtime-apikey-input" type="password" value={config.custom_api_key}
                  onChange={e => updateConfig({ custom_api_key: e.target.value })}
                  className="h-10 rounded-lg border-zinc-200" placeholder="Leave empty for default" />
              </div>
              {config.ai_provider === "ollama" && (
                <div>
                  <Label className="text-sm font-body text-zinc-700 mb-1.5 block">Ollama endpoint</Label>
                  <Input data-testid="runtime-ollama-endpoint" value={config.custom_api_endpoint}
                    onChange={e => updateConfig({ custom_api_endpoint: e.target.value })}
                    className="h-10 rounded-lg border-zinc-200 font-mono text-sm" placeholder="http://10.10.10.24:11434" />
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right - Runtime Notes dark card */}
        <div className="bg-zinc-900 rounded-xl p-6 text-white self-start">
          <h3 className="font-heading text-lg tracking-tight mb-3">Runtime notes</h3>
          <div className="space-y-3 text-sm text-zinc-300 font-body leading-relaxed">
            <p>Internal local mode uses SQLite by default.</p>
            <p>Customer systems stay behind a connector layer and are never accessed directly by the widget/browser.</p>
            <p>Use your final server/domain here if you plan to self-host outside this preview.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
