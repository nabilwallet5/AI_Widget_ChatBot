import { useState } from "react";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Lock, Eye, EyeSlash } from "@phosphor-icons/react";

export default function AdminStep({ config, updateConfig }) {
  const [showPw, setShowPw] = useState(false);
  const [confirmPw, setConfirmPw] = useState("");

  return (
    <div data-testid="wizard-admin-step">
      <p className="uppercase text-xs tracking-[0.2em] text-[#71717A] font-body mb-2">Step 2 of 8</p>
      <h1 className="font-heading text-4xl tracking-tight text-[#0A0A0A] mb-2">Admin</h1>
      <p className="text-[#71717A] font-body text-base mb-8 max-w-lg">
        This password protects the control center and local configuration after setup completes.
      </p>

      <div className="max-w-md space-y-5">
        <div>
          <Label className="text-sm font-body text-[#0A0A0A] mb-1.5 block">Admin password</Label>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-[#71717A]" size={18} />
            <Input
              data-testid="admin-password-input"
              type={showPw ? "text" : "password"}
              placeholder="Enter admin password"
              className="pl-10 pr-10 h-11 rounded-md border-[#E4E4E7]"
            />
            <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#71717A] hover:text-[#0A0A0A]">
              {showPw ? <EyeSlash size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>
        <div>
          <Label className="text-sm font-body text-[#0A0A0A] mb-1.5 block">Confirm password</Label>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-[#71717A]" size={18} />
            <Input
              data-testid="admin-confirm-input"
              type="password"
              value={confirmPw}
              onChange={e => setConfirmPw(e.target.value)}
              placeholder="Confirm password"
              className="pl-10 h-11 rounded-md border-[#E4E4E7]"
            />
          </div>
        </div>
      </div>

      <div className="mt-8 bg-[#FAFAFA] border border-[#E4E4E7] rounded-md p-4">
        <p className="text-xs text-[#71717A] font-body">
          Admin credentials are stored securely and used to access the Control Center after setup.
        </p>
      </div>
    </div>
  );
}
