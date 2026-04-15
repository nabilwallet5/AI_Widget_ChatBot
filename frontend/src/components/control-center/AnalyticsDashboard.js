import { useState, useEffect, useCallback } from "react";
import { ChartBar, Users, ChatCircleDots, Clock, ArrowClockwise } from "@phosphor-icons/react";
import { Button } from "../ui/button";
import axios from "axios";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export function AnalyticsDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    try {
      const { data: summary } = await axios.get(`${API}/analytics/summary`);
      setData(summary);
    } catch (error) {
      console.error("Failed to load analytics:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadAnalytics(); }, [loadAnalytics]);

  const formatMs = (ms) => {
    if (!ms) return "—";
    if (ms < 1000) return `${ms}ms`;
    return `${(ms / 1000).toFixed(1)}s`;
  };

  return (
    <div data-testid="cc-analytics">
      <div className="flex items-center justify-between mb-6">
        <h2 className="font-heading text-2xl tracking-tight text-zinc-900">Analytics</h2>
        <Button onClick={loadAnalytics} variant="outline" className="border-zinc-200 h-8 text-xs rounded-lg" data-testid="analytics-refresh">
          <ArrowClockwise size={12} className={`mr-1 ${loading ? "animate-spin" : ""}`} /> Refresh
        </Button>
      </div>

      {!data ? (
        <p className="text-sm text-zinc-400 font-body">Loading analytics...</p>
      ) : (
        <>
          {/* Stats grid */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <StatCard icon={ChartBar} label="Total Opens" value={data.total_opens} sub={`${data.today_opens} today`} />
            <StatCard icon={ChatCircleDots} label="Total Messages" value={data.total_messages} sub={`${data.today_messages} today`} />
            <StatCard icon={Users} label="Unique Visitors" value={data.unique_visitors} sub="all time" />
            <StatCard icon={Clock} label="Avg Response" value={formatMs(data.avg_response_ms)} sub="response time" />
          </div>

          {/* Popular Questions */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-zinc-200 rounded-xl p-5">
              <h3 className="font-heading text-sm text-zinc-900 mb-3">Popular Questions</h3>
              {data.popular_questions.length === 0 ? (
                <p className="text-xs text-zinc-400 font-body">No questions recorded yet.</p>
              ) : (
                <div className="space-y-1.5">
                  {data.popular_questions.map((q, idx) => (
                    <div key={`q-${q.slice(0, 20)}-${idx}`} className="text-xs text-zinc-600 font-body bg-zinc-50 rounded-lg px-3 py-2 truncate">
                      {q}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white border border-zinc-200 rounded-xl p-5">
              <h3 className="font-heading text-sm text-zinc-900 mb-3">Recent Activity</h3>
              {data.recent_events.length === 0 ? (
                <p className="text-xs text-zinc-400 font-body">No activity yet.</p>
              ) : (
                <div className="space-y-1.5 max-h-64 overflow-auto">
                  {data.recent_events.map((ev) => (
                    <div key={ev.id} className="flex items-center gap-2 text-xs font-body">
                      <span className={`w-2 h-2 rounded-full shrink-0 ${
                        ev.event_type === "message_sent" ? "bg-blue-400" :
                        ev.event_type === "widget_opened" ? "bg-green-400" :
                        ev.event_type === "response_received" ? "bg-purple-400" :
                        "bg-zinc-300"
                      }`} />
                      <span className="text-zinc-600 truncate flex-1">
                        {ev.event_type.replace(/_/g, " ")}
                        {ev.data?.message ? `: ${ev.data.message.slice(0, 40)}` : ""}
                        {ev.data?.response_ms ? ` (${ev.data.response_ms}ms)` : ""}
                      </span>
                      <span className="text-zinc-400 shrink-0">{formatTime(ev.timestamp)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function StatCard({ icon: Icon, label, value, sub }) {
  return (
    <div className="bg-white border border-zinc-200 rounded-xl p-4">
      <div className="flex items-center gap-2 mb-2">
        <Icon size={16} className="text-zinc-400" />
        <span className="text-xs text-zinc-400 font-body uppercase tracking-wider">{label}</span>
      </div>
      <p className="font-heading text-2xl text-zinc-900">{value}</p>
      <p className="text-[10px] text-zinc-400 font-body mt-0.5">{sub}</p>
    </div>
  );
}

function formatTime(isoStr) {
  if (!isoStr) return "";
  try {
    const d = new Date(isoStr);
    const now = new Date();
    const diffMs = now - d;
    if (diffMs < 60000) return "now";
    if (diffMs < 3600000) return `${Math.floor(diffMs / 60000)}m ago`;
    if (diffMs < 86400000) return `${Math.floor(diffMs / 3600000)}h ago`;
    return d.toLocaleDateString();
  } catch {
    return "";
  }
}
