import { Link } from "react-router";
import { Sparkles, User, FileText } from "lucide-react";

export default function MessageBubble({ message, paperId }) {
  const isUser = message.role === "user";
  const sources = message.sources ?? [];

  return (
    <div className={`flex gap-3 ${isUser ? "flex-row-reverse" : ""}`}>
      <span
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
          isUser ? "bg-brand-100 text-brand-700" : "bg-aura-100 text-amber-700"
        }`}
        aria-hidden="true"
      >
        {isUser ? <User size={16} /> : <Sparkles size={16} />}
      </span>

      <div className={`max-w-[85%] ${isUser ? "text-right" : ""}`}>
        <p className="sr-only">{isUser ? "You said:" : "Thesora said:"}</p>
        <div
          className={`inline-block rounded-2xl px-4 py-3 text-left text-sm leading-relaxed ${
            isUser
              ? "rounded-tr-md bg-brand-600 text-white"
              : "rounded-tl-md border border-slate-200 bg-white text-slate-800 shadow-sm"
          }`}
        >
          <p className="whitespace-pre-wrap break-words">{message.content}</p>
        </div>

        {!isUser && sources.length > 0 && (
          <div className="mt-2 space-y-1.5">
            <p className="flex items-center gap-1 text-xs font-medium text-slate-500">
              <FileText size={12} aria-hidden="true" /> Where this comes from
            </p>
            <ul className="space-y-1.5">
              {sources.map((source, index) => (
                <li key={index} className="rounded-xl bg-slate-100 px-3 py-2 text-xs text-slate-600">
                  {source.page ? (
                    <Link
                      to={`/papers/${paperId}/read?page=${source.page}`}
                      className="font-medium text-brand-700 hover:underline"
                    >
                      Page {source.page}
                    </Link>
                  ) : (
                    <span className="font-medium text-slate-700">Source {index + 1}</span>
                  )}
                  {source.text && <p className="mt-0.5 line-clamp-2">{source.text}</p>}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
