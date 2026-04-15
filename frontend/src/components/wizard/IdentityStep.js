import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Textarea } from "../ui/textarea";
import { ChatCircleDots } from "@phosphor-icons/react";

export default function IdentityStep({ config, updateConfig }) {
  return (
    <div data-testid="wizard-identity-step">
      <p className="uppercase text-xs tracking-[0.2em] text-[#71717A] font-body mb-2">Step 3 of 8</p>
      <h1 className="font-heading text-4xl tracking-tight text-[#0A0A0A] mb-2">Identity</h1>
      <p className="text-[#71717A] font-body text-base mb-8">Configure your chatbot's personality.</p>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="space-y-5">
          <div>
            <Label className="text-sm font-body text-[#0A0A0A] mb-1.5 block">Chatbot name</Label>
            <Input
              data-testid="identity-name-input"
              value={config.bot_name}
              onChange={e => updateConfig({ bot_name: e.target.value })}
              className="h-11 rounded-md border-[#E4E4E7]"
              placeholder="Support Assistant"
            />
          </div>
          <div>
            <Label className="text-sm font-body text-[#0A0A0A] mb-1.5 block">Icon text</Label>
            <Input
              data-testid="identity-icon-input"
              value={config.icon_text}
              onChange={e => updateConfig({ icon_text: e.target.value.slice(0, 3) })}
              className="h-11 rounded-md border-[#E4E4E7] w-24"
              placeholder="SA"
              maxLength={3}
            />
          </div>
          <div>
            <Label className="text-sm font-body text-[#0A0A0A] mb-1.5 block">Welcome message</Label>
            <Textarea
              data-testid="identity-welcome-input"
              value={config.welcome_message}
              onChange={e => updateConfig({ welcome_message: e.target.value })}
              className="rounded-md border-[#E4E4E7] min-h-[80px]"
              placeholder="Welcome! How can I help?"
            />
          </div>
        </div>

        {/* Preview */}
        <div>
          <p className="text-sm font-body text-[#71717A] mb-3">Identity preview</p>
          <div className="border border-[#E4E4E7] rounded-md p-6 bg-[#FAFAFA]">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-bold"
                style={{ backgroundColor: config.accent_color || "#0052FF" }}>
                {config.icon_text || "SA"}
              </div>
              <div>
                <p className="font-heading text-sm text-[#0A0A0A]">{config.bot_name || "Support Assistant"}</p>
                <p className="text-xs text-[#71717A] font-body">Utility-managed assistant</p>
              </div>
            </div>
            <div className="bg-white border border-[#E4E4E7] rounded-md p-3">
              <p className="text-sm text-[#0A0A0A] font-body">{config.welcome_message || "Welcome!"}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
