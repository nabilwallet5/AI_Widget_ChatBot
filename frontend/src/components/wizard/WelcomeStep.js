export default function WelcomeStep() {
  return (
    <div data-testid="wizard-welcome-step">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Left */}
        <div>
          <span className="inline-block bg-[#e8f5e9] text-[#2e7d32] text-xs font-body font-medium px-3 py-1 rounded-full mb-4">
            Local utility mode
          </span>
          <h2 className="font-heading text-2xl tracking-tight text-zinc-900 mb-3">
            Set up your self-hosted chatbot utility
          </h2>
          <p className="text-sm text-zinc-500 font-body leading-relaxed mb-6">
            This guided installer configures local admin protection, runtime URL, widget behavior, connectors, and embed generation with SQLite-first internal storage.
          </p>
          <div className="space-y-2">
            {[
              { id: "sqlite", text: "SQLite-first internal storage for local installs" },
              { id: "connector", text: "External connector layer prepared for API, files, and website sources" },
              { id: "arch", text: "Widget → Backend → Connector layer architecture" },
            ].map((item) => (
              <div key={item.id} className="bg-zinc-50 border border-zinc-200 rounded-lg px-4 py-3">
                <p className="text-sm text-zinc-700 font-body">{item.text}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Right - Dark card */}
        <div className="bg-zinc-900 rounded-xl p-6 text-white">
          <h3 className="font-heading text-xl tracking-tight mb-3">Simple local-first architecture</h3>
          <p className="text-sm text-zinc-300 font-body leading-relaxed mb-4">
            Internal settings, embed keys, chat history, and logs are kept in SQLite. Customer systems stay behind the connector layer.
          </p>
          <div className="space-y-3">
            <div className="bg-zinc-800 rounded-lg px-4 py-3">
              <p className="text-sm text-zinc-300 font-body">
                No direct widget-to-database connections. The browser only talks to your chatbot backend.
              </p>
            </div>
            <div className="bg-zinc-800 rounded-lg px-4 py-3">
              <p className="text-sm text-zinc-300 font-body">
                MariaDB remains an optional advanced/server mode later, not a requirement for every install.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
