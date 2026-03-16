/**
 * Sticky page header with icon. Stays fixed at top of content area when scrolling.
 * -mx-8 extends to main edges (main has px-8). No top padding on main so header sits flush.
 */
function PageHeader({ icon: Icon, title, subtitle }) {
  return (
    <header className="sticky top-0 z-10 -mx-8 mb-6 flex items-start gap-3 border-b border-slate-200 bg-slate-100 px-8 pb-4 pt-5">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600">
        <Icon className="h-4 w-4" />
      </div>
      <div className="min-w-0">
        <h1 className="text-base font-bold tracking-tight text-slate-900 sm:text-lg">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-0.5 text-xs text-slate-600">
            {subtitle}
          </p>
        )}
      </div>
    </header>
  )
}

export default PageHeader
