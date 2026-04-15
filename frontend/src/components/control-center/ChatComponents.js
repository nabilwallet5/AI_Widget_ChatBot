import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { PaperPlaneTilt, Export } from "@phosphor-icons/react";

export function ConversationList({ conversations, activeConv, onSelect, onNewChat }) {
  return (
    <div className="bg-white border border-zinc-200 rounded-xl p-3">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-body uppercase tracking-[0.1em] text-zinc-400">Conversations</span>
        <Button variant="outline" onClick={onNewChat} className="h-6 px-2 text-[10px] border-zinc-200 rounded" data-testid="new-chat">
          New
        </Button>
      </div>
      <div className="space-y-1 max-h-36 overflow-auto">
        {conversations.map((conv) => (
          <button
            key={conv.id}
            onClick={() => onSelect(conv.id)}
            data-testid={`conv-${conv.id}`}
            className={`w-full text-left px-2 py-1.5 rounded text-xs font-body truncate ${
              activeConv === conv.id ? "bg-zinc-100 text-zinc-900" : "text-zinc-600 hover:bg-zinc-50"
            }`}
          >
            {conv.title || "Untitled"}
          </button>
        ))}
        {conversations.length === 0 && (
          <p className="text-xs text-zinc-400 text-center py-2">None yet</p>
        )}
      </div>
    </div>
  );
}

export function ChatPanel({
  messages, chatInput, setChatInput, onSend, sending, activeConv, onExport,
}) {
  return (
    <div className="lg:col-span-2 bg-white border border-zinc-200 rounded-xl flex flex-col" style={{ height: 460 }}>
      <div className="p-3 border-b border-zinc-100 flex items-center justify-between bg-zinc-50 rounded-t-xl">
        <span className="text-sm font-heading text-zinc-900">Chat</span>
        <div className="flex gap-1">
          {["json", "txt", "csv"].map((fmt) => (
            <Button
              key={fmt}
              variant="outline"
              onClick={() => onExport(fmt)}
              disabled={!activeConv}
              className="h-6 px-2 text-[10px] border-zinc-200 rounded"
              data-testid={`export-${fmt}`}
            >
              <Export size={8} className="mr-0.5" />
              {fmt.toUpperCase()}
            </Button>
          ))}
        </div>
      </div>
      <div className="flex-1 overflow-auto p-4 space-y-2">
        {messages.length === 0 && (
          <p className="text-sm text-zinc-400 text-center font-body mt-16">Start a conversation</p>
        )}
        {messages.map((msg) => (
          <div key={msg.id} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
            <div
              className={`max-w-[75%] px-3 py-2 rounded-xl text-sm font-body ${
                msg.role === "user" ? "bg-zinc-900 text-white" : "bg-zinc-100 text-zinc-900"
              }`}
              data-testid={`msg-${msg.role}`}
            >
              {msg.content}
            </div>
          </div>
        ))}
        {sending && (
          <div className="flex justify-start">
            <div className="bg-zinc-100 px-3 py-2 rounded-xl text-sm text-zinc-400 animate-pulse">Thinking...</div>
          </div>
        )}
      </div>
      <div className="border-t border-zinc-100 p-3 flex gap-2">
        <Input
          data-testid="chat-input"
          value={chatInput}
          onChange={(e) => setChatInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && onSend()}
          placeholder="Type a message..."
          className="h-10 rounded-lg border-zinc-200 flex-1"
        />
        <Button
          onClick={onSend}
          disabled={sending || !chatInput.trim()}
          className="bg-zinc-900 hover:bg-zinc-800 text-white rounded-lg h-10 px-4"
          data-testid="chat-send"
        >
          <PaperPlaneTilt size={16} />
        </Button>
      </div>
    </div>
  );
}
