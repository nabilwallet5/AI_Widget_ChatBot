import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { Button } from "../components/ui/button";
import { motion, AnimatePresence } from "framer-motion";
import { Check, CaretRight, CaretLeft } from "@phosphor-icons/react";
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
  { id: 1, label: "Welcome", key: "welcome" },
  { id: 2, label: "Admin", key: "admin" },
  { id: 3, label: "Identity", key: "identity" },
  { id: 4, label: "Runtime", key: "runtime" },
  { id: 5, label: "Design", key: "design" },
  { id: 6, label: "Connectors", key: "connectors" },
  { id: 7, label: "Embed", key: "embed" },
  { id: 8, label: "Finish", key: "finish" },
];

export default function SetupWizard() {
  const { user, getAuthHeader } = useAuth();
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(1);
  const [botId, setBotId] = useState(null);
  const [config, setConfig] = useState({
    bot_name: "Support Assistant",
    icon_text: "SA",
    welcome_message: "Welcome! How can I help you?",
    runtime_url: process.env.REACT_APP_BACKEND_URL || "",
    bind_host: "0.0.0.0",
    bind_port: "8001",
    allowed_domains: [],
    ai_provider: "openai",
    ai_model: "gpt-4o-mini",
    custom_api_key: "",
    custom_api_endpoint: "",
    accent_color: "#0052FF",
    theme: "light",
    widget_position: "bottom-right",
    launcher_label: "Open assistant",
    avatar_mode: "initials",
    teaser_enabled: true,
    teaser_text: "Need help?",
    teaser_position: "left",
    teaser_animation: "fade",
    border_radius: 24,
    faqs: [],
    website_url: "",
    rest_api_url: "",
    rest_api_method: "GET",
    rest_api_token: "",
    rest_api_headers: {},
    target_app_name: "",
    target_app_domain: "",
    db_host: "",
    db_port: "3306",
    db_name: "",
    db_user: "",
    db_password: "",
    search_table: "",
    search_column: "",
    jwt_secret_config: "",
    jwt_algorithm: "HS256",
    cors_origins: "",
    require_auth: false,
    auth_method: "localStorage",
    auth_key: "",
    setup_step: 1,
    setup_completed: false,
  });

  const headers = getAuthHeader();

  // Create or load bot on mount
  useEffect(() => {
    const loadBot = async () => {
      try {
        const { data } = await axios.get(`${API}/bots`, { headers, withCredentials: true });
        if (data.length > 0) {
          const bot = data[0];
          setBotId(bot.id);
          setConfig(prev => ({ ...prev, ...bot }));
          if (bot.setup_step) setCurrentStep(bot.setup_step);
        }
      } catch (err) {
        console.error("Error loading bots:", err);
      }
    };
    loadBot();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const saveConfig = useCallback(async (newConfig, step) => {
    const updated = { ...config, ...newConfig, setup_step: step || currentStep };
    setConfig(updated);
    try {
      if (botId) {
        await axios.put(`${API}/bots/${botId}`, updated, { headers, withCredentials: true });
      } else {
        const { data } = await axios.post(`${API}/bots`, updated, { headers, withCredentials: true });
        setBotId(data.id);
      }
    } catch (err) {
      console.error("Save error:", err);
    }
  }, [botId, config, currentStep, headers]);

  const goNext = async (stepData) => {
    const nextStep = Math.min(currentStep + 1, 8);
    await saveConfig(stepData || {}, nextStep);
    setCurrentStep(nextStep);
  };

  const goBack = () => {
    setCurrentStep(Math.max(currentStep - 1, 1));
  };

  const finishSetup = async () => {
    await saveConfig({ setup_completed: true, setup_step: 8 }, 8);
    navigate("/control-center");
  };

  const updateConfig = (updates) => {
    setConfig(prev => ({ ...prev, ...updates }));
  };

  const renderStep = () => {
    const props = { config, updateConfig, botId, headers };
    switch (currentStep) {
      case 1: return <WelcomeStep {...props} />;
      case 2: return <AdminStep {...props} />;
      case 3: return <IdentityStep {...props} />;
      case 4: return <RuntimeStep {...props} />;
      case 5: return <DesignStep {...props} />;
      case 6: return <ConnectorsStep {...props} />;
      case 7: return <EmbedStep {...props} />;
      case 8: return <FinishStep {...props} onFinish={finishSetup} />;
      default: return <WelcomeStep {...props} />;
    }
  };

  return (
    <div className="min-h-screen bg-white flex" data-testid="setup-wizard">
      {/* Left Sidebar - Steps */}
      <div className="w-72 border-r border-[#E4E4E7] bg-[#FAFAFA] flex flex-col py-8 px-6 shrink-0">
        <div className="mb-8">
          <p className="uppercase text-xs tracking-[0.2em] text-[#71717A] font-body mb-1">Setup</p>
          <h2 className="font-heading text-xl tracking-tight text-[#0A0A0A]">Chatbot Utility</h2>
        </div>
        <nav className="space-y-1 flex-1">
          {STEPS.map((step) => (
            <button
              key={step.id}
              data-testid={`wizard-step-${step.id}`}
              onClick={() => step.id <= currentStep && setCurrentStep(step.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-body transition-colors duration-200 text-left ${
                step.id === currentStep
                  ? "bg-white border border-[#E4E4E7] text-[#0A0A0A] font-medium shadow-sm"
                  : step.id < currentStep
                  ? "text-[#0052FF] hover:bg-white/60 cursor-pointer"
                  : "text-[#71717A] cursor-default"
              }`}
            >
              <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs shrink-0 ${
                step.id < currentStep
                  ? "bg-[#0052FF] text-white"
                  : step.id === currentStep
                  ? "bg-[#0A0A0A] text-white"
                  : "bg-[#E4E4E7] text-[#71717A]"
              }`}>
                {step.id < currentStep ? <Check size={12} weight="bold" /> : step.id}
              </span>
              {step.label}
            </button>
          ))}
        </nav>
        <p className="text-xs text-[#71717A] font-body mt-auto">Step {currentStep} of 8</p>
      </div>

      {/* Right Content */}
      <div className="flex-1 flex flex-col">
        <div className="flex-1 overflow-auto px-12 py-10">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentStep}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.25 }}
            >
              {renderStep()}
            </motion.div>
          </AnimatePresence>
        </div>
        {/* Navigation */}
        {currentStep < 8 && (
          <div className="border-t border-[#E4E4E7] px-12 py-4 flex justify-between">
            <Button
              data-testid="wizard-back-button"
              variant="outline"
              onClick={goBack}
              disabled={currentStep === 1}
              className="border-[#E4E4E7] text-[#0A0A0A] hover:bg-[#FAFAFA] rounded-md h-10 px-6"
            >
              <CaretLeft size={16} className="mr-1" /> Back
            </Button>
            <Button
              data-testid="wizard-next-button"
              onClick={() => goNext()}
              className="bg-[#0052FF] hover:bg-[#003ECC] text-white rounded-md h-10 px-6"
            >
              Next <CaretRight size={16} className="ml-1" />
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
