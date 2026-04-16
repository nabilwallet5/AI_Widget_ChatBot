import { useState } from "react";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { Switch } from "../ui/switch";
import { Slider } from "../ui/slider";
import { ChatCircleDots, Image as ImageIcon, X } from "@phosphor-icons/react";
import axios from "axios";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const SWATCHES = {
  "Blues & Teals": ["#14746F", "#0052FF", "#2563EB", "#06B6D4"],
  "Reds & Pinks": ["#D32F2F", "#E91E63", "#F06292"],
  "Oranges & Greens": ["#E65100", "#FF9800", "#059669", "#10B981"],
  "Purples": ["#7C3AED", "#8B5CF6", "#6D28D9"],
};

const TEASER_POSITIONS = [
  { value: "left", label: "Left of launcher" },
  { value: "right", label: "Right of launcher" },
  { value: "top", label: "Above launcher" },
  { value: "top-left", label: "Above left" },
  { value: "top-right", label: "Above right" },
  { value: "bottom", label: "Below launcher" },
  { value: "floating-center", label: "Floating center screen" },
];

const TEASER_ANIMATIONS = [
  { value: "fade", label: "Fade in" },
  { value: "slide-up", label: "Slide up" },
  { value: "slide-down", label: "Slide down" },
  { value: "slide-left", label: "Slide from left" },
  { value: "slide-right", label: "Slide from right" },
  { value: "bounce", label: "Bounce" },
  { value: "pulse", label: "Pulse glow" },
  { value: "shake", label: "Shake" },
  { value: "zoom", label: "Zoom in" },
  { value: "swing", label: "Swing" },
  { value: "none", label: "No animation" },
];

const TEASER_VISIBILITY = [
  { value: "hide", label: "Hide when chat open" },
  { value: "show", label: "Always visible" },
  { value: "fade-out", label: "Fade out when open" },
  { value: "minimize", label: "Minimize to dot when open" },
  { value: "auto-hide", label: "Auto-hide after 5 seconds" },
  { value: "show-once", label: "Show once per session" },
];

export default function DesignStep({ config, updateConfig }) {
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState(config.avatar_url || "");
  const [previewChatOpen, setPreviewChatOpen] = useState(true);
  const [animKey, setAnimKey] = useState(0);

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarUploading(true);
    try {
      const reader = new FileReader();
      reader.onload = (ev) => setAvatarPreview(ev.target.result);
      reader.readAsDataURL(file);
      const fd = new FormData();
      fd.append("file", file);
      const { data } = await axios.post(`${API}/upload`, fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      updateConfig({ avatar_url: data.id, avatar_filename: data.original_filename });
    } catch (error) {
      console.error("Avatar upload failed:", error);
    } finally {
      setAvatarUploading(false);
    }
  };

  // Trigger animation replay when settings change
  const replayAnimation = () => setAnimKey((k) => k + 1);

  const accent = config.accent_color || "#14746F";
  const botName = config.bot_name || "Assistant";
  const iconText = config.icon_text || "AI";
  const welcomeMsg = config.welcome_message || "Welcome! How can I help?";
  const teaserText = config.teaser_text || "Need help?";
  const radius = config.border_radius || 24;
  const pos = config.widget_position || "bottom-right";
  const teaserAnim = config.teaser_animation || "fade";

  const getAnimationClass = () => {
    const anims = {
      "fade": "animate-[fadeIn_0.5s_ease-out]",
      "slide-up": "animate-[slideUp_0.4s_ease-out]",
      "slide-down": "animate-[slideDown_0.4s_ease-out]",
      "slide-left": "animate-[slideLeft_0.4s_ease-out]",
      "slide-right": "animate-[slideRight_0.4s_ease-out]",
      "bounce": "animate-bounce",
      "pulse": "animate-pulse",
      "shake": "animate-[shake_0.5s_ease-out]",
      "zoom": "animate-[zoomIn_0.3s_ease-out]",
      "swing": "animate-[swing_0.6s_ease-out]",
      "none": "",
    };
    return anims[teaserAnim] || "";
  };

  const teaserPositionStyle = () => {
    const p = config.teaser_position || "left";
    if (p === "left") return "bottom-0 right-16 mb-1";
    if (p === "right") return "bottom-0 left-16 mb-1";
    if (p === "top") return "bottom-14 right-0";
    if (p === "top-left") return "bottom-14 right-4";
    if (p === "top-right") return "bottom-14 left-0";
    if (p === "bottom") return "top-14 right-0";
    if (p === "floating-center") return "-top-20 -left-20";
    return "bottom-0 right-16 mb-1";
  };

  return (
    <div data-testid="wizard-design-step">
      {/* Animation keyframes */}
      <style>{`
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes slideUp { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes slideDown { from { opacity: 0; transform: translateY(-12px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes slideLeft { from { opacity: 0; transform: translateX(20px); } to { opacity: 1; transform: translateX(0); } }
        @keyframes slideRight { from { opacity: 0; transform: translateX(-20px); } to { opacity: 1; transform: translateX(0); } }
        @keyframes zoomIn { from { opacity: 0; transform: scale(0.7); } to { opacity: 1; transform: scale(1); } }
        @keyframes shake { 0%,100% { transform: translateX(0); } 20% { transform: translateX(-4px); } 40% { transform: translateX(4px); } 60% { transform: translateX(-3px); } 80% { transform: translateX(3px); } }
        @keyframes swing { 0% { transform: rotate(0deg); } 20% { transform: rotate(8deg); } 40% { transform: rotate(-6deg); } 60% { transform: rotate(4deg); } 80% { transform: rotate(-2deg); } 100% { transform: rotate(0deg); } }
      `}</style>

      {/* PREVIEW FIRST - always visible at top */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-2">
          <p className="text-sm font-body text-zinc-500">Live Preview</p>
          <button onClick={() => setPreviewChatOpen(!previewChatOpen)}
            className="text-xs text-zinc-400 font-body hover:text-zinc-600 transition-colors"
            data-testid="toggle-preview-chat">
            {previewChatOpen ? "Close chat" : "Open chat"}
          </button>
        </div>
        <div className="border border-zinc-200 rounded-xl bg-zinc-100 relative overflow-hidden" style={{ height: 340 }}>
          {/* Fake page bg */}
          <div className="p-4">
            <div className="h-3 w-40 bg-zinc-200 rounded mb-2" />
            <div className="h-2 w-64 bg-zinc-200/60 rounded mb-1" />
            <div className="h-2 w-52 bg-zinc-200/60 rounded" />
          </div>

          {/* Widget container - positioned based on config */}
          <div className={`absolute ${pos === "bottom-left" ? "bottom-3 left-3" : "bottom-3 right-3"}`}>
            {/* Teaser */}
            {config.teaser_enabled && teaserText && (!previewChatOpen || config.teaser_hide_when_open !== true) && (
              <div key={`teaser-${animKey}`}
                className={`absolute ${teaserPositionStyle()} bg-white border border-zinc-200 px-3 py-1.5 rounded-full shadow-md whitespace-nowrap z-10 ${getAnimationClass()}`}>
                <span className="text-xs font-body text-zinc-700">{teaserText}</span>
              </div>
            )}

            {/* Chat window */}
            {previewChatOpen && (
              <div className="w-[240px] bg-white border border-zinc-200 shadow-xl overflow-hidden mb-2"
                style={{ borderRadius: radius }}>
                <div className="px-3 py-2 text-white flex items-center gap-2" style={{ backgroundColor: accent }}>
                  {avatarPreview && config.avatar_mode === "upload" ? (
                    <img src={avatarPreview} alt="" className="w-6 h-6 rounded-full object-cover" />
                  ) : (
                    <div className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center text-[9px] font-bold">{iconText}</div>
                  )}
                  <div className="flex-1">
                    <p className="text-[11px] font-medium leading-tight">{botName}</p>
                    <p className="text-[8px] opacity-60">Online</p>
                  </div>
                  <button onClick={() => setPreviewChatOpen(false)} className="text-white/60 hover:text-white">
                    <X size={12} />
                  </button>
                </div>
                <div className="px-3 py-2 min-h-[60px] bg-white">
                  <div className="bg-zinc-50 rounded-lg px-2 py-1.5 text-[10px] text-zinc-600 font-body">{welcomeMsg}</div>
                </div>
                <div className="border-t border-zinc-100 px-2 py-1.5">
                  <div className="bg-zinc-50 rounded-lg px-2 py-1 text-[10px] text-zinc-300">Type a message...</div>
                </div>
              </div>
            )}

            {/* Launcher */}
            <div className={`flex ${pos === "bottom-left" ? "justify-start" : "justify-end"}`}>
              <button onClick={() => { setPreviewChatOpen(!previewChatOpen); replayAnimation(); }}
                className="w-10 h-10 rounded-full flex items-center justify-center text-white shadow-lg hover:scale-105 transition-transform"
                style={{ backgroundColor: accent }}>
                <ChatCircleDots size={18} weight="fill" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* SETTINGS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Column 1 */}
        <div className="space-y-4">
          {/* Swatches */}
          <div>
            <Label className="text-sm font-body text-zinc-700 mb-2 block">Accent color</Label>
            {Object.entries(SWATCHES).map(([group, colors]) => (
              <div key={group} className="mb-2">
                <p className="text-[10px] text-zinc-400 font-body mb-1">{group}</p>
                <div className="flex gap-1.5 flex-wrap">
                  {colors.map((c) => (
                    <button key={c} data-testid={`swatch-${c}`} onClick={() => updateConfig({ accent_color: c })}
                      className={`w-6 h-6 rounded-md transition-all ${config.accent_color === c ? "ring-2 ring-offset-1 ring-zinc-900 scale-110" : "hover:scale-105"}`}
                      style={{ backgroundColor: c }} />
                  ))}
                </div>
              </div>
            ))}
            <div className="flex items-center gap-2 mt-1">
              <span className="text-[10px] text-zinc-400 font-body">Custom</span>
              <Input data-testid="design-custom-color" value={config.accent_color}
                onChange={(e) => updateConfig({ accent_color: e.target.value })}
                className="h-7 w-24 rounded-md border-zinc-200 font-mono text-[11px]" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-[10px] font-body text-zinc-500 mb-1 block">Theme</Label>
              <Select value={config.theme} onValueChange={(v) => updateConfig({ theme: v })}>
                <SelectTrigger data-testid="design-theme" className="h-8 rounded-lg border-zinc-200 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="light">Light</SelectItem>
                  <SelectItem value="dark">Dark</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-[10px] font-body text-zinc-500 mb-1 block">Widget position</Label>
              <Select value={config.widget_position || "bottom-right"} onValueChange={(v) => updateConfig({ widget_position: v })}>
                <SelectTrigger data-testid="design-position" className="h-8 rounded-lg border-zinc-200 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="bottom-right">Bottom right</SelectItem>
                  <SelectItem value="bottom-left">Bottom left</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Label className="text-[10px] font-body text-zinc-500 mb-1 block">Launcher label</Label>
            <Input data-testid="design-launcher" value={config.launcher_label}
              onChange={(e) => updateConfig({ launcher_label: e.target.value })}
              className="h-8 rounded-lg border-zinc-200 text-xs" placeholder="Open assistant" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-[10px] font-body text-zinc-500 mb-1 block">Avatar mode</Label>
              <Select value={config.avatar_mode || "initials"} onValueChange={(v) => updateConfig({ avatar_mode: v })}>
                <SelectTrigger data-testid="design-avatar" className="h-8 rounded-lg border-zinc-200 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="initials">Initials</SelectItem>
                  <SelectItem value="icon">Icon</SelectItem>
                  <SelectItem value="upload">Custom Image</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-[10px] font-body text-zinc-500 mb-1 block">Border radius: {config.border_radius || 24}px</Label>
              <Slider data-testid="design-radius" value={[config.border_radius || 24]}
                onValueChange={(v) => updateConfig({ border_radius: v[0] })} max={48} min={0} step={2} className="mt-2" />
            </div>
          </div>

          {/* Avatar upload */}
          <label className="border-2 border-dashed border-zinc-200 rounded-lg p-3 flex items-center gap-3 cursor-pointer hover:bg-zinc-50 transition-colors" data-testid="avatar-upload">
            {avatarPreview ? (
              <img src={avatarPreview} alt="avatar" className="w-8 h-8 rounded-full object-cover border border-zinc-200" />
            ) : (
              <div className="w-8 h-8 rounded-full bg-zinc-100 flex items-center justify-center"><ImageIcon size={14} className="text-zinc-400" /></div>
            )}
            <div>
              <p className="text-[11px] text-zinc-600 font-body">{avatarUploading ? "Uploading..." : config.avatar_filename || "Upload avatar (PNG/GIF)"}</p>
            </div>
            <input type="file" className="hidden" onChange={handleAvatarUpload} disabled={avatarUploading} accept=".png,.gif,.jpg,.jpeg,.webp" />
          </label>
        </div>

        {/* Column 2 - Teaser settings */}
        <div className="space-y-4">
          <div className="border border-zinc-200 rounded-xl p-4">
            <div className="flex items-center justify-between mb-3">
              <Label className="text-sm font-body text-zinc-700">Teaser bubble</Label>
              <Switch data-testid="design-teaser-toggle" checked={config.teaser_enabled} onCheckedChange={(v) => updateConfig({ teaser_enabled: v })} />
            </div>

            {config.teaser_enabled && (
              <div className="space-y-3">
                <div>
                  <Label className="text-[10px] text-zinc-400 font-body mb-1 block">Teaser text</Label>
                  <Input data-testid="design-teaser-text" value={config.teaser_text}
                    onChange={(e) => { updateConfig({ teaser_text: e.target.value }); replayAnimation(); }}
                    className="h-8 rounded-lg border-zinc-200 text-xs" placeholder="Need help?" />
                </div>

                <div>
                  <Label className="text-[10px] text-zinc-400 font-body mb-1 block">Teaser position</Label>
                  <Select value={config.teaser_position || "left"} onValueChange={(v) => { updateConfig({ teaser_position: v }); replayAnimation(); }}>
                    <SelectTrigger data-testid="design-teaser-position" className="h-8 rounded-lg border-zinc-200 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {TEASER_POSITIONS.map((p) => (
                        <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label className="text-[10px] text-zinc-400 font-body mb-1 block">Teaser animation</Label>
                  <Select value={config.teaser_animation || "fade"} onValueChange={(v) => { updateConfig({ teaser_animation: v }); replayAnimation(); }}>
                    <SelectTrigger data-testid="design-teaser-animation" className="h-8 rounded-lg border-zinc-200 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {TEASER_ANIMATIONS.map((a) => (
                        <SelectItem key={a.value} value={a.value}>{a.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label className="text-[10px] text-zinc-400 font-body mb-1 block">Teaser visibility when open</Label>
                  <Select value={config.teaser_hide_when_open === true ? "hide" : (config.teaser_hide_when_open || "show")}
                    onValueChange={(v) => updateConfig({ teaser_hide_when_open: v === "hide" ? true : v })}>
                    <SelectTrigger data-testid="design-teaser-visibility" className="h-8 rounded-lg border-zinc-200 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {TEASER_VISIBILITY.map((vis) => (
                        <SelectItem key={vis.value} value={vis.value}>{vis.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <button onClick={replayAnimation}
                  className="w-full text-center text-[10px] text-zinc-400 font-body hover:text-zinc-600 transition-colors py-1 border border-dashed border-zinc-200 rounded-lg"
                  data-testid="replay-animation-btn">
                  Replay animation in preview
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
