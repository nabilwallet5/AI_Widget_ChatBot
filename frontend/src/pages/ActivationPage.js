import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { Input } from "../components/ui/input";
import { Button } from "../components/ui/button";
import { Key, ShieldCheck } from "@phosphor-icons/react";
import { motion } from "framer-motion";
import axios from "axios";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function ActivationPage() {
  const [productKey, setProductKey] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { user, getAuthHeader, setUser } = useAuth();
  const navigate = useNavigate();

  const handleActivate = async (e) => {
    e.preventDefault();
    if (!productKey.trim()) { setError("Please enter a product key"); return; }
    setError("");
    setLoading(true);
    try {
      await axios.post(`${API}/activate`, { product_key: productKey }, {
        headers: getAuthHeader(), withCredentials: true
      });
      setUser(prev => ({ ...prev, activated: true }));
      navigate("/setup");
    } catch (err) {
      setError(err.response?.data?.detail || "Activation failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex" data-testid="activation-page">
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden items-center justify-center"
        style={{ backgroundImage: "url('https://images.unsplash.com/photo-1585758874546-c593da5f29e7?w=1200')", backgroundSize: "cover", backgroundPosition: "center" }}>
        <div className="absolute inset-0 bg-black/40" />
        <div className="relative z-10 px-16 text-white">
          <ShieldCheck size={64} weight="thin" className="mb-6 text-white/80" />
          <h1 className="font-heading text-5xl tracking-tight leading-tight">
            Activation<br/>Required
          </h1>
          <p className="mt-4 text-white/70 font-body text-base max-w-sm">
            Enter your product key to unlock the chatbot configuration wizard.
          </p>
        </div>
      </div>

      <div className="w-full lg:w-1/2 flex items-center justify-center px-8 bg-white">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="w-full max-w-md"
        >
          <p className="uppercase text-xs tracking-[0.2em] text-[#71717A] font-body mb-2">Step 0</p>
          <h2 className="font-heading text-3xl tracking-tight text-[#0A0A0A] mb-2">Activate Bot</h2>
          <p className="text-[#71717A] font-body text-sm mb-8">Enter the product key you received to begin setup.</p>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md mb-4 text-sm" data-testid="activation-error">
              {error}
            </div>
          )}

          <form onSubmit={handleActivate} className="space-y-5">
            <div>
              <div className="relative">
                <Key className="absolute left-3 top-1/2 -translate-y-1/2 text-[#71717A]" size={20} />
                <Input
                  data-testid="activation-key-input"
                  value={productKey}
                  onChange={e => setProductKey(e.target.value)}
                  className="pl-11 h-12 rounded-md border-[#E4E4E7] text-base font-mono tracking-wider focus:ring-[#0052FF] focus:border-[#0052FF]"
                  placeholder="XXXX-XXXX-XXXX"
                  required
                />
              </div>
              <p className="mt-2 text-xs text-[#71717A] font-body">
                Trial keys: CHATBOT-PRO-2026, CHATBOT-DEMO-KEY, TRIAL-KEY-001
              </p>
            </div>
            <Button
              data-testid="activation-submit-button"
              type="submit" disabled={loading}
              className="w-full h-12 bg-[#0052FF] hover:bg-[#003ECC] text-white rounded-md font-body text-base transition-colors duration-200"
            >
              {loading ? "Activating..." : "Activate Now"}
            </Button>
          </form>
        </motion.div>
      </div>
    </div>
  );
}
