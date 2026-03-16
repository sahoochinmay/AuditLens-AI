import { Link } from 'react-router-dom'
import {
  FileCheck,
  ScrollText,
  BarChart3,
  ArrowRight,
  ShieldCheck,
  Sparkles,
  ChevronRight,
  Clock,
  CheckCircle2,
  Search,
  TrendingUp,
  FlaskConical,
  Factory,
  Pill,
} from 'lucide-react'
import { useInView } from '../hooks/useInView'

const features = [
  {
    icon: FileCheck,
    title: 'Upload SOPs',
    description:
      "Drop PDF, Word, or text documents. AI extracts compliance rules automatically so you don't manually parse procedures.",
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

const benefits = [
  {
    icon: Clock,
    title: 'Save time',
    description: 'Go from stacks of SOPs and logs to a clear readiness score in minutes, not days.',
  },
  {
    icon: CheckCircle2,
    title: 'Close gaps before audits',
    description: 'Spot missing evidence and weak spots early so you can fix them before inspectors arrive.',
  },
  {
    icon: Search,
    title: 'Semantic search',
    description: 'AI finds relevant log entries by meaning, not just keywords—fewer false negatives.',
  },
  {
    icon: TrendingUp,
    title: 'Audit-ready reports',
    description: 'Download a professional PDF with scores, evidence, and CAPA recommendations in one click.',
  },
]

const industries = [
  { icon: Pill, name: 'Pharma & GxP', tagline: 'SOP vs batch and deviation logs' },
  { icon: FlaskConical, name: 'Labs & R&D', tagline: 'Procedures vs equipment and run logs' },
  { icon: Factory, name: 'Manufacturing', tagline: 'Work instructions vs production logs' },
]

const stats = [
  { value: 'Minutes', label: 'From upload to readiness score' },
  { value: 'One click', label: 'Compliance analysis & report' },
  { value: 'AI-extracted', label: 'Rules from your SOPs' },
]

const flowSteps = [
  { icon: FileCheck, label: 'SOPs' },
  { icon: ScrollText, label: 'Logs' },
  { icon: BarChart3, label: 'Report' },
]

function Landing() {
  const [featuresRef, featuresInView] = useInView()
  const [benefitsRef, benefitsInView] = useInView()
  const [flowRef, flowInView] = useInView()
  const [ctaRef, ctaInView] = useInView()

  return (
    <div className="min-h-screen font-sans bg-slate-950 text-slate-100 overflow-x-hidden">
      {/* Grid background */}
      <div
        className="fixed inset-0 -z-10 opacity-[0.03]"
        style={{
          backgroundImage: `linear-gradient(rgba(255,255,255,.08) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255,255,255,.08) 1px, transparent 1px)`,
          backgroundSize: '64px 64px',
        }}
      />

      {/* Hero gradient orbs */}
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div
          className="absolute -left-40 -top-40 h-80 w-80 rounded-full bg-emerald-500/20 blur-[100px] animate-float"
          aria-hidden
        />
        <div
          className="absolute right-0 top-1/3 h-96 w-96 rounded-full bg-teal-500/15 blur-[120px] animate-float-slow"
          aria-hidden
        />
        <div
          className="absolute bottom-1/4 left-1/3 h-64 w-64 rounded-full bg-emerald-400/10 blur-[80px] animate-pulse-soft"
          aria-hidden
        />
      </div>

      {/* Nav - fixed so it stays visible; parent overflow-x-hidden can break sticky */}
      <header className="fixed left-0 right-0 top-0 z-50 border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-md animate-fade-in">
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

      {/* Spacer so hero content is not hidden under fixed header (header ~64px) */}
      <div className="h-16 shrink-0" aria-hidden />

      {/* Hero */}
      <section className="relative px-6 pt-20 pb-24 sm:pt-28 sm:pb-36">
        <div className="mx-auto max-w-4xl text-center">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-1.5 text-sm text-emerald-400 animate-fade-in-up delay-0">
            <Sparkles className="h-4 w-4" />
            AI-powered compliance
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl md:text-6xl animate-fade-in-up delay-100">
            Stay audit-ready.
            <br />
            <span className="bg-linear-to-r from-emerald-400 to-teal-400 bg-clip-text text-transparent">
              Automate the checks.
            </span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-slate-400 sm:text-xl animate-fade-in-up delay-200">
            Compare Standard Operating Procedures with operational logs in minutes.
            Get a clear readiness score, evidence links, and CAPA-style recommendations—no spreadsheets.
          </p>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-4 animate-fade-in-up delay-300">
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

        {/* Hero graphic: simple "product" mock */}
        <div className="mx-auto mt-16 max-w-3xl animate-fade-in-up delay-500">
          <div className="relative rounded-2xl border border-slate-700/80 bg-slate-800/60 p-6 shadow-2xl shadow-black/30 backdrop-blur-sm sm:p-8">
            <div className="flex flex-wrap items-center justify-center gap-6 sm:gap-10">
              {flowSteps.map(({ icon: Icon, label }, i) => (
                <div key={label} className="flex items-center gap-3">
                  <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-400">
                    <Icon className="h-7 w-7" />
                  </div>
                  <span className="text-sm font-medium text-slate-300">{label}</span>
                  {i < flowSteps.length - 1 && (
                    <ArrowRight className="h-5 w-5 text-slate-600 hidden sm:block" />
                  )}
                </div>
              ))}
            </div>
            <p className="mt-4 text-center text-xs text-slate-500">
              Upload SOPs and logs → run analysis → get your report
            </p>
          </div>
        </div>
      </section>

      {/* Stats strip */}
      <section className="border-y border-slate-800/80 bg-slate-900/50 px-6 py-12">
        <div className="mx-auto max-w-5xl">
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-3">
            {stats.map(({ value, label }, i) => (
              <div key={label} className="text-center">
                <div className="text-2xl font-bold text-emerald-400 sm:text-3xl">{value}</div>
                <div className="mt-1 text-sm text-slate-500">{label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Why AuditLens */}
      <section className="px-6 py-20 sm:py-28" ref={benefitsRef}>
        <div className={`mx-auto max-w-6xl ${benefitsInView ? 'reveal-in is-visible' : 'reveal-in'}`}>
          <p className="text-center text-sm font-medium uppercase tracking-widest text-emerald-400/90">
            Why AuditLens
          </p>
          <h2 className="mt-3 text-center text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Built for compliance teams
          </h2>
          <div className="mt-16 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {benefits.map(({ icon: Icon, title, description }, i) => (
              <div
                key={title}
                className={`reveal-in ${benefitsInView ? 'is-visible' : ''} ${['reveal-delay-1', 'reveal-delay-2', 'reveal-delay-3', 'reveal-delay-4'][i]} rounded-2xl border border-slate-700/80 bg-slate-800/40 p-6 transition hover:border-emerald-500/20 hover:bg-slate-800/60`}
              >
                <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-semibold text-white">{title}</h3>
                <p className="mt-2 text-sm text-slate-400">{description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Built for / Industries */}
      <section className="border-t border-slate-800/80 bg-slate-900/30 px-6 py-20 sm:py-28">
        <div className="mx-auto max-w-6xl">
          <p className="text-center text-sm font-medium uppercase tracking-widest text-emerald-400/90">
            Built for
          </p>
          <h2 className="mt-3 text-center text-3xl font-bold tracking-tight text-white sm:text-4xl">
            From pharma to the plant floor
          </h2>
          <div className="mt-16 grid gap-8 sm:grid-cols-3">
            {industries.map(({ icon: Icon, name, tagline }) => (
              <div
                key={name}
                className="rounded-2xl border border-slate-700/80 bg-slate-800/40 p-8 text-center transition hover:border-emerald-500/20 hover:bg-slate-800/60"
              >
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400">
                  <Icon className="h-7 w-7" />
                </div>
                <h3 className="text-xl font-semibold text-white">{name}</h3>
                <p className="mt-2 text-sm text-slate-500">{tagline}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works / Features */}
      <section className="border-t border-slate-800/80 bg-slate-900/20 px-6 py-20 sm:py-28" ref={featuresRef}>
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
                className={`reveal-in ${featuresInView ? 'is-visible' : ''} ${['reveal-delay-1', 'reveal-delay-2', 'reveal-delay-3'][i]} group relative rounded-2xl border border-slate-700/80 bg-slate-800/40 p-8 transition hover:border-emerald-500/30 hover:bg-slate-800/60`}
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

      {/* Flow diagram */}
      <section className="border-t border-slate-800/80 px-6 py-16 sm:py-24" ref={flowRef}>
        <div className={`mx-auto max-w-4xl ${flowInView ? 'reveal-in is-visible' : 'reveal-in'}`}>
          <h2 className="text-center text-2xl font-bold text-white sm:text-3xl">
            See the flow
          </h2>
          <p className="mt-2 text-center text-slate-500">
            SOPs and logs in → analysis and report out
          </p>
          <div className="mt-12 flex flex-col items-center justify-center gap-6 sm:flex-row sm:gap-4">
            {flowSteps.map(({ icon: Icon, label }, i) => (
              <div key={label} className="flex flex-col items-center sm:flex-row sm:gap-2">
                <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border-2 border-emerald-500/40 bg-slate-800/80 text-emerald-400 shadow-lg">
                  <Icon className="h-10 w-10" />
                </div>
                <span className="mt-2 text-sm font-medium text-slate-400 sm:mt-0">{label}</span>
                {i < flowSteps.length - 1 && (
                  <ArrowRight className="hidden h-8 w-8 text-slate-600 sm:block sm:mx-2" />
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA strip */}
      <section className="border-t border-slate-800/80 bg-slate-900/50 px-6 py-20 sm:py-24" ref={ctaRef}>
        <div className={`mx-auto max-w-3xl text-center ${ctaInView ? 'reveal-in is-visible' : 'reveal-in'}`}>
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
            <Link to="/dashboard" className="text-sm text-slate-500 transition hover:text-slate-300">
              Dashboard
            </Link>
            <Link to="/sops" className="text-sm text-slate-500 transition hover:text-slate-300">
              SOPs
            </Link>
            <Link to="/logs" className="text-sm text-slate-500 transition hover:text-slate-300">
              Logs
            </Link>
            <Link to="/analyze" className="text-sm text-slate-500 transition hover:text-slate-300">
              Analyze
            </Link>
          </div>
        </div>
      </footer>
    </div>
  )
}

export default Landing
