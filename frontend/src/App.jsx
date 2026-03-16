function App() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center px-4">
      <div className="max-w-2xl w-full space-y-8">
        <header className="text-center space-y-3">
          <p className="text-sm font-medium text-sky-400/80 uppercase tracking-[0.2em]">
            React + Tailwind
          </p>
          <h1 className="text-4xl md:text-5xl font-semibold tracking-tight">
            Frontend starter ready to code.
          </h1>
          <p className="text-sm md:text-base text-slate-400 max-w-xl mx-auto">
            This is a minimal React + TailwindCSS setup using Vite. Start editing{' '}
            <code className="px-1.5 py-0.5 rounded bg-slate-900/80 text-sky-300 text-xs md:text-sm">
              src/App.jsx
            </code>{' '}
            to build your UI.
          </p>
        </header>

        <main className="grid md:grid-cols-3 gap-4">
          <div className="md:col-span-2 rounded-2xl border border-slate-800 bg-slate-900/40 p-5 md:p-6 shadow-lg shadow-slate-950/40">
            <h2 className="text-sm font-medium text-slate-300 mb-3">
              Quick commands
            </h2>
            <div className="space-y-2 text-xs md:text-sm font-mono">
              <div className="flex items-center justify-between gap-2 rounded-lg bg-slate-950/60 px-3 py-2 border border-slate-800/80">
                <span className="text-slate-300">npm run dev</span>
                <span className="text-slate-500"># start dev server</span>
              </div>
              <div className="flex items-center justify-between gap-2 rounded-lg bg-slate-950/40 px-3 py-2 border border-slate-800/60">
                <span className="text-slate-300">npm run build</span>
                <span className="text-slate-500"># production build</span>
              </div>
            </div>
          </div>

          <aside className="space-y-3">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-4">
              <p className="text-xs font-semibold text-sky-300 mb-1">
                Tech stack
              </p>
              <ul className="text-xs text-slate-300 space-y-1.5">
                <li>React 19 + Vite 8</li>
                <li>Tailwind CSS 4 (CDN-less)</li>
                <li>PostCSS + Autoprefixer</li>
              </ul>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
              <p className="text-xs font-semibold text-emerald-300 mb-1">
                Next steps
              </p>
              <p className="text-xs text-slate-300">
                Replace this card layout with your own components, forms, and
                pages. Tailwind utility classes are ready to use.
              </p>
            </div>
          </aside>
        </main>
      </div>
    </div>
  )
}

export default App
