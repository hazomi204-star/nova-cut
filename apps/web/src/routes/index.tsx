import { createFileRoute, Link } from '@tanstack/react-router'

export const Route = createFileRoute('/')({ component: Home })

function Home() {
  return (
    <main className="min-h-screen bg-[#0b0c10] px-6 py-8 text-white sm:px-10">
      <div className="mx-auto flex max-w-6xl items-center justify-between">
        <Link to="/" className="flex items-center gap-3 font-semibold tracking-tight">
          <span className="grid size-10 place-items-center rounded-xl bg-violet-500 text-lg font-black">N</span>
          <span className="text-xl">Nova Cut</span>
        </Link>
        <span className="rounded-full border border-white/10 px-3 py-1.5 text-xs text-white/60">Open source · In development</span>
      </div>
      <section className="mx-auto grid max-w-6xl items-center gap-12 py-20 md:grid-cols-[1.1fr_.9fr] md:py-28">
        <div>
          <p className="mb-5 text-sm font-semibold uppercase tracking-[0.25em] text-violet-300">Your creativity, your device</p>
          <h1 className="max-w-2xl text-5xl font-semibold leading-[1.08] tracking-tight sm:text-7xl">Make your next cut with <span className="text-violet-300">Nova.</span></h1>
          <p className="mt-6 max-w-xl text-lg leading-8 text-white/60">A free, open-source video editor project built around local media privacy. Import and preview videos in your browser without uploading your files.</p>
          <div className="mt-9 flex flex-wrap gap-4">
            <Link to="/editor" className="rounded-xl bg-violet-400 px-6 py-3.5 font-semibold text-black transition hover:bg-violet-300">Open Nova Cut editor <span aria-hidden="true">↗</span></Link>
            <a href="https://github.com/hazomi204-star/nova-cut" className="rounded-xl border border-white/15 px-6 py-3.5 font-medium text-white/80 transition hover:bg-white/5">View source on GitHub</a>
          </div>
          <p className="mt-5 text-xs leading-5 text-amber-200/70">Early build: local import, preview playback, and trim-range preview are available. Video export and advanced editing are still in development.</p>
        </div>
        <div className="relative rounded-3xl border border-white/10 bg-gradient-to-br from-violet-500/15 via-white/[0.04] to-cyan-400/10 p-5 shadow-2xl shadow-violet-950/30">
          <div className="rounded-2xl border border-white/10 bg-[#11131a] p-5">
            <div className="mb-6 flex items-center justify-between"><div><p className="text-sm font-medium text-white/90">Untitled project</p><p className="mt-1 text-xs text-white/35">Nova Cut workspace</p></div><span className="rounded-lg bg-white/5 px-3 py-1.5 text-xs text-white/50">Workspace</span></div>
            <div className="grid aspect-video place-items-center rounded-xl bg-gradient-to-br from-[#28203e] via-[#151827] to-[#102c38]"><div className="text-center"><div className="mx-auto grid size-14 place-items-center rounded-full border border-white/20 bg-white/10 text-xl">▶</div><p className="mt-3 text-xs tracking-wide text-white/40">Import · Preview · Trim</p></div></div>
            <div className="mt-5 space-y-2"><div className="h-2 rounded-full bg-violet-400/50" /><div className="h-2 w-3/4 rounded-full bg-cyan-300/30" /><div className="h-2 w-1/2 rounded-full bg-rose-300/30" /></div>
          </div>
          <p className="mt-4 text-center text-xs text-white/35">Workspace visual · simplified representation</p>
        </div>
      </section>
      <section className="mx-auto grid max-w-6xl gap-4 border-t border-white/10 py-10 sm:grid-cols-3">
        <Feature title="Local media" body="Selected videos are previewed from your device through the browser, not uploaded to Nova Cut." />
        <Feature title="Open source" body="Inspect the code, follow progress, and contribute as the project matures." />
        <Feature title="Growing editor" body="Core features are being built step by step, with clear notes on what works today." />
      </section>
      <footer className="mx-auto flex max-w-6xl flex-wrap justify-between gap-3 border-t border-white/10 pt-6 text-xs text-white/35"><span>Nova Cut · Community-built project</span><span>MIT License</span></footer>
    </main>
  )
}

function Feature({ title, body }: { title: string; body: string }) {
  return <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5"><h2 className="font-semibold text-white/90">{title}</h2><p className="mt-2 text-sm leading-6 text-white/50">{body}</p></div>
}
