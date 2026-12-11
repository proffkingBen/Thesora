import { Link } from "react-router";
import {
  Library,
  BookOpen,
  MessageSquare,
  Quote,
  Upload,
  Sparkles,
  GraduationCap,
  ShieldCheck,
  Info,
} from "lucide-react";
import Logo from "../components/common/Logo.jsx";
import ThemeToggle from "../components/common/ThemeToggle.jsx";
import { useAuth } from "../hooks/useAuth.js";

const features = [
  {
    icon: Library,
    title: "One calm library",
    text: "Keep every paper in one place. Search by title or author, sort, and filter by processing status.",
  },
  {
    icon: BookOpen,
    title: "Read without leaving",
    text: "Read PDFs, Word documents, presentations, text, and Markdown in the built-in reader.",
  },
  {
    icon: MessageSquare,
    title: "Ask your paper questions",
    text: "Chat with an AI assistant that answers from the paper you are reading, not from the open internet.",
  },
  {
    icon: Quote,
    title: "Answers you can check",
    text: "Each answer points to the pages it came from, so you can jump straight to the source.",
  },
];

const steps = [
  { icon: Upload, title: "Upload a paper", text: "Add a PDF, DOCX, PPT/PPTX, TXT, or Markdown file with its title, author, and abstract." },
  { icon: Sparkles, title: "Let Thesora read it", text: "The paper is processed in the background. You will see its status." },
  { icon: MessageSquare, title: "Ask and understand", text: "Ask about the method, the findings, or the limitations, then verify on the page." },
];

const buttonPrimary =
  "inline-flex items-center justify-center rounded-xl bg-brand-600 px-6 py-3 font-medium text-white shadow-sm transition hover:bg-brand-700";
const buttonSecondary =
  "inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-6 py-3 font-medium text-slate-700 transition hover:bg-slate-50";

export default function LandingPage() {
  const { isAuthenticated, initializing } = useAuth();

  return (
    <div className="min-h-screen bg-white">
      <header className="sticky top-0 z-20 border-b border-slate-200/70 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Logo />
          <nav aria-label="Account" className="flex items-center gap-2 sm:gap-3">
            <ThemeToggle />
            {!initializing && isAuthenticated ? (
              <Link to="/dashboard" className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-700">
                Go to dashboard
              </Link>
            ) : (
              <>
                <Link to="/login" className="px-3 py-2 text-sm font-medium text-slate-600 hover:text-brand-700">
                  Log in
                </Link>
                <Link to="/register" className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-700">
                  Get started
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="bg-gradient-to-b from-brand-50 to-white">
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-6 py-16 lg:grid-cols-2 lg:py-24">
            <div>
              <h1 className="font-display text-4xl font-bold leading-tight text-slate-900 sm:text-5xl">
                Read deeper, study smarter, and finish your thesis with confidence.
              </h1>
              <p className="mt-5 max-w-xl text-lg text-slate-600">
                Thesora keeps your research papers organised and lets you ask an AI assistant questions about
                what you are reading, with page references you can check.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link to="/register" className={buttonPrimary}>Create your free account</Link>
                <Link to="/login" className={buttonSecondary}>Log in</Link>
              </div>
            </div>

            {/* An illustration of how an answer looks. Real answers come from your own papers. */}
            <figure aria-label="Example of an answer with a page reference" className="rounded-3xl border border-slate-200 bg-white p-5 shadow-lg">
              <p className="text-xs text-slate-500">Example</p>
              <div className="mt-3 flex justify-end">
                <p className="max-w-[85%] rounded-2xl rounded-tr-md bg-brand-600 px-4 py-3 text-sm text-white">
                  What limitations did the researchers identify?
                </p>
              </div>
              <div className="mt-3 flex gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-aura-100 text-amber-700" aria-hidden="true">
                  <Sparkles size={16} />
                </span>
                <div>
                  <p className="rounded-2xl rounded-tl-md border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800">
                    The authors note a small sample size and that the study covered only one region, so the
                    results may not generalise.
                  </p>
                  <p className="mt-2 inline-block rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-brand-700">
                    Page 12
                  </p>
                </div>
              </div>
            </figure>
          </div>
        </section>

        {/* Features */}
        <section aria-labelledby="features-heading" className="mx-auto max-w-6xl px-6 py-16">
          <h2 id="features-heading" className="font-display text-3xl font-bold text-slate-900">
            Everything you need to work through a paper
          </h2>
          <div className="mt-10 grid gap-8 sm:grid-cols-2">
            {features.map(({ icon: Icon, title, text }) => (
              <div key={title} className="flex gap-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                  <Icon size={22} aria-hidden="true" />
                </span>
                <div>
                  <h3 className="font-semibold text-slate-900">{title}</h3>
                  <p className="mt-1 text-slate-600">{text}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* How the AI assistant works: a real sequence, so numbered */}
        <section aria-labelledby="how-heading" className="bg-slate-50">
          <div className="mx-auto max-w-6xl px-6 py-16">
            <h2 id="how-heading" className="font-display text-3xl font-bold text-slate-900">
              How the AI research assistant works
            </h2>
            <p className="mt-3 max-w-2xl text-slate-600">
              The assistant answers from the text of the paper you choose. It shows where each answer came
              from, so you stay in charge of what you believe.
            </p>
            <p role="note" className="mt-4 flex max-w-2xl items-start gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
              <Info size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
              AI responses can sometimes be inaccurate. Verify important details against the cited pages and original paper.
            </p>
            <ol className="mt-10 grid gap-6 md:grid-cols-3">
              {steps.map(({ icon: Icon, title, text }, index) => (
                <li key={title} className="rounded-2xl border border-slate-200 bg-white p-6">
                  <div className="flex items-center gap-3">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-600 text-sm font-semibold text-white">
                      {index + 1}
                    </span>
                    <Icon size={20} className="text-brand-600" aria-hidden="true" />
                  </div>
                  <h3 className="mt-4 font-semibold text-slate-900">{title}</h3>
                  <p className="mt-1 text-slate-600">{text}</p>
                </li>
              ))}
            </ol>
            <p className="mt-8 flex items-center gap-2 text-sm text-slate-600">
              <ShieldCheck size={16} className="text-brand-600" aria-hidden="true" />
              Papers are shared with members; your conversations stay private to you.
            </p>
          </div>
        </section>

        {/* Final call to action */}
        <section className="mx-auto max-w-6xl px-6 py-16 text-center">
          <h2 className="font-display text-3xl font-bold text-slate-900">Start with one paper today</h2>
          <p className="mx-auto mt-3 max-w-xl text-slate-600">
            Small, steady reading adds up. Upload a paper and ask your first question.
          </p>
          <Link to="/register" className={`${buttonPrimary} mt-8`}>Create your account</Link>
        </section>
      </main>

      <footer className="border-t border-slate-200">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-6 py-8 text-sm text-slate-500 sm:flex-row">
          <p className="flex items-center gap-2">
            <GraduationCap size={16} aria-hidden="true" /> Thesora
          </p>
          <p>&copy; {new Date().getFullYear()} Thesora. Study smarter, one paper at a time.</p>
        </div>
      </footer>
    </div>
  );
}
