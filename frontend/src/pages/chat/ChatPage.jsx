import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router";
import {
  ArrowLeft,
  BookOpen,
  Send,
  Sparkles,
  Trash2,
  AlertCircle,
  Info,
  Loader2,
} from "lucide-react";
import Button from "../../components/common/Button.jsx";
import Dialog from "../../components/common/Dialog.jsx";
import MessageBubble from "../../components/chat/MessageBubble.jsx";
import { usePaper } from "../../hooks/usePaper.js";
import {
  getConversations,
  getMessages,
  sendMessage,
  deleteConversation,
} from "../../services/chatService.js";
import { getErrorMessage } from "../../utils/getErrorMessage.js";

const EXAMPLE_QUESTIONS = [
  "What is the main objective of this study?",
  "Explain the methodology used.",
  "What were the key findings?",
  "What limitations did the researchers identify?",
  "Summarize this paper in simple language.",
];

export default function ChatPage() {
  const { id } = useParams();
  const { paper, loading: paperLoading, error: paperError } = usePaper(id);

  const [messages, setMessages] = useState([]);
  const [conversationId, setConversationId] = useState(null);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState("");

  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const [lastQuestion, setLastQuestion] = useState("");

  const [confirmingClear, setConfirmingClear] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [clearError, setClearError] = useState("");

  const bottomRef = useRef(null);

  // Load the most recent conversation for this paper, if there is one
  useEffect(() => {
    let ignore = false;

    async function loadHistory() {
      try {
        const conversations = await getConversations(id);
        const latest = conversations[0];
        if (latest) {
          const history = await getMessages(latest.id);
          if (!ignore) {
            setConversationId(latest.id);
            setMessages(history);
          }
        }
      } catch (error) {
        if (!ignore) setHistoryError(getErrorMessage(error));
      } finally {
        if (!ignore) setHistoryLoading(false);
      }
    }

    loadHistory();
    return () => {
      ignore = true;
    };
  }, [id]);

  // Keep the newest message in view
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length, sending, sendError]);

  const status = String(paper?.status ?? "").toUpperCase();
  const notReady = status === "PENDING" || status === "PROCESSING" || status === "FAILED";

  async function ask(question, { isRetry = false } = {}) {
    const text = question.trim();
    if (!text || sending || notReady) return;

    setSendError("");
    setLastQuestion(text);
    setInput("");
    if (!isRetry) {
      setMessages((previous) => [
        ...previous,
        { id: `you-${Date.now()}`, role: "user", content: text, sources: [] },
      ]);
    }

    setSending(true);
    try {
      const reply = await sendMessage(id, { message: text, conversationId });
      if (reply.conversationId) setConversationId(reply.conversationId);
      setMessages((previous) => [
        ...previous,
        { id: `thesora-${Date.now()}`, role: "assistant", content: reply.content, sources: reply.sources },
      ]);
    } catch (error) {
      setSendError(getErrorMessage(error));
    } finally {
      setSending(false);
    }
  }

  async function handleClear() {
    setClearing(true);
    setClearError("");
    try {
      if (conversationId) await deleteConversation(conversationId);
      setMessages([]);
      setConversationId(null);
      setSendError("");
      setConfirmingClear(false);
    } catch (error) {
      setClearError(getErrorMessage(error));
    } finally {
      setClearing(false);
    }
  }

  function handleKeyDown(event) {
    // Enter sends, Shift+Enter adds a new line
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      ask(input);
    }
  }

  const showEmpty = !historyLoading && messages.length === 0 && !sending;

  return (
    <div className="mx-auto flex h-[calc(100dvh-8rem)] max-w-4xl flex-col gap-4 lg:h-[calc(100dvh-4rem)]">
      {/* Which paper are we talking about? */}
      <header className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <Link
          to={`/papers/${id}`}
          aria-label="Back to paper details"
          className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100"
        >
          <ArrowLeft size={18} aria-hidden="true" />
        </Link>
        <div className="min-w-0 flex-1">
          <p className="text-xs text-slate-500">Chatting about</p>
          {paperLoading ? (
            <div className="mt-1 h-5 w-48 animate-pulse rounded bg-slate-200" aria-hidden="true" />
          ) : paperError ? (
            <p className="text-sm text-red-600">{paperError}</p>
          ) : (
            <h1 className="truncate font-semibold text-slate-900">{paper?.title}</h1>
          )}
        </div>
        <Link
          to={`/papers/${id}/read`}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
        >
          <BookOpen size={16} aria-hidden="true" /> Read PDF
        </Link>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setConfirmingClear(true)}
          disabled={messages.length === 0 || sending}
        >
          <Trash2 size={16} aria-hidden="true" /> Clear chat
        </Button>
      </header>

      {notReady && (
        <div role="status" className="flex items-start gap-2 rounded-xl bg-blue-50 p-3 text-sm text-blue-800">
          <Info size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
          {status === "FAILED"
            ? "This paper could not be processed, so the AI cannot answer questions about it."
            : "Thesora is still reading this paper. You can ask questions as soon as it is ready."}
        </div>
      )}
      {historyError && (
        <div role="alert" className="flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
          <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
          Your earlier messages could not be loaded: {historyError}
        </div>
      )}

      {/* Messages */}
      <div
        role="log"
        aria-live="polite"
        aria-label="Conversation"
        className="flex-1 space-y-5 overflow-y-auto rounded-2xl bg-slate-100/70 p-4 sm:p-6"
      >
        {historyLoading && (
          <div role="status" className="flex items-center justify-center gap-2 py-10 text-slate-500">
            <Loader2 size={18} className="animate-spin text-brand-600" aria-hidden="true" />
            Loading your conversation...
          </div>
        )}

        {showEmpty && (
          <div className="mx-auto max-w-lg py-6 text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-aura-100 text-amber-700">
              <Sparkles size={28} aria-hidden="true" />
            </span>
            <h2 className="mt-4 font-display text-xl font-bold text-slate-900">Ask anything about this paper</h2>
            <p className="mt-2 text-slate-600">
              Answers come from the paper itself, with page references so you can check them.
            </p>
            <div className="mt-6 flex flex-col gap-2">
              {EXAMPLE_QUESTIONS.map((question) => (
                <button
                  key={question}
                  type="button"
                  onClick={() => ask(question)}
                  disabled={notReady}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-left text-sm text-slate-700 transition hover:border-brand-400 hover:bg-brand-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {question}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((message) => (
          <MessageBubble key={message.id} message={message} paperId={id} />
        ))}

        {sending && (
          <div role="status" className="flex items-center gap-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-aura-100 text-amber-700" aria-hidden="true">
              <Sparkles size={16} />
            </span>
            <div className="flex items-center gap-2 rounded-2xl rounded-tl-md border border-slate-200 bg-white px-4 py-3 text-sm text-slate-500 shadow-sm">
              <span className="flex gap-1" aria-hidden="true">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-brand-400" />
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-brand-400 [animation-delay:150ms]" />
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-brand-400 [animation-delay:300ms]" />
              </span>
              Reading the paper...
            </div>
          </div>
        )}

        {sendError && (
          <div role="alert" className="flex flex-wrap items-center gap-3 rounded-xl bg-red-50 p-3 text-sm text-red-700">
            <AlertCircle size={16} className="shrink-0" aria-hidden="true" />
            <span className="flex-1">{sendError}</span>
            <Button size="sm" variant="secondary" onClick={() => ask(lastQuestion, { isRetry: true })}>
              Try again
            </Button>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Composer */}
      <form
        onSubmit={(event) => {
          event.preventDefault();
          ask(input);
        }}
        className="flex items-end gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm"
      >
        <label htmlFor="chat-input" className="sr-only">Your question</label>
        <textarea
          id="chat-input"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={handleKeyDown}
          rows={1}
          maxLength={2000}
          disabled={notReady}
          placeholder={notReady ? "Chat unlocks when the paper is ready" : "Ask a question about this paper"}
          className="max-h-32 min-h-10 flex-1 resize-none bg-transparent px-2 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none disabled:cursor-not-allowed"
        />
        <Button type="submit" disabled={!input.trim() || sending || notReady} aria-label="Send message">
          <Send size={16} aria-hidden="true" /> Send
        </Button>
      </form>

      <Dialog open={confirmingClear} onClose={() => setConfirmingClear(false)} title="Clear this conversation?">
        <p className="text-slate-600">
          Your messages and the answers will be removed. The paper stays in your library.
        </p>
        {clearError && <p role="alert" className="mt-3 text-sm text-red-600">{clearError}</p>}
        <div className="mt-6 flex justify-end gap-3">
          <Button variant="secondary" onClick={() => setConfirmingClear(false)} disabled={clearing}>Cancel</Button>
          <Button variant="danger" onClick={handleClear} loading={clearing}>
            {clearing ? "Clearing..." : "Clear chat"}
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
