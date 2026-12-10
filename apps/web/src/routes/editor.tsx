import { createFileRoute, Link } from '@tanstack/react-router'

export const Route = createFileRoute('/editor')({ component: Editor })

function Editor() {
  return (
    <main className="min-h-screen bg-[#0b0c10] p-5 text-white sm:p-8">
      <header className="mx-auto flex max-w-7xl items-center justify-between border-b border-white/10 pb-5">
        <Link to="/" className="flex items-center gap-3 font-semibold">
          <span className="grid size-9 place-items-center rounded-lg bg-violet-400 font-black text-black">N</span>
          Nova Cut
        </Link>
        <span className="rounded-full border border-amber-300/20 bg-amber-300/10 px-3 py-1.5 text-xs text-amber-200/80">Editor preview · Not functional yet</span>
      </header>
      <section className="mx-auto max-w-7xl py-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-violet-300">Workspace</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight">Untitled project</h1>
            <p className="mt-2 text-sm text-white/45">The editing interface is under development.</p>
          </div>
          <Link to="/" className="rounded-lg border border-white/15 px-4 py-2 text-sm text-white/70 hover:bg-white/5">← Back home</Link>
        </div>
        <div className="mt-8 grid gap-4 lg:grid-cols-[1fr_1.5fr]">
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
            <h2 className="text-sm font-semibold">Media library</h2>
            <div className="mt-4 grid min-h-52 place-items-center rounded-xl border border-dashed border-white/15 bg-black/20 px-6 text-center">
              <div>
                <span className="text-3xl text-violet-300">＋</span>
                <p className="mt-3 text-sm text-white/65">Media import is not implemented</p>
                <p className="mt-1 text-xs text-white/35">No files are uploaded from this preview.</p>
              </div>
            </div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
            <h2 className="text-sm font-semibold">Preview monitor</h2>
            <div className="mt-4 grid aspect-video place-items-center rounded-xl bg-gradient-to-br from-[#211b34] via-[#151722] to-[#102b35]">
              <div className="text-center">
                <div className="mx-auto grid size-12 place-items-center rounded-full border border-white/20 bg-white/10">▶</div>
                <p className="mt-3 text-xs text-white/40">Preview canvas</p>
              </div>
            </div>
          </div>
        </div>
        <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Timeline</h2>
            <span className="text-xs text-white/35">00:00 — 00:30</span>
          </div>
          <div className="mt-5 space-y-3">
            <div className="flex h-10 items-center rounded-lg border border-violet-300/20 bg-violet-400/10 px-3 text-xs text-violet-200/70">Video track · placeholder</div>
            <div className="flex h-10 items-center rounded-lg border border-cyan-300/20 bg-cyan-400/10 px-3 text-xs text-cyan-200/70">Audio track · placeholder</div>
          </div>
        </div>
        <p className="mt-6 text-sm leading-6 text-amber-200/70">
          This page is a UI preview only. Import, trimming, effects, project saving, playback, and export still need to be implemented and tested. This build should not be advertised as a ready-to-use video editor.
        </p>
      </section>
    </main>
  )
}
