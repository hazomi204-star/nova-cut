import { useEffect, useRef, useState } from 'react'
import { createFileRoute, Link } from '@tanstack/react-router'

export const Route = createFileRoute('/editor')({ component: Editor })

const timeLabel = (n: number) => {
  if (!Number.isFinite(n)) return '00:00'
  const s = Math.max(0, Math.floor(n))
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}

function Editor() {
  const videoRef = useRef<HTMLVideoElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [src, setSrc] = useState('')
  const [duration, setDuration] = useState(0)
  const [position, setPosition] = useState(0)
  const [start, setStart] = useState(0)
  const [end, setEnd] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [exportMessage, setExportMessage] = useState('')

  useEffect(() => {
    if (!file) return
    const url = URL.createObjectURL(file)
    setSrc(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  function importFile(f?: File) {
    if (!f) return
    if (!f.type.startsWith('video/')) {
      alert('Please choose a video file.')
      return
    }
    setFile(f)
    setDuration(0)
    setPosition(0)
    setStart(0)
    setEnd(0)
    setPlaying(false)
    setExportMessage('')
  }

  function metadataReady() {
    const v = videoRef.current
    if (!v) return
    setDuration(v.duration)
    setEnd(v.duration)
  }

  function playPause() {
    const v = videoRef.current
    if (!v) return
    if (v.paused) {
      if (v.currentTime < start || v.currentTime >= end) v.currentTime = start
      void v.play()
    } else v.pause()
  }

  function onTimeUpdate() {
    const v = videoRef.current
    if (!v) return
    setPosition(v.currentTime)
    if (v.currentTime >= end && !v.paused) {
      v.pause()
      v.currentTime = end
      setPlaying(false)
    }
  }

  async function exportTrimmedVideo() {
    if (!file || !duration || end <= start) return
    setExporting(true)
    setExportMessage('Preparing export…')
    try {
      const video = document.createElement('video')
      video.preload = 'auto'
      video.muted = false
      video.volume = 0
      video.src = src
      await new Promise<void>((resolve, reject) => {
        video.onloadedmetadata = () => resolve()
        video.onerror = () => reject(new Error('This browser could not decode the selected video.'))
      })
      video.currentTime = start
      await new Promise<void>((resolve, reject) => {
        video.onseeked = () => resolve()
        video.onerror = () => reject(new Error('Could not seek to the trim start.'))
      })
      if (!('captureStream' in video) || typeof MediaRecorder === 'undefined') throw new Error('This browser does not support local video recording export. Try a recent Chrome or Edge browser.')
      const stream = video.captureStream()
      const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : MediaRecorder.isTypeSupported('video/webm;codecs=vp8') ? 'video/webm;codecs=vp8' : 'video/webm'
      const recorder = new MediaRecorder(stream, { mimeType: mime })
      const chunks: BlobPart[] = []
      recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data) }
      const recording = new Promise<Blob>((resolve, reject) => {
        recorder.onstop = () => resolve(new Blob(chunks, { type: 'video/webm' }))
        recorder.onerror = () => reject(new Error('Recording failed in this browser.'))
      })
      recorder.start(250)
      await video.play()
      await new Promise<void>(resolve => {
        const tick = () => {
          if (video.currentTime >= end || video.ended) {
            video.pause()
            if (recorder.state !== 'inactive') recorder.stop()
            resolve()
          } else requestAnimationFrame(tick)
        }
        requestAnimationFrame(tick)
      })
      const blob = await recording
      stream.getTracks().forEach(track => track.stop())
      if (!blob.size) throw new Error('Export produced an empty file.')
      const url = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = `${file.name.replace(/\.[^.]+$/, '')}-trimmed.webm`
      anchor.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 1500)
      setExportMessage('Export complete. Downloaded a WebM recording of the selected playback range. It is re-encoded in real time; audio capture and frame accuracy depend on browser support.')
    } catch (error) {
      setExportMessage(error instanceof Error ? error.message : 'Export failed. Try another supported video format or browser.')
    } finally {
      setExporting(false)
    }
  }

  return (
    <main className="min-h-screen bg-[#0b0c10] p-5 text-white sm:p-8">
      <header className="mx-auto flex max-w-7xl items-center justify-between border-b border-white/10 pb-5">
        <Link to="/" className="flex items-center gap-3 font-semibold"><span className="grid size-9 place-items-center rounded-lg bg-violet-400 font-black text-black">N</span>Nova Cut</Link>
        <span className="rounded-full border border-emerald-300/20 bg-emerald-300/10 px-3 py-1.5 text-xs text-emerald-200/80">Local preview · No upload</span>
      </header>
      <section className="mx-auto max-w-7xl py-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div><p className="text-xs uppercase tracking-[0.2em] text-violet-300">Workspace</p><h1 className="mt-2 text-3xl font-semibold tracking-tight">Untitled project</h1><p className="mt-2 text-sm text-white/45">Import a video, preview it, set a trim range, and export a browser-recorded clip.</p></div>
          <div className="flex gap-3">
            <button onClick={() => inputRef.current?.click()} className="rounded-lg bg-violet-400 px-4 py-2 text-sm font-semibold text-black hover:bg-violet-300">＋ Import video</button>
            {file && <button onClick={() => { setFile(null); setSrc(''); setPlaying(false); setExportMessage('') }} className="rounded-lg border border-white/15 px-4 py-2 text-sm text-white/70">Remove clip</button>}
            <Link to="/" className="rounded-lg border border-white/15 px-4 py-2 text-sm text-white/70">← Home</Link>
          </div>
          <input ref={inputRef} type="file" accept="video/*" className="hidden" onChange={e => importFile(e.target.files?.[0])} />
        </div>
        <div className="mt-8 grid gap-4 lg:grid-cols-[300px_1fr]">
          <aside className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
            <h2 className="text-sm font-semibold">Media library</h2>
            {file ? <div className="mt-4 rounded-xl border border-violet-300/20 bg-violet-400/10 p-3"><p className="break-words text-sm text-violet-100">{file.name}</p><p className="mt-2 text-xs text-white/40">{(file.size / 1024 / 1024).toFixed(1)} MB · Video</p><p className="mt-1 text-xs text-emerald-200/70">Loaded locally on this device</p></div> : <button onClick={() => inputRef.current?.click()} className="mt-4 grid min-h-48 w-full place-items-center rounded-xl border border-dashed border-white/15 bg-black/20 px-6 text-center hover:border-violet-300/40"><span><span className="text-3xl text-violet-300">＋</span><span className="mt-3 block text-sm text-white/65">Choose a video file</span><span className="mt-1 block text-xs text-white/35">MP4, WebM, MOV (support varies)</span></span></button>}
            <p className="mt-4 text-xs leading-5 text-white/35">Preview uses a temporary browser URL. The selected video is not uploaded.</p>
          </aside>
          <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
            <h2 className="text-sm font-semibold">Preview monitor</h2>
            <div className="mt-4 overflow-hidden rounded-xl bg-black">
              {src ? <video ref={videoRef} src={src} onLoadedMetadata={metadataReady} onTimeUpdate={onTimeUpdate} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)} className="max-h-[65vh] w-full bg-black" /> : <div className="grid aspect-video place-items-center bg-gradient-to-br from-[#211b34] via-[#151722] to-[#102b35] text-center"><div><div className="mx-auto grid size-12 place-items-center rounded-full border border-white/20 bg-white/10">▶</div><p className="mt-3 text-xs text-white/40">Import a clip to preview it</p></div></div>}
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3"><span className="font-mono text-xs text-white/55">{timeLabel(position)} / {timeLabel(duration)}</span><div className="flex gap-2"><button disabled={!src} onClick={() => { if (videoRef.current) videoRef.current.currentTime = start }} className="rounded-lg border border-white/15 px-3 py-2 text-xs disabled:opacity-30">↤ Go to start</button><button disabled={!src} onClick={playPause} className="rounded-lg bg-violet-400 px-5 py-2 text-xs font-semibold text-black disabled:opacity-30">{playing ? 'Ⅱ Pause' : '▶ Play'}</button></div></div>
            {src && duration > 0 && <input aria-label="Seek video position" type="range" min={0} max={duration} step={0.05} value={Math.min(position, duration)} onChange={e => { const next = Number(e.target.value); setPosition(next); if (videoRef.current) videoRef.current.currentTime = next }} className="mt-3 w-full accent-violet-400" />}
          </section>
        </div>
        <section className="mt-4 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
          <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-sm font-semibold">Clip trim range</h2><span className="font-mono text-xs text-violet-200">{timeLabel(start)} – {timeLabel(end)}</span></div>
          {src && duration > 0 ? <div className="mt-6 grid gap-5 sm:grid-cols-2"><label className="text-xs text-white/60">Start · {timeLabel(start)}<input type="range" min={0} max={Math.max(0, end - 0.1)} step={0.1} value={start} onChange={e => { const n = Number(e.target.value); setStart(n); if (videoRef.current && videoRef.current.currentTime < n) videoRef.current.currentTime = n }} className="mt-3 w-full accent-violet-400" /></label><label className="text-xs text-white/60">End · {timeLabel(end)}<input type="range" min={Math.min(duration, start + 0.1)} max={duration} step={0.1} value={end} onChange={e => setEnd(Math.max(start + 0.1, Number(e.target.value)))} className="mt-3 w-full accent-violet-400" /></label></div> : <p className="mt-4 text-xs text-white/35">Import a video to enable trim controls.</p>}
          {src && duration > 0 && <div className="mt-5 flex flex-wrap gap-2"><button onClick={() => { setStart(Math.min(position, end - 0.1)); if (videoRef.current) videoRef.current.currentTime = Math.min(position, end - 0.1) }} className="rounded-lg border border-white/15 px-3 py-2 text-xs text-white/70">Set start at playhead</button><button onClick={() => setEnd(Math.max(start + 0.1, position))} className="rounded-lg border border-white/15 px-3 py-2 text-xs text-white/70">Set end at playhead</button></div>}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3"><p className="text-xs text-white/45">Export records the selected range in real time using browser MediaRecorder and saves a WebM file. It is experimental, may re-encode, and may not preserve audio reliably on every browser.</p><button disabled={!file || !duration || end <= start || exporting} onClick={exportTrimmedVideo} className="rounded-lg bg-emerald-300 px-4 py-2.5 text-sm font-semibold text-black disabled:cursor-not-allowed disabled:opacity-30">{exporting ? 'Exporting…' : '↓ Export trimmed WebM'}</button></div>
          {exportMessage && <p role="status" className="mt-4 rounded-lg border border-white/10 bg-black/20 p-3 text-xs leading-5 text-white/70">{exportMessage}</p>}
        </section>
      </section>
    </main>
  )
}
