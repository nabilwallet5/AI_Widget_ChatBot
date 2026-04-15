import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { Input } from "../components/ui/input";
import { Button } from "../components/ui/button";
import { Label } from "../components/ui/label";
import { Eye, EyeSlash, EnvelopeSimple, Lock } from "@phosphor-icons/react";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    const result = await login(email, password);
    setLoading(false);
    if (result.success) {
      if (result.data.activated) navigate("/control-center");
      else navigate("/activate");
    } else {
      setError(result.error);
    }
  };

  return (
    <div className="min-h-screen flex" data-testid="login-page">
      <div className="hidden lg:flex lg:w-1/2 bg-[#F5F5F0] items-center justify-center relative overflow-hidden">
        <div className="absolute inset-0 opacity-10" style={{
          backgroundImage: "url('https://images.unsplash.com/photo-1585758874546-c593da5f29e7?w=1200')",
          backgroundSize: "cover", backgroundPosition: "center"
        }} />
        <div className="relative z-10 px-16">
          <h1 className="font-heading text-5xl tracking-tight text-[#0A0A0A] leading-tight">
            Chatbot<br/>Widget<br/>
            <span className="text-[#0052FF]">Platform</span>
          </h1>
          <p className="mt-6 text-[#71717A] font-body text-base max-w-sm">
            Install AI chatbots on your website without touching a single line of code.
          </p>
        </div>
      </div>

      <div className="w-full lg:w-1/2 flex items-center justify-center px-8 bg-white">
        <div className="w-full max-w-sm">
          <p className="uppercase text-xs tracking-[0.2em] text-[#71717A] font-body mb-2">Sign In</p>
          <h2 className="font-heading text-3xl tracking-tight text-[#0A0A0A] mb-8">Welcome back</h2>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md mb-4 text-sm" data-testid="login-error">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <Label className="text-sm font-body text-[#0A0A0A] mb-1.5 block">Email</Label>
              <div className="relative">
                <EnvelopeSimple className="absolute left-3 top-1/2 -translate-y-1/2 text-[#71717A]" size={18} />
                <Input
                  data-testid="login-email-input"
                  type="email" value={email} onChange={e => setEmail(e.target.value)}
                  className="pl-10 h-11 rounded-md border-[#E4E4E7] focus:ring-[#0052FF] focus:border-[#0052FF]"
                  placeholder="you@company.com" required
                />
              </div>
            </div>
            <div>
              <Label className="text-sm font-body text-[#0A0A0A] mb-1.5 block">Password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-[#71717A]" size={18} />
                <Input
                  data-testid="login-password-input"
                  type={showPw ? "text" : "password"} value={password} onChange={e => setPassword(e.target.value)}
                  className="pl-10 pr-10 h-11 rounded-md border-[#E4E4E7] focus:ring-[#0052FF] focus:border-[#0052FF]"
                  placeholder="Enter password" required
                />
                <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#71717A] hover:text-[#0A0A0A] transition-colors">
                  {showPw ? <EyeSlash size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
            <Button
              data-testid="login-submit-button"
              type="submit" disabled={loading}
              className="w-full h-11 bg-[#0052FF] hover:bg-[#003ECC] text-white rounded-md font-body transition-colors duration-200"
            >
              {loading ? "Signing in..." : "Sign In"}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-[#71717A] font-body">
            Don't have an account?{" "}
            <Link to="/register" className="text-[#0052FF] hover:text-[#003ECC] transition-colors font-medium" data-testid="register-link">
              Create one
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
