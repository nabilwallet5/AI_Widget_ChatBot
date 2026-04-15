import { useState, useEffect, useCallback } from "react";
import { Button } from "../ui/button";
import { CheckCircle, WarningCircle, Rocket, ArrowClockwise } from "@phosphor-icons/react";
import axios from "axios";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function FinishStep({ onFinish }) {
  const [checks, setChecks] = useState(null);
  const [loading, setLoading] = useState(false);

  const runChecks = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await axios.get(`${API}/health`);
      setChecks(data);
    } catch (error) {
      console.error("Health check failed:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { runChecks(); }, [runChecks]);

  const icon = (s) => s === "ok"
    ? <CheckCircle size={18} weight="fill" className="text-green-500" />
    : <WarningCircle size={18} weight="fill" className="text-amber-500" />;

  return (
    <div data-testid="wizard-finish-step">
      <h2 className="font-heading text-xl tracking-tight text-zinc-900 mb-2">Ready to launch</h2>

      <div className="flex gap-3 mb-6">
        <Button data-testid="run-health" onClick={runChecks} disabled={loading}
          className="bg-zinc-900 hover:bg-zinc-800 text-white rounded-lg h-9 px-5 text-sm">
          <ArrowClockwise size={14} className={`mr-1 ${loading ? "animate-spin" : ""}`} />
          {loading ? "Running..." : "Run health checks"}
        </Button>
        <Button data-testid="open-preview-btn" variant="outline" className="border-zinc-200 text-zinc-700 h-9 px-5 rounded-lg text-sm">
          Preview
        </Button>
      </div>

      {checks && (
        <div className="space-y-2 mb-6">
          {Object.entries(checks).map(([key, val]) => (
            <div key={key} className="border border-zinc-200 rounded-lg p-3 flex items-start gap-3">
              {icon(val.status)}
              <div className="flex-1">
                <p className="text-sm font-heading text-zinc-900 capitalize">{key.replace(/_/g, " ")}
                  <span className={`ml-2 text-xs font-body ${val.status === "ok" ? "text-green-600" : "text-amber-600"}`}>
                    {val.status === "ok" ? "OK" : "Needs attention"}
                  </span>
                </p>
                <p className="text-xs text-zinc-400 font-body">{val.message}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      <Button data-testid="finish-launch" onClick={onFinish}
        className="bg-zinc-900 hover:bg-zinc-800 text-white rounded-lg h-11 px-8 text-sm font-body">
        <Rocket size={16} className="mr-2" /> Launch Control Center
      </Button>
    </div>
  );
}
