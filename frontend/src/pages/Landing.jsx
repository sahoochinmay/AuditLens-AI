import { Link } from 'react-router-dom'
import {
  FileCheck,
  ScrollText,
  BarChart3,
  ArrowRight,
  ShieldCheck,
  Sparkles,
  ChevronRight,
} from 'lucide-react'

const features = [
  {
    icon: FileCheck,
    title: 'Upload SOPs',
    description:
      'Drop PDF, Word, or text documents. AI extracts compliance rules automatically so you don’t manually parse procedures.',
  },
  {
    icon: ScrollText,
    title: 'Ingest logs',
    description:
      'Import CSV or Excel operational logs. Every record is indexed for fast, semantic search when you run analysis.',
  },
  {
    icon: BarChart3,
    title: 'Analyze & report',
    description:
      'Match SOP rules to log evidence in one click. Get an inspection readiness score, gap highlights, and CAPA-style recommendations.',
  },
]

function Landing() {
  return (
    <div className="min-h-screen font-sans bg-slate-950 text-slate-100">
      {/* Subtle grid background */}
      <div
        className="fixed inset-0 -z-10 opacity-[0.03]"
        style={{
          backgroundImage: `linear-gradient(rgba(255,255,255,.08) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255,255,255,.08) 1px, transparent 1px)`,
          backgroundSize: '64px 64px',
        }}
      />

      {/* Nav */}
      <header className="border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-md sticky top-0 z-50">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/20 text-emerald-400">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <span className="text-lg font-semibold tracking-tight">AuditLens AI</span>
          </div>
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-800/50 px-4 py-2 text-sm font-medium text-slate-200 transition hover:border-emerald-500/50 hover:bg-slate-800 hover:text-white"
          >
            Open app
            <ChevronRight className="h-4 w-4" />
          </Link>
        </div>
      </header>

      {/* Hero */}
      <section className="relative px-6 pt-20 pb-24 sm:pt-28 sm:pb-32">
        <div className="mx-auto max-w-4xl text-center">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-1.5 text-sm text-emerald-400">
            <Sparkles className="h-4 w-4" />
            AI-powered compliance
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl md:text-6xl">
            Stay audit-ready.
            <br />
            <span className="bg-linear-to-r from-emerald-400 to-teal-400 bg-clip-text text-transparent">
              Automate the checks.
            </span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-slate-400 sm:text-xl">
            Compare Standard Operating Procedures with operational logs in minutes.
            Get a clear readiness score, evidence links, and CAPA-style recommendations—no spreadsheets.
          </p>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
            <Link
              to="/dashboard"
              className="group inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-6 py-3.5 text-base font-semibold text-slate-950 shadow-lg shadow-emerald-500/25 transition hover:bg-emerald-400 hover:shadow-emerald-500/30"
            >
              Get started
              <ArrowRight className="h-5 w-5 transition group-hover:translate-x-0.5" />
            </Link>
            <Link
              to="/dashboard"
              className="inline-flex items-center rounded-xl border border-slate-600 bg-slate-800/50 px-6 py-3.5 text-base font-medium text-slate-200 transition hover:border-slate-500 hover:bg-slate-800"
            >
              Go to dashboard
            </Link>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="border-t border-slate-800/80 bg-slate-900/30 px-6 py-20 sm:py-28">
        <div className="mx-auto max-w-6xl">
          <p className="text-center text-sm font-medium uppercase tracking-widest text-emerald-400/90">
            How it works
          </p>
          <h2 className="mt-3 text-center text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Three steps to inspection readiness
          </h2>
          <div className="mt-16 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {features.map(({ icon: Icon, title, description }, i) => (
              <div
                key={title}
                className="group relative rounded-2xl border border-slate-700/80 bg-slate-800/40 p-8 transition hover:border-emerald-500/30 hover:bg-slate-800/60"
              >
                <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400 transition group-hover:bg-emerald-500/25">
                  <Icon className="h-6 w-6" />
                </div>
                <h3 className="text-xl font-semibold text-white">{title}</h3>
                <p className="mt-3 text-slate-400">{description}</p>
                <span className="absolute left-8 top-8 text-5xl font-bold text-slate-700/50">
                  {String(i + 1).padStart(2, '0')}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA strip */}
      <section className="border-t border-slate-800/80 px-6 py-16 sm:py-20">
        <div className="mx-auto max-w-3xl text-center">
          <h2 className="text-2xl font-bold text-white sm:text-3xl">
            Ready to simplify compliance?
          </h2>
          <p className="mt-3 text-slate-400">
            Upload your first SOP and log file, then run analysis in one click.
          </p>
          <Link
            to="/dashboard"
            className="mt-8 inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-6 py-3.5 text-base font-semibold text-slate-950 transition hover:bg-emerald-400"
          >
            Open AuditLens AI
            <ArrowRight className="h-5 w-5" />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-800/80 px-6 py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 sm:flex-row">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-emerald-500/80" />
            <span className="text-sm font-medium text-slate-500">AuditLens AI</span>
          </div>
          <div className="flex gap-6">
            <Link
              to="/dashboard"
              className="text-sm text-slate-500 transition hover:text-slate-300"
            >
              Dashboard
            </Link>
            <Link
              to="/sops"
              className="text-sm text-slate-500 transition hover:text-slate-300"
            >
              SOPs
            </Link>
            <Link
              to="/logs"
              className="text-sm text-slate-500 transition hover:text-slate-300"
            >
              Logs
            </Link>
            <Link
              to="/analyze"
              className="text-sm text-slate-500 transition hover:text-slate-300"
            >
              Analyze
            </Link>
          </div>
        </div>
      </footer>
    </div>
  )
}

export default Landing
