import { useState, useEffect } from "react";
import { Button } from "../ui/button";
import { CheckCircle, WarningCircle, XCircle, Rocket, ArrowClockwise } from "@phosphor-icons/react";
import axios from "axios";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function FinishStep({ config, botId, headers, onFinish }) {
  const [checks, setChecks] = useState(null);
  const [loading, setLoading] = useState(false);

  const runHealthChecks = async () => {
    if (!botId) return;
    setLoading(true);
    try {
      const { data } = await axios.get(`${API}/health/${botId}`, {
        headers, withCredentials: true
      });
      setChecks(data);
    } catch (err) {
      console.error("Health check error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (botId) runHealthChecks();
  }, [botId]); // eslint-disable-line react-hooks/exhaustive-deps

  const statusIcon = (status) => {
    if (status === "ok") return <CheckCircle size={20} weight="fill" className="text-[#00C853]" />;
    if (status === "warning") return <WarningCircle size={20} weight="fill" className="text-[#FFD600]" />;
    return <XCircle size={20} weight="fill" className="text-red-500" />;
  };

  const statusLabel = (status) => {
    if (status === "ok") return "OK";
    if (status === "warning") return "Needs attention";
    return "Error";
  };

  return (
    <div data-testid="wizard-finish-step">
      <p className="uppercase text-xs tracking-[0.2em] text-[#71717A] font-body mb-2">Step 8 of 8</p>
      <h1 className="font-heading text-4xl tracking-tight text-[#0A0A0A] mb-2">Ready to launch</h1>
      <p className="text-[#71717A] font-body text-base mb-8">Review your configuration and run health checks.</p>

      <div className="flex gap-3 mb-8">
        <Button
          data-testid="run-health-checks-button"
          onClick={runHealthChecks}
          disabled={loading}
          className="bg-[#0052FF] hover:bg-[#003ECC] text-white rounded-md h-10 px-6"
        >
          <ArrowClockwise size={16} className={`mr-2 ${loading ? "animate-spin" : ""}`} />
          {loading ? "Running..." : "Run health checks"}
        </Button>
      </div>

      {checks && (
        <div className="space-y-3 mb-8">
          {Object.entries(checks).map(([key, val]) => (
            <div key={key} className="border border-[#E4E4E7] rounded-md p-4 flex items-start gap-3">
              {statusIcon(val.status)}
              <div>
                <p className="text-sm font-heading text-[#0A0A0A] capitalize">
                  {key.replace(/_/g, " ")}
                  <span className={`ml-2 text-xs font-body ${
                    val.status === "ok" ? "text-[#00C853]" : val.status === "warning" ? "text-[#FFD600]" : "text-red-500"
                  }`}>
                    {statusLabel(val.status)}
                  </span>
                </p>
                <p className="text-xs text-[#71717A] font-body mt-0.5">{val.message}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      <Button
        data-testid="finish-setup-button"
        onClick={onFinish}
        className="bg-[#0052FF] hover:bg-[#003ECC] text-white rounded-md h-12 px-8 text-base"
      >
        <Rocket size={18} className="mr-2" /> Launch Control Center
      </Button>
    </div>
  );
}
