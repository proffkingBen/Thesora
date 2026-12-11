import { MessageSquarePlus, Trash2, Loader2 } from "lucide-react";

function labelFor(conversation) {
  if (conversation.title) return conversation.title;
  const date = conversation.createdAt ? new Date(conversation.createdAt) : null;
  if (!date || Number.isNaN(date.getTime())) return "Conversation";
  const day = date.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  const time = date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  return `Chat on ${day}, ${time}`;
}

export default function ConversationList({ conversations, activeId, openingId, onSelect, onNew, onDelete }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <button
        type="button"
        onClick={onNew}
        className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-3 py-2.5 text-sm font-medium text-white transition hover:bg-brand-700"
      >
        <MessageSquarePlus size={16} aria-hidden="true" /> New chat
      </button>

      {conversations.length === 0 ? (
        <p className="px-1 text-sm text-slate-500">
          Your past conversations about this paper will appear here.
        </p>
      ) : (
        <ul className="-mx-1 flex-1 space-y-1 overflow-y-auto px-1">
          {conversations.map((conversation) => {
            const active = conversation.id === activeId;
            const label = labelFor(conversation);
            return (
              <li
                key={conversation.id}
                className={`flex items-center gap-1 rounded-xl ${active ? "bg-brand-50" : "hover:bg-slate-100"}`}
              >
                <button
                  type="button"
                  onClick={() => onSelect(conversation.id)}
                  aria-current={active ? "true" : undefined}
                  className={`flex min-w-0 flex-1 items-center gap-2 px-3 py-2.5 text-left text-sm ${
                    active ? "font-medium text-brand-700" : "text-slate-700"
                  }`}
                >
                  {openingId === conversation.id && (
                    <Loader2 size={14} className="shrink-0 animate-spin" aria-hidden="true" />
                  )}
                  <span className="truncate">{label}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(conversation)}
                  aria-label={`Delete ${label}`}
                  className="rounded-lg p-2 text-slate-400 transition hover:text-red-600"
                >
                  <Trash2 size={16} aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
