import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAppState } from "../App";
import { Input } from "../components/ui/input";
import { Button } from "../components/ui/button";
import axios from "axios";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function ActivationPage() {
  const [productKey, setProductKey] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { setActivated } = useAppState();
  const navigate = useNavigate();

  const handleActivate = async (e) => {
    e.preventDefault();
    if (!productKey.trim()) { setError("Please enter a product key"); return; }
    setError("");
    setLoading(true);
    try {
      await axios.post(`${API}/activate`, { product_key: productKey });
      setActivated(true);
      navigate("/setup");
    } catch (err) {
      const detail = err.response?.data?.detail;
      setError(typeof detail === "string" ? detail : "Activation failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden" data-testid="activation-page"
      style={{
        background: "linear-gradient(135deg, #0a0e27 0%, #1a1040 30%, #0d1b3e 60%, #081020 100%)"
      }}>
      {/* Circuit board background overlay */}
      <div className="absolute inset-0 opacity-30" style={{
        backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%2300d4ff' fill-opacity='0.15'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
      }} />
      {/* Glow effects */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-cyan-500/10 rounded-full blur-[120px]" />
      <div className="absolute bottom-1/4 left-1/3 w-64 h-64 bg-purple-500/10 rounded-full blur-[100px]" />

      {/* Activation Card */}
      <div className="relative z-10 w-full max-w-md mx-4">
        <div className="bg-white/95 backdrop-blur-xl rounded-2xl shadow-2xl p-8 md:p-10" data-testid="activation-card">
          {/* Badge */}
          <div className="flex justify-center mb-5">
            <span className="inline-block bg-zinc-900 text-white text-xs font-body font-medium px-4 py-1.5 rounded-full tracking-wide" data-testid="activation-badge">
              Activation Required
            </span>
          </div>

          {/* Title */}
          <h1 className="font-heading text-4xl md:text-5xl tracking-tight text-zinc-900 text-center mb-8" data-testid="activation-title">
            Activate Bot
          </h1>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2.5 rounded-lg mb-5 text-sm text-center font-body" data-testid="activation-error">
              {error}
            </div>
          )}

          <form onSubmit={handleActivate} className="space-y-5">
            <Input
              data-testid="activation-key-input"
              value={productKey}
              onChange={e => setProductKey(e.target.value)}
              className="h-14 rounded-lg border-[#b8d8d0] text-center text-base font-body placeholder:text-zinc-400 focus:ring-[#14746F] focus:border-[#14746F]"
              placeholder="Enter Product Key"
              required
            />
            <Button
              data-testid="activation-submit-button"
              type="submit"
              disabled={loading}
              className="w-full h-14 bg-zinc-400 hover:bg-zinc-500 text-white rounded-lg font-body text-base font-medium transition-colors duration-200"
            >
              {loading ? "Activating..." : "Activate Now"}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
