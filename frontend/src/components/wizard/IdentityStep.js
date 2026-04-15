import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Textarea } from "../ui/textarea";

export default function IdentityStep({ config, updateConfig }) {
  return (
    <div data-testid="wizard-identity-step">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="space-y-4">
          <div>
            <Label className="text-sm font-body text-zinc-700 mb-1.5 block">Chatbot name</Label>
            <Input
              data-testid="identity-name-input"
              value={config.bot_name}
              onChange={(e) => updateConfig({ bot_name: e.target.value })}
              className="h-11 rounded-lg border-zinc-200"
              placeholder="Local Support Assistant"
            />
          </div>
          <div>
            <Label className="text-sm font-body text-zinc-700 mb-1.5 block">Icon text</Label>
            <Input
              data-testid="identity-icon-input"
              value={config.icon_text}
              onChange={(e) => updateConfig({ icon_text: e.target.value.slice(0, 3) })}
              className="h-11 rounded-lg border-zinc-200 w-24"
              maxLength={3}
              placeholder="LS"
            />
          </div>
          <div>
            <Label className="text-sm font-body text-zinc-700 mb-1.5 block">Welcome message</Label>
            <Textarea
              data-testid="identity-welcome-input"
              value={config.welcome_message}
              onChange={(e) => updateConfig({ welcome_message: e.target.value })}
              className="rounded-lg border-zinc-200 min-h-[120px]"
              placeholder="Welcome — ask anything about installation, onboarding, or support."
            />
          </div>
        </div>

        {/* Identity Preview */}
        <div>
          <p className="text-sm font-body text-zinc-500 mb-3">Identity preview</p>
          <div className="border border-zinc-200 rounded-xl p-5 bg-zinc-50">
            <div className="flex items-center gap-3 mb-4">
              <div
                className="w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-bold"
                style={{ backgroundColor: config.accent_color || "#14746F" }}
              >
                {config.icon_text || "LS"}
              </div>
              <div>
                <p className="font-heading text-sm text-zinc-900">{config.bot_name || "Local Support Assistant"}</p>
                <p className="text-xs text-zinc-400 font-body">Local utility-managed assistant</p>
              </div>
            </div>
            <div className="bg-white border border-zinc-200 rounded-lg p-3">
              <p className="text-sm text-zinc-700 font-body">
                {config.welcome_message || "Welcome!"}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
