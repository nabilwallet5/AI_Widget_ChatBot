import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useAppState } from "../App";
import { Button } from "../components/ui/button";
import { motion, AnimatePresence } from "framer-motion";
import { Check } from "@phosphor-icons/react";
import axios from "axios";
import WelcomeStep from "../components/wizard/WelcomeStep";
import AdminStep from "../components/wizard/AdminStep";
import IdentityStep from "../components/wizard/IdentityStep";
import RuntimeStep from "../components/wizard/RuntimeStep";
import DesignStep from "../components/wizard/DesignStep";
import ConnectorsStep from "../components/wizard/ConnectorsStep";
import EmbedStep from "../components/wizard/EmbedStep";
import FinishStep from "../components/wizard/FinishStep";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const STEPS = [
  { id: 1, label: "Welcome" },
  { id: 2, label: "Admin" },
  { id: 3, label: "Identity" },
  { id: 4, label: "Runtime" },
  { id: 5, label: "Design" },
  { id: 6, label: "Connectors" },
  { id: 7, label: "Embed" },
  { id: 8, label: "Finish" },
];

export default function SetupWizard() {
  const { setSetupCompleted } = useAppState();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [maxStep, setMaxStep] = useState(1);
  const [config, setConfig] = useState({
    bot_name: "Local Support Assistant", icon_text: "LS",
    welcome_message: "Welcome — ask anything about installation, onboarding, or support.",
    runtime_url: "http://localhost:3000", bind_host: "0.0.0.0", bind_port: "8001",
    allowed_domains: ["localhost:3000", "127.0.0.1:3000", "localhost", "http://localhost:3000"],
    ai_provider: "placeholder", ai_model: "", custom_api_key: "", custom_api_endpoint: "",
    accent_color: "#14746F", theme: "light", widget_position: "bottom-right",
    launcher_label: "Open assistant", avatar_mode: "initials",
    avatar_url: "", avatar_filename: "",
    teaser_enabled: true, teaser_text: "Please ask me", teaser_position: "left",
    teaser_animation: "fade", teaser_hide_when_open: true, border_radius: 24,
    faqs: [], website_url: "https://example.com",
    rest_api_url: "https://httpbin.org/get", rest_api_method: "GET",
    rest_api_token: "", rest_api_headers: "{}",
    target_app_name: "My Web App", target_app_domain: "https://myapp.com",
    db_host: "127.0.0.1", db_port: "3306", db_name: "my_database",
    db_user: "db_user", db_password: "", search_table: "products", search_column: "description",
    jwt_secret_config: "", jwt_algorithm: "HS256",
    cors_origins: "https://myapp.com,https://www.myapp.com",
    require_auth: false, auth_method: "localStorage", auth_key: "",
    setup_step: 1, setup_completed: false,
  });

  useEffect(() => {
    const loadSavedConfig = async () => {
      try {
        const { data } = await axios.get(`${API}/setup/load`);
        if (data && data.bot_name) {
          setConfig(prev => ({ ...prev, ...data }));
          if (data.setup_step && data.setup_step > 1) {
            setStep(data.setup_step);
            setMaxStep(data.setup_step);
          }
        }
      } catch (error) {
        console.error("Failed to load saved config:", error);
      }
    };
    loadSavedConfig();
  }, []); // API is a module-level constant, safe to omit

  const saveConfig = useCallback(async (updates, newStep) => {
    const updated = { ...config, ...updates, setup_step: newStep || step };
    setConfig(updated);
    try { await axios.post(`${API}/setup/save`, updated); } catch (err) { console.error("Save error:", err); }
  }, [config, step]);

  const goNext = async () => {
    const nextStep = Math.min(step + 1, 8);
    await saveConfig({}, nextStep);
    setStep(nextStep);
    setMaxStep(prev => Math.max(prev, nextStep));
  };
  const goBack = () => setStep(Math.max(step - 1, 1));

  const finishSetup = async () => {
    await saveConfig({ setup_completed: true }, 8);
    setSetupCompleted(true);
    navigate("/control-center");
  };

  const updateConfig = (u) => setConfig(prev => ({ ...prev, ...u }));

  const getStepCircleClass = (stepId, currentStep, highestStep) => {
    if (stepId === currentStep) return "bg-zinc-900 text-white shadow-md";
    if (stepId < highestStep) return "bg-[#c8e6e3] text-[#14746F] cursor-pointer";
    if (stepId <= highestStep) return "bg-[#c8e6e3] text-[#14746F] cursor-pointer";
    return "bg-zinc-100 text-zinc-400 border border-zinc-200";
  };

  const renderStep = () => {
    const p = { config, updateConfig, saveConfig };
    switch (step) {
      case 1: return <WelcomeStep {...p} />;
      case 2: return <AdminStep {...p} />;
      case 3: return <IdentityStep {...p} />;
      case 4: return <RuntimeStep {...p} />;
      case 5: return <DesignStep {...p} />;
      case 6: return <ConnectorsStep {...p} />;
      case 7: return <EmbedStep {...p} />;
      case 8: return <FinishStep {...p} onFinish={finishSetup} />;
      default: return <WelcomeStep {...p} />;
    }
  };

  return (
    <div className="min-h-screen bg-[#f5f3ee] flex items-start justify-center py-6 px-4" data-testid="setup-wizard"
      style={{
        backgroundImage: `url("data:image/svg+xml,%3Csvg width='100' height='100' viewBox='0 0 100 100' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M11 18c3.866 0 7-3.134 7-7s-3.134-7-7-7-7 3.134-7 7 3.134 7 7 7zm48 25c3.866 0 7-3.134 7-7s-3.134-7-7-7-7 3.134-7 7 3.134 7 7 7zm-43-7c1.657 0 3-1.343 3-3s-1.343-3-3-3-3 1.343-3 3 1.343 3 3 3zm63 31c1.657 0 3-1.343 3-3s-1.343-3-3-3-3 1.343-3 3 1.343 3 3 3z' fill='%23d4cfc5' fill-opacity='0.2' fill-rule='evenodd'/%3E%3C/svg%3E")`,
      }}>
      <div className="w-full max-w-3xl">
        {/* Card */}
        <div className="bg-white rounded-2xl shadow-sm border border-zinc-200/60 overflow-hidden">
          {/* Header */}
          <div className="px-8 pt-8 pb-0">
            <p className="uppercase text-xs tracking-[0.2em] text-zinc-400 font-body mb-1">Installable Chatbot Utility</p>
            <h1 className="font-heading text-4xl md:text-5xl tracking-tight text-zinc-900 mb-6">
              {STEPS[step - 1].label}
            </h1>

            {/* Horizontal Step Progress */}
            <div className="flex items-center justify-center gap-0 mb-8" data-testid="step-progress">
              {STEPS.map((s, i) => (
                <div key={s.id} className="flex items-center">
                  <button
                    onClick={() => s.id <= maxStep && setStep(s.id)}
                    data-testid={`wizard-step-${s.id}`}
                    className="flex flex-col items-center group"
                  >
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-body font-medium transition-all duration-200 ${
                      getStepCircleClass(s.id, step, maxStep)
                    }`}>
                      {s.id < step ? <Check size={12} weight="bold" /> : s.id}
                    </div>
                    <span className={`text-[10px] mt-1 font-body whitespace-nowrap ${
                      s.id === step ? "text-zinc-900 font-medium" : "text-zinc-400"
                    }`}>{s.label}</span>
                  </button>
                  {i < STEPS.length - 1 && (
                    <div className={`w-6 md:w-10 h-px mx-0.5 mt-[-14px] ${
                      s.id < step ? "bg-[#c8e6e3]" : "bg-zinc-200"
                    }`} />
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Step Content */}
          <div className="px-8 pb-4">
            <AnimatePresence mode="wait">
              <motion.div
                key={step}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.2 }}
              >
                {renderStep()}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Footer */}
          <div className="px-8 py-5 border-t border-zinc-100 flex items-center justify-between">
            <p className="text-xs text-zinc-400 font-body">Step {step} of 8</p>
            <div className="flex gap-2">
              <Button
                data-testid="wizard-back-button"
                variant="outline"
                onClick={goBack}
                disabled={step === 1}
                className="h-10 px-5 rounded-lg border-zinc-200 text-zinc-700 hover:bg-zinc-50 font-body text-sm"
              >
                Back
              </Button>
              {step < 8 && (
                <Button
                  data-testid="wizard-next-button"
                  onClick={goNext}
                  className="h-10 px-5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white font-body text-sm"
                >
                  Next
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
