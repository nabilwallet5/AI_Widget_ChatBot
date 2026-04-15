import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { Switch } from "../ui/switch";
import { Slider } from "../ui/slider";
import { Palette, ChatCircleDots } from "@phosphor-icons/react";

const COLOR_SWATCHES = {
  "Blues": ["#0052FF", "#2563EB", "#3B82F6", "#06B6D4"],
  "Reds": ["#DC2626", "#EF4444", "#F97316"],
  "Greens": ["#059669", "#10B981", "#14746F"],
  "Purples": ["#7C3AED", "#8B5CF6", "#A855F7"],
};

export default function DesignStep({ config, updateConfig }) {
  return (
    <div data-testid="wizard-design-step">
      <p className="uppercase text-xs tracking-[0.2em] text-[#71717A] font-body mb-2">Step 5 of 8</p>
      <h1 className="font-heading text-4xl tracking-tight text-[#0A0A0A] mb-2">Design</h1>
      <p className="text-[#71717A] font-body text-base mb-8">Customize your widget appearance.</p>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
        <div className="space-y-6">
          {/* Color swatches */}
          <div>
            <Label className="text-sm font-body text-[#0A0A0A] mb-3 block">Accent swatches</Label>
            <div className="space-y-3">
              {Object.entries(COLOR_SWATCHES).map(([group, colors]) => (
                <div key={group}>
                  <p className="text-xs text-[#71717A] font-body mb-1.5">{group}</p>
                  <div className="flex gap-2">
                    {colors.map(c => (
                      <button
                        key={c}
                        data-testid={`color-swatch-${c}`}
                        onClick={() => updateConfig({ accent_color: c })}
                        className={`w-8 h-8 rounded-md transition-all duration-200 ${config.accent_color === c ? "ring-2 ring-offset-2 ring-[#0A0A0A] scale-110" : "hover:scale-105"}`}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                </div>
              ))}
              <div>
                <p className="text-xs text-[#71717A] font-body mb-1.5">Custom</p>
                <Input
                  data-testid="design-custom-color"
                  value={config.accent_color}
                  onChange={e => updateConfig({ accent_color: e.target.value })}
                  className="h-9 w-32 rounded-md border-[#E4E4E7] font-mono text-sm"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="text-sm font-body text-[#0A0A0A] mb-1.5 block">Theme</Label>
              <Select value={config.theme} onValueChange={v => updateConfig({ theme: v })}>
                <SelectTrigger data-testid="design-theme-select" className="h-10 rounded-md border-[#E4E4E7]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="light">Light</SelectItem>
                  <SelectItem value="dark">Dark</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-sm font-body text-[#0A0A0A] mb-1.5 block">Widget position</Label>
              <Select value={config.widget_position} onValueChange={v => updateConfig({ widget_position: v })}>
                <SelectTrigger data-testid="design-position-select" className="h-10 rounded-md border-[#E4E4E7]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="bottom-right">Bottom right</SelectItem>
                  <SelectItem value="bottom-left">Bottom left</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Label className="text-sm font-body text-[#0A0A0A] mb-1.5 block">Launcher label</Label>
            <Input
              data-testid="design-launcher-label"
              value={config.launcher_label}
              onChange={e => updateConfig({ launcher_label: e.target.value })}
              className="h-10 rounded-md border-[#E4E4E7]"
            />
          </div>

          <div>
            <Label className="text-sm font-body text-[#0A0A0A] mb-1.5 block">Avatar mode</Label>
            <Select value={config.avatar_mode} onValueChange={v => updateConfig({ avatar_mode: v })}>
              <SelectTrigger data-testid="design-avatar-select" className="h-10 rounded-md border-[#E4E4E7]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="initials">Initials</SelectItem>
                <SelectItem value="icon">Icon</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Teaser */}
          <div className="border-t border-[#E4E4E7] pt-4">
            <div className="flex items-center justify-between mb-3">
              <Label className="text-sm font-body text-[#0A0A0A]">Teaser text</Label>
              <Switch
                data-testid="design-teaser-toggle"
                checked={config.teaser_enabled}
                onCheckedChange={v => updateConfig({ teaser_enabled: v })}
              />
            </div>
            {config.teaser_enabled && (
              <div className="space-y-3">
                <Input
                  data-testid="design-teaser-text"
                  value={config.teaser_text}
                  onChange={e => updateConfig({ teaser_text: e.target.value })}
                  className="h-10 rounded-md border-[#E4E4E7]"
                  placeholder="Need help?"
                />
                <div className="grid grid-cols-2 gap-3">
                  <Select value={config.teaser_position} onValueChange={v => updateConfig({ teaser_position: v })}>
                    <SelectTrigger className="h-9 rounded-md border-[#E4E4E7] text-sm">
                      <SelectValue placeholder="Position" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="left">Left of launcher</SelectItem>
                      <SelectItem value="top">Above launcher</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select value={config.teaser_animation} onValueChange={v => updateConfig({ teaser_animation: v })}>
                    <SelectTrigger className="h-9 rounded-md border-[#E4E4E7] text-sm">
                      <SelectValue placeholder="Animation" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="fade">Fade</SelectItem>
                      <SelectItem value="slide">Slide</SelectItem>
                      <SelectItem value="bounce">Bounce</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}
          </div>

          <div>
            <Label className="text-sm font-body text-[#0A0A0A] mb-3 block">
              Border radius: {config.border_radius}px
            </Label>
            <Slider
              data-testid="design-border-radius"
              value={[config.border_radius]}
              onValueChange={v => updateConfig({ border_radius: v[0] })}
              max={48} min={0} step={4}
              className="w-full"
            />
          </div>
        </div>

        {/* Live Preview */}
        <div>
          <p className="text-sm font-body text-[#71717A] mb-3">Launcher + widget preview</p>
          <div className="border border-[#E4E4E7] rounded-md bg-[#FAFAFA] p-6 relative min-h-[400px]">
            {/* Widget preview */}
            <div className="absolute bottom-4 right-4" style={{ borderRadius: config.border_radius }}>
              {/* Teaser */}
              {config.teaser_enabled && (
                <div className="mb-2 bg-white border border-[#E4E4E7] px-3 py-1.5 rounded-full shadow-sm text-right">
                  <span className="text-xs font-body text-[#0A0A0A]">{config.teaser_text}</span>
                </div>
              )}
              {/* Chat window */}
              <div className="w-[280px] bg-white border border-[#E4E4E7] shadow-lg overflow-hidden"
                style={{ borderRadius: config.border_radius }}>
                <div className="p-3 text-white flex items-center gap-2" style={{ backgroundColor: config.accent_color }}>
                  <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center text-xs font-bold">
                    {config.icon_text || "SA"}
                  </div>
                  <div>
                    <p className="text-xs font-medium">{config.bot_name || "Assistant"}</p>
                    <p className="text-[10px] opacity-70">Online now</p>
                  </div>
                </div>
                <div className="p-3 min-h-[100px] bg-white">
                  <div className="bg-[#FAFAFA] rounded-md p-2 text-xs text-[#0A0A0A] font-body">
                    {config.welcome_message || "Welcome!"}
                  </div>
                </div>
                <div className="border-t border-[#E4E4E7] p-2">
                  <div className="bg-[#FAFAFA] rounded-md px-3 py-2 text-xs text-[#71717A]">Type a message...</div>
                </div>
              </div>
              {/* Launcher button */}
              <div className="mt-2 flex justify-end">
                <div className="w-12 h-12 rounded-full flex items-center justify-center text-white shadow-lg cursor-pointer"
                  style={{ backgroundColor: config.accent_color }}>
                  <ChatCircleDots size={22} weight="fill" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
