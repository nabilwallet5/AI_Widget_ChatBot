import { Cpu, Database, Globe, Plugs } from "@phosphor-icons/react";

export default function WelcomeStep() {
  return (
    <div data-testid="wizard-welcome-step">
      <p className="uppercase text-xs tracking-[0.2em] text-[#71717A] font-body mb-2">Step 1 of 8</p>
      <h1 className="font-heading text-4xl tracking-tight text-[#0A0A0A] mb-2">Welcome</h1>
      <p className="text-[#71717A] font-body text-base mb-10 max-w-lg">
        Set up your self-hosted chatbot utility. This guided installer configures admin protection, runtime URL, widget behavior, connectors, and embed generation.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-10">
        {[
          { icon: Database, title: "MongoDB Storage", desc: "Internal settings, chat history, and logs stored securely." },
          { icon: Plugs, title: "Connector Layer", desc: "External connector for API, files, and website sources." },
          { icon: Globe, title: "Widget Architecture", desc: "Widget communicates only with your chatbot backend." },
          { icon: Cpu, title: "AI-Powered", desc: "Configurable AI providers including OpenAI, Ollama, and more." },
        ].map((item, i) => (
          <div key={i} className="border border-[#E4E4E7] rounded-md p-5 hover:shadow-sm transition-shadow duration-200">
            <item.icon size={24} weight="regular" className="text-[#0052FF] mb-3" />
            <h3 className="font-heading text-sm tracking-tight text-[#0A0A0A] mb-1">{item.title}</h3>
            <p className="text-[#71717A] font-body text-xs leading-relaxed">{item.desc}</p>
          </div>
        ))}
      </div>

      <div className="bg-[#FAFAFA] border border-[#E4E4E7] rounded-md p-5">
        <h3 className="font-heading text-sm tracking-tight text-[#0A0A0A] mb-2">Architecture</h3>
        <p className="text-[#71717A] font-body text-xs leading-relaxed">
          No direct widget-to-database connections. The browser only talks to your chatbot backend. Customer systems stay behind the connector layer.
        </p>
      </div>
    </div>
  );
}
