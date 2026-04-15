import { useState } from "react";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import axios from "axios";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function AdminStep({ config, updateConfig }) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  const handleSave = async () => {
    if (!password) { setError("Enter a password"); return; }
    if (password !== confirm) { setError("Passwords do not match"); return; }
    setError("");
    try {
      await axios.post(`${API}/admin/set-password`, { password });
      setSaved(true);
    } catch { setError("Failed to save password"); }
  };

  return (
    <div data-testid="wizard-admin-step">
      <h2 className="font-heading text-xl tracking-tight text-zinc-900 mb-2">Create a local admin password</h2>
      <p className="text-sm text-zinc-500 font-body mb-6">
        This password protects the control center and local configuration after setup completes.
      </p>

      {error && <div className="bg-red-50 border border-red-200 text-red-600 text-sm px-3 py-2 rounded-lg mb-4 font-body">{error}</div>}
      {saved && <div className="bg-green-50 border border-green-200 text-green-700 text-sm px-3 py-2 rounded-lg mb-4 font-body">Password saved successfully.</div>}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-lg">
        <div>
          <Label className="text-sm font-body text-zinc-700 mb-1.5 block">Admin password</Label>
          <Input
            data-testid="admin-password-input"
            type="password" value={password} onChange={e => setPassword(e.target.value)}
            onBlur={handleSave}
            className="h-11 rounded-lg border-zinc-200"
            placeholder="Enter password"
          />
        </div>
        <div>
          <Label className="text-sm font-body text-zinc-700 mb-1.5 block">Confirm password</Label>
          <Input
            data-testid="admin-confirm-input"
            type="password" value={confirm} onChange={e => setConfirm(e.target.value)}
            onBlur={handleSave}
            className="h-11 rounded-lg border-zinc-200"
            placeholder="Confirm password"
          />
        </div>
      </div>
    </div>
  );
}
