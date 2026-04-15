import { Button } from "../ui/button";
import { CheckCircle, WarningCircle, ArrowClockwise } from "@phosphor-icons/react";

export function HealthMonitor({ checks, onRefresh }) {
  const statusIcon = (status) =>
    status === "ok"
      ? <CheckCircle size={16} weight="fill" className="text-green-500" />
      : <WarningCircle size={16} weight="fill" className="text-amber-500" />;

  return (
    <div data-testid="cc-status">
      <div className="flex items-center justify-between mb-6">
        <h2 className="font-heading text-2xl tracking-tight text-zinc-900">Status</h2>
        <Button onClick={onRefresh} variant="outline" className="border-zinc-200 h-8 text-xs rounded-lg" data-testid="cc-refresh">
          <ArrowClockwise size={12} className="mr-1" /> Refresh
        </Button>
      </div>
      {checks ? (
        <div className="space-y-2">
          {Object.entries(checks).map(([key, val]) => (
            <div key={key} className="bg-white border border-zinc-200 rounded-lg p-3 flex items-center gap-3">
              {statusIcon(val.status)}
              <div className="flex-1">
                <span className="text-sm font-body text-zinc-900 capitalize">{key.replace(/_/g, " ")}</span>
                <span className={`ml-2 text-xs ${val.status === "ok" ? "text-green-600" : "text-amber-600"}`}>
                  {val.status === "ok" ? "OK" : "Needs attention"}
                </span>
              </div>
              <p className="text-xs text-zinc-400 font-body max-w-xs truncate">{val.message}</p>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-sm text-zinc-400 font-body">Loading health checks...</p>
      )}
    </div>
  );
}
