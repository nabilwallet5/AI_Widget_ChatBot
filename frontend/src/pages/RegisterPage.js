import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { Input } from "../components/ui/input";
import { Button } from "../components/ui/button";
import { Label } from "../components/ui/label";
import { Eye, EyeSlash, EnvelopeSimple, Lock, User } from "@phosphor-icons/react";

export default function RegisterPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (password !== confirm) { setError("Passwords do not match"); return; }
    if (password.length < 6) { setError("Password must be at least 6 characters"); return; }
    setLoading(true);
    const result = await register(email, password, name);
    setLoading(false);
    if (result.success) navigate("/activate");
    else setError(result.error);
  };

  return (
    <div className="min-h-screen flex" data-testid="register-page">
      <div className="hidden lg:flex lg:w-1/2 bg-[#F5F5F0] items-center justify-center relative overflow-hidden">
        <div className="absolute inset-0 opacity-10" style={{
          backgroundImage: "url('https://images.unsplash.com/photo-1585758874546-c593da5f29e7?w=1200')",
          backgroundSize: "cover", backgroundPosition: "center"
        }} />
        <div className="relative z-10 px-16">
          <h1 className="font-heading text-5xl tracking-tight text-[#0A0A0A] leading-tight">
            Start<br/>Building<br/>
            <span className="text-[#0052FF]">Today</span>
          </h1>
          <p className="mt-6 text-[#71717A] font-body text-base max-w-sm">
            Create your AI chatbot and install it anywhere in minutes.
          </p>
        </div>
      </div>

      <div className="w-full lg:w-1/2 flex items-center justify-center px-8 bg-white">
        <div className="w-full max-w-sm">
          <p className="uppercase text-xs tracking-[0.2em] text-[#71717A] font-body mb-2">Get Started</p>
          <h2 className="font-heading text-3xl tracking-tight text-[#0A0A0A] mb-8">Create account</h2>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md mb-4 text-sm" data-testid="register-error">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label className="text-sm font-body text-[#0A0A0A] mb-1.5 block">Name</Label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 text-[#71717A]" size={18} />
                <Input data-testid="register-name-input" type="text" value={name} onChange={e => setName(e.target.value)}
                  className="pl-10 h-11 rounded-md border-[#E4E4E7]" placeholder="Your name" required />
              </div>
            </div>
            <div>
              <Label className="text-sm font-body text-[#0A0A0A] mb-1.5 block">Email</Label>
              <div className="relative">
                <EnvelopeSimple className="absolute left-3 top-1/2 -translate-y-1/2 text-[#71717A]" size={18} />
                <Input data-testid="register-email-input" type="email" value={email} onChange={e => setEmail(e.target.value)}
                  className="pl-10 h-11 rounded-md border-[#E4E4E7]" placeholder="you@company.com" required />
              </div>
            </div>
            <div>
              <Label className="text-sm font-body text-[#0A0A0A] mb-1.5 block">Password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-[#71717A]" size={18} />
                <Input data-testid="register-password-input" type={showPw ? "text" : "password"} value={password}
                  onChange={e => setPassword(e.target.value)}
                  className="pl-10 pr-10 h-11 rounded-md border-[#E4E4E7]" placeholder="Min 6 characters" required />
                <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#71717A] hover:text-[#0A0A0A]">
                  {showPw ? <EyeSlash size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
            <div>
              <Label className="text-sm font-body text-[#0A0A0A] mb-1.5 block">Confirm Password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-[#71717A]" size={18} />
                <Input data-testid="register-confirm-input" type="password" value={confirm}
                  onChange={e => setConfirm(e.target.value)}
                  className="pl-10 h-11 rounded-md border-[#E4E4E7]" placeholder="Confirm password" required />
              </div>
            </div>
            <Button data-testid="register-submit-button" type="submit" disabled={loading}
              className="w-full h-11 bg-[#0052FF] hover:bg-[#003ECC] text-white rounded-md font-body transition-colors duration-200">
              {loading ? "Creating..." : "Create Account"}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-[#71717A] font-body">
            Already have an account?{" "}
            <Link to="/login" className="text-[#0052FF] hover:text-[#003ECC] transition-colors font-medium" data-testid="login-link">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
