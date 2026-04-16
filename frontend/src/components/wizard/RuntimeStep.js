import { useState } from "react";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Textarea } from "../ui/textarea";
import { Button } from "../ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { Lightning, CheckCircle, WarningCircle, XCircle, PlugsConnected } from "@phosphor-icons/react";
import axios from "axios";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

function getModelPlaceholder(provider) {
  if (provider === "openai") return "gpt-4o-mini";
  if (provider === "ollama") return "phi3.5";
  if (provider === "anthropic") return "claude-sonnet-4-5-20250929";
  if (provider === "gemini") return "gemini-2.5-flash";
  return "";
}

export default function RuntimeStep({ config, updateConfig }) {
  const [ollamaTest, setOllamaTest] = useState(null);
  const [testing, setTesting] = useState(false);

  const testOllama = async () => {
    setTesting(true);
    setOllamaTest(null);
    try {
      const { data } = await axios.post(`${API}/test-ollama`, {
        endpoint: config.custom_api_endpoint || "http://10.10.10.24:11434",
        model: config.ai_model || "phi3.5"
      });
      setOllamaTest(data);
    } catch (error) {
      setOllamaTest({ checks: { server: { status: "error", message: error.response?.data?.detail || "Request failed" } } });
    } finally {
      setTesting(false);
    }
  };

  const statusIcon = (status) => {
    if (status === "ok") return <CheckCircle size={14} weight="fill" className="text-green-500 shrink-0" />;
    if (status === "warning") return <WarningCircle size={14} weight="fill" className="text-amber-500 shrink-0" />;
    return <XCircle size={14} weight="fill" className="text-red-500 shrink-0" />;
  };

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
            <p className="text-xs text-zinc-400 font-body mt-1">Where chatbot backend runs (widget.js & chat API served from here).</p>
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
              className="rounded-lg border-zinc-200 min-h-[80px] font-mono text-sm"
              placeholder={"localhost:3000\n127.0.0.1:3000"} />
          </div>
          <div>
            <Label className="text-sm font-body text-zinc-700 mb-1.5 block">AI provider mode</Label>
            <Select value={config.ai_provider} onValueChange={v => { updateConfig({ ai_provider: v }); setOllamaTest(null); }}>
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

              {config.ai_provider !== "ollama" && (
                <div>
                  <Label className="text-sm font-body text-zinc-700 mb-1.5 block">API key (optional)</Label>
                  <Input data-testid="runtime-apikey-input" type="password" value={config.custom_api_key}
                    onChange={e => updateConfig({ custom_api_key: e.target.value })}
                    className="h-10 rounded-lg border-zinc-200" placeholder="Leave empty for default key" />
                </div>
              )}

              {config.ai_provider === "ollama" && (
                <>
                  <div>
                    <Label className="text-sm font-body text-zinc-700 mb-1.5 block">Ollama server endpoint</Label>
                    <Input data-testid="runtime-ollama-endpoint" value={config.custom_api_endpoint}
                      onChange={e => updateConfig({ custom_api_endpoint: e.target.value })}
                      className="h-10 rounded-lg border-zinc-200 font-mono text-sm" placeholder="http://10.10.10.24:11434" />
                    <p className="text-xs text-zinc-400 font-body mt-1">Full URL of your Ollama server. Default port: 11434.</p>
                  </div>

                  {/* Test Ollama Connection */}
                  <div className="border border-zinc-200 rounded-xl p-4">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <Lightning size={16} className="text-amber-500" />
                        <span className="text-sm font-heading text-zinc-900">Test Ollama</span>
                      </div>
                      <Button onClick={testOllama} disabled={testing || !config.custom_api_endpoint}
                        variant="outline" className="border-zinc-200 h-8 text-xs rounded-lg" data-testid="test-ollama-btn">
                        <PlugsConnected size={12} className="mr-1" /> {testing ? "Testing..." : "Test Connection"}
                      </Button>
                    </div>

                    {ollamaTest && (
                      <div className="space-y-2">
                        {Object.entries(ollamaTest.checks || {}).map(([key, val]) => (
                          <div key={key} className="flex items-start gap-2">
                            {statusIcon(val.status)}
                            <div>
                              <span className="text-xs font-body text-zinc-700 capitalize">{key}: </span>
                              <span className="text-xs font-body text-zinc-500">{val.message}</span>
                            </div>
                          </div>
                        ))}
                        {ollamaTest.available_models && ollamaTest.available_models.length > 0 && (
                          <div className="mt-2 bg-zinc-50 border border-zinc-100 rounded-lg p-2">
                            <p className="text-[10px] text-zinc-400 font-body mb-1">Available models:</p>
                            <div className="flex flex-wrap gap-1">
                              {ollamaTest.available_models.map((m) => (
                                <button key={m} onClick={() => updateConfig({ ai_model: m.split(":")[0] })}
                                  className="text-[10px] bg-zinc-200 text-zinc-700 px-2 py-0.5 rounded-full font-mono hover:bg-zinc-300 transition-colors">
                                  {m}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {!ollamaTest && !testing && (
                      <p className="text-xs text-zinc-400 font-body">Click "Test Connection" to verify Ollama server and model.</p>
                    )}
                  </div>

                  {/* Fallback notice */}
                  <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
                    <p className="text-xs text-amber-700 font-body">
                      <strong>Smart fallback:</strong> If Ollama is unavailable, the system will automatically use OpenAI (GPT-4o-mini) as backup so your chatbot always responds.
                    </p>
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        {/* Right - Runtime Notes dark card */}
        <div className="space-y-4">
          <div className="bg-zinc-900 rounded-xl p-6 text-white">
            <h3 className="font-heading text-lg tracking-tight mb-3">Runtime notes</h3>
            <div className="space-y-3 text-sm text-zinc-300 font-body leading-relaxed">
              <p>Widget communicates only with your chatbot backend, never directly with customer databases.</p>
              <p>Use your final server/domain URL if you plan to self-host outside this preview.</p>
            </div>
          </div>

          {config.ai_provider === "ollama" && (
            <div className="bg-zinc-900 rounded-xl p-6 text-white">
              <h3 className="font-heading text-lg tracking-tight mb-3">Ollama setup guide</h3>
              <div className="space-y-2 text-sm text-zinc-300 font-body leading-relaxed">
                <p><strong>1.</strong> Ensure Ollama is installed on server 10.10.10.24</p>
                <p><strong>2.</strong> Start Ollama: <code className="bg-zinc-800 px-1.5 py-0.5 rounded text-xs">OLLAMA_HOST=0.0.0.0 ollama serve</code></p>
                <p><strong>3.</strong> Pull model: <code className="bg-zinc-800 px-1.5 py-0.5 rounded text-xs">ollama pull phi3.5</code></p>
                <p><strong>4.</strong> Verify: <code className="bg-zinc-800 px-1.5 py-0.5 rounded text-xs">curl http://10.10.10.24:11434/api/tags</code></p>
                <p className="text-zinc-400 text-xs mt-2">Ollama must listen on 0.0.0.0 (not 127.0.0.1) to accept external connections.</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
