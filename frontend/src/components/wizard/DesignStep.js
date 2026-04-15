import { useState } from "react";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Textarea } from "../ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { Switch } from "../ui/switch";
import { Slider } from "../ui/slider";
import { ChatCircleDots, Image as ImageIcon } from "@phosphor-icons/react";
import axios from "axios";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const SWATCHES = {
  "Reds": ["#D32F2F", "#F44336", "#E57373"],
  "Pinks & Magentas": ["#C2185B", "#E91E63", "#F06292"],
  "Oranges & Peaches": ["#E65100", "#FF9800", "#FFB74D"],
};

export default function DesignStep({ config, updateConfig }) {
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState(config.avatar_url || "");

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarUploading(true);
    try {
      // Show local preview immediately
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

  const renderAvatarInPreview = () => {
    if (avatarPreview && config.avatar_mode === "upload") {
      return (
        <img src={avatarPreview} alt="avatar" className="w-7 h-7 rounded-full object-cover" />
      );
    }
    return (
      <div className="w-7 h-7 rounded-full bg-white/20 flex items-center justify-center text-[10px] font-bold">
        {config.icon_text}
      </div>
    );
  };

  return (
    <div data-testid="wizard-design-step">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="space-y-5">
          {/* Swatches */}
          <div>
            <Label className="text-sm font-body text-zinc-700 mb-2 block">Accent swatches</Label>
            {Object.entries(SWATCHES).map(([group, colors]) => (
              <div key={group} className="mb-2">
                <p className="text-xs text-zinc-400 font-body mb-1">{group}</p>
                <div className="flex gap-2">
                  {colors.map((c) => (
                    <button
                      key={c}
                      data-testid={`swatch-${c}`}
                      onClick={() => updateConfig({ accent_color: c })}
                      className={`w-7 h-7 rounded-md transition-all ${
                        config.accent_color === c
                          ? "ring-2 ring-offset-1 ring-zinc-900 scale-110"
                          : "hover:scale-105"
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>
            ))}
            <div className="flex items-center gap-2 mt-2">
              <span className="text-xs text-zinc-400 font-body">Custom</span>
              <Input
                data-testid="design-custom-color"
                value={config.accent_color}
                onChange={(e) => updateConfig({ accent_color: e.target.value })}
                className="h-8 w-28 rounded-md border-zinc-200 font-mono text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs font-body text-zinc-500 mb-1 block">Theme</Label>
              <Select value={config.theme} onValueChange={(v) => updateConfig({ theme: v })}>
                <SelectTrigger data-testid="design-theme" className="h-9 rounded-lg border-zinc-200 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="light">Light</SelectItem>
                  <SelectItem value="dark">Dark</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs font-body text-zinc-500 mb-1 block">Widget position</Label>
              <Select value={config.widget_position} onValueChange={(v) => updateConfig({ widget_position: v })}>
                <SelectTrigger data-testid="design-position" className="h-9 rounded-lg border-zinc-200 text-sm">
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
            <Label className="text-xs font-body text-zinc-500 mb-1 block">Launcher label</Label>
            <Input
              data-testid="design-launcher"
              value={config.launcher_label}
              onChange={(e) => updateConfig({ launcher_label: e.target.value })}
              className="h-9 rounded-lg border-zinc-200 text-sm"
              placeholder="Open assistant"
            />
          </div>

          <div>
            <Label className="text-xs font-body text-zinc-500 mb-1 block">Avatar mode</Label>
            <Select value={config.avatar_mode} onValueChange={(v) => updateConfig({ avatar_mode: v })}>
              <SelectTrigger data-testid="design-avatar" className="h-9 rounded-lg border-zinc-200 text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="initials">Initials</SelectItem>
                <SelectItem value="icon">Icon</SelectItem>
                <SelectItem value="upload">Custom Image</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Avatar upload - shown when mode is "upload" or "icon" */}
          <div>
            <Label className="text-xs font-body text-zinc-500 mb-1.5 block">Avatar upload (PNG/GIF)</Label>
            <label
              className="border-2 border-dashed border-zinc-200 rounded-lg p-4 flex items-center gap-3 cursor-pointer hover:bg-zinc-50 transition-colors"
              data-testid="avatar-upload"
            >
              {avatarPreview ? (
                <img src={avatarPreview} alt="avatar" className="w-10 h-10 rounded-full object-cover border border-zinc-200" />
              ) : (
                <div className="w-10 h-10 rounded-full bg-zinc-100 flex items-center justify-center">
                  <ImageIcon size={18} className="text-zinc-400" />
                </div>
              )}
              <div>
                <p className="text-xs text-zinc-600 font-body">
                  {avatarUploading ? "Uploading..." : config.avatar_filename || "Choose File"}
                </p>
                <p className="text-[10px] text-zinc-400 font-body">PNG, GIF, JPG (max 2MB)</p>
              </div>
              <input
                type="file"
                className="hidden"
                onChange={handleAvatarUpload}
                disabled={avatarUploading}
                accept=".png,.gif,.jpg,.jpeg,.webp"
              />
            </label>
          </div>

          {/* Teaser */}
          <div className="border-t border-zinc-100 pt-4">
            <div className="flex items-center justify-between mb-2">
              <Label className="text-sm font-body text-zinc-700">Teaser text</Label>
              <Switch
                data-testid="design-teaser-toggle"
                checked={config.teaser_enabled}
                onCheckedChange={(v) => updateConfig({ teaser_enabled: v })}
              />
            </div>
            {config.teaser_enabled && (
              <div className="space-y-2">
                <Input
                  data-testid="design-teaser-text"
                  value={config.teaser_text}
                  onChange={(e) => updateConfig({ teaser_text: e.target.value })}
                  className="h-9 rounded-lg border-zinc-200 text-sm"
                  placeholder="Please ask me"
                />
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <Label className="text-[10px] text-zinc-400 font-body mb-0.5 block">Teaser position</Label>
                    <Select value={config.teaser_position} onValueChange={(v) => updateConfig({ teaser_position: v })}>
                      <SelectTrigger className="h-8 rounded-lg border-zinc-200 text-xs">
                        <SelectValue placeholder="Position" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="left">Left of launcher</SelectItem>
                        <SelectItem value="top">Above launcher</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-[10px] text-zinc-400 font-body mb-0.5 block">Teaser animation</Label>
                    <Select value={config.teaser_animation} onValueChange={(v) => updateConfig({ teaser_animation: v })}>
                      <SelectTrigger className="h-8 rounded-lg border-zinc-200 text-xs">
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
                <div>
                  <Label className="text-[10px] text-zinc-400 font-body mb-0.5 block">Teaser visibility when open</Label>
                  <Select
                    value={config.teaser_hide_when_open ? "hide" : "show"}
                    onValueChange={(v) => updateConfig({ teaser_hide_when_open: v === "hide" })}
                  >
                    <SelectTrigger className="h-8 rounded-lg border-zinc-200 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="hide">Hide when open</SelectItem>
                      <SelectItem value="show">Always visible</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}
          </div>

          <div>
            <Label className="text-xs font-body text-zinc-500 mb-2 block">
              Border radius: {config.border_radius}px
            </Label>
            <Slider
              data-testid="design-radius"
              value={[config.border_radius]}
              onValueChange={(v) => updateConfig({ border_radius: v[0] })}
              max={48}
              min={0}
              step={4}
            />
          </div>
        </div>

        {/* Live Preview */}
        <div>
          <p className="text-sm font-body text-zinc-500 mb-3">Launcher + widget preview</p>
          <div className="border border-zinc-200 rounded-xl bg-zinc-50 p-6 relative min-h-[380px]">
            <div className="absolute bottom-4 right-4" style={{ borderRadius: config.border_radius }}>
              {config.teaser_enabled && (
                <div className="mb-2 bg-white border border-zinc-200 px-3 py-1.5 rounded-full shadow-sm text-right">
                  <span className="text-xs font-body text-zinc-700">{config.teaser_text}</span>
                </div>
              )}
              <div
                className="w-[260px] bg-white border border-zinc-200 shadow-lg overflow-hidden"
                style={{ borderRadius: config.border_radius }}
              >
                <div className="p-3 text-white flex items-center gap-2" style={{ backgroundColor: config.accent_color }}>
                  {renderAvatarInPreview()}
                  <div>
                    <p className="text-xs font-medium">{config.bot_name}</p>
                    <p className="text-[9px] opacity-70">Online now</p>
                  </div>
                </div>
                <div className="p-3 min-h-[80px] bg-white">
                  <div className="bg-zinc-50 rounded-lg p-2 text-xs text-zinc-700 font-body">
                    {config.welcome_message}
                  </div>
                </div>
                <div className="border-t border-zinc-100 p-2">
                  <div className="bg-zinc-50 rounded-lg px-3 py-1.5 text-xs text-zinc-400">Type a message...</div>
                </div>
              </div>
              <div className="mt-2 flex justify-end">
                <div
                  className="w-11 h-11 rounded-full flex items-center justify-center text-white shadow-lg"
                  style={{ backgroundColor: config.accent_color }}
                >
                  <ChatCircleDots size={20} weight="fill" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
