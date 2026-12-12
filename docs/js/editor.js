import { t, applyLang, toggleLang } from './i18n.js';
import * as store from './store.js';
import { addWebmDuration } from './webm.js';

const $ = (id) => document.getElementById(id);
const canvas = $('canvas'), ctx = canvas.getContext('2d');
const uid = () => Math.random().toString(36).slice(2, 10);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const MIN = 0.1;
const blank = () => ({ ratio: '16:9', quality: 720, clips: [], texts: [], audio: [] });

let project = blank();
const media = new Map();     // id -> {id,name,kind,blob,duration,url,thumb,image}
const players = new Map();   // timeline item id -> media element
let selected = null, time = 0, playing = false, clockStart = 0, pps = 60;
let audioCtx = null, mixOut = null, exporting = null;
const history = [], future = [];

/* ---------- model ---------- */
const clipLen = (c) => (c.out - c.in) / c.speed;
function layout() {
  let at = 0;
  return project.clips.map((c) => { const r = { clip: c, start: at, end: at + clipLen(c) }; at = r.end; return r; });
}
const total = () => Math.max(layout().at(-1)?.end ?? 0, ...project.texts.map((x) => x.start + x.dur), ...project.audio.map((a) => a.start + a.out - a.in), 0);
function find(id) {
  for (const kind of ['clips', 'texts', 'audio']) {
    const item = project[kind].find((x) => x.id === id);
    if (item) return { kind, item };
  }
  return null;
}

/* ---------- history & saving ---------- */
let saveTimer, lastSnap = JSON.stringify(project);
function commit() {
  const snap = JSON.stringify(project);
  if (snap !== lastSnap) { history.push(lastSnap); if (history.length > 100) history.shift(); future.length = 0; lastSnap = snap; }
  save(); render();
}
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => store.saveProject(project).catch(() => toast(t('noSave'))), 300);
}
function travel(from, to) {
  if (!from.length || exporting) return;
  pause();
  to.push(lastSnap); lastSnap = from.pop(); project = JSON.parse(lastSnap);
  if (!find(selected)) selected = null;
  save(); render(); seek(time);
}

/* ---------- import ---------- */
function once(el, ok) {
  return new Promise((resolve, reject) => {
    el.addEventListener(ok, resolve, { once: true });
    el.addEventListener('error', () => reject(new Error('decode')), { once: true });
  });
}
function thumbnail(source, w, h) {
  const c = document.createElement('canvas'); c.width = 160; c.height = 90;
  const s = Math.max(160 / w, 90 / h);
  c.getContext('2d').drawImage(source, (160 - w * s) / 2, (90 - h * s) / 2, w * s, h * s);
  return c.toDataURL('image/jpeg', 0.7);
}
async function prepare(m) {
  m.url = URL.createObjectURL(m.blob);
  if (m.kind === 'image') {
    m.image = new Image(); m.image.src = m.url; await m.image.decode();
    m.thumb = thumbnail(m.image, m.image.naturalWidth, m.image.naturalHeight);
    return;
  }
  const el = document.createElement(m.kind); el.preload = 'auto'; el.muted = true; el.src = m.url;
  await once(el, 'loadedmetadata');
  if (el.duration === Infinity) { el.currentTime = 1e7; await once(el, 'durationchange'); el.currentTime = 0; }
  if (!Number.isFinite(el.duration) || el.duration <= 0) throw new Error('duration');
  m.duration = el.duration;
  if (m.kind === 'video') {
    if (!el.videoWidth) throw new Error('no video track');
    const seeked = once(el, 'seeked'); el.currentTime = Math.min(0.2, el.duration / 2); await seeked;
    m.thumb = thumbnail(el, el.videoWidth, el.videoHeight);
  }
  el.removeAttribute('src'); el.load();
}
async function importFiles(files) {
  for (const file of files) {
    const kind = file.type.split('/')[0];
    if (!['video', 'audio', 'image'].includes(kind)) { toast(t('badFile') + file.name); continue; }
    const m = { id: uid(), name: file.name, kind, blob: file };
    try { await prepare(m); } catch { toast(t('badFile') + file.name); continue; }
    media.set(m.id, m);
    store.saveMedia({ id: m.id, name: m.name, kind, blob: file }).catch(() => toast(t('noSave')));
    addToTimeline(m);
  }
}
function addToTimeline(m) {
  if (exporting) return;
  const id = uid();
  if (m.kind === 'audio') project.audio.push({ id, mediaId: m.id, start: 0, in: 0, out: m.duration, volume: 1 });
  else project.clips.push({ id, mediaId: m.id, in: 0, out: m.kind === 'image' ? 4 : m.duration, speed: 1, volume: 1, brightness: 100, contrast: 100, saturation: 100, fade: 0, fit: 'contain' });
  selected = id; commit();
}

/* ---------- playback ---------- */
function player(item) {
  const m = media.get(item.mediaId);
  if (!m || m.kind === 'image') return null;
  let el = players.get(item.id);
  if (!el) {
    el = document.createElement(m.kind); el.preload = 'auto'; el.playsInline = true; el.src = m.url;
    players.set(item.id, el);
    connect(el);
  }
  return el;
}
function connect(el) {
  if (!audioCtx || el.gain) return;
  el.gain = audioCtx.createGain();
  audioCtx.createMediaElementSource(el).connect(el.gain);
  el.gain.connect(audioCtx.destination);
  el.gain.connect(mixOut);
}
function ensureAudio() {
  if (!audioCtx) { audioCtx = new AudioContext(); mixOut = audioCtx.createMediaStreamDestination(); players.forEach(connect); }
  return audioCtx.resume();
}
function drive(item, active, local, rate, volume) {
  const el = player(item);
  if (!el) return;
  const target = clamp(active ? local : item.in, 0, Math.max(0, (el.duration || item.out) - 0.01));
  if (el.gain) el.gain.gain.value = active ? volume : 0; else el.volume = clamp(volume, 0, 1);
  el.muted = !el.gain;
  if (el.playbackRate !== rate) el.playbackRate = rate;
  if (active && playing) {
    if (Math.abs(el.currentTime - target) > 0.25 && !el.seeking) el.currentTime = target;
    if (el.paused) el.play().catch(() => {});
  } else {
    if (!el.paused) el.pause();
    if (Math.abs(el.currentTime - target) > 0.03 && !el.seeking) el.currentTime = target;
  }
}
const fadeLevel = (r) => {
  const f = Math.min(r.clip.fade, (r.end - r.start) / 2);
  return f > 0 ? clamp(Math.min(time - r.start, r.end - time) / f, 0, 1) : 1;
};
function sync() {
  const rows = layout();
  for (const r of rows) {
    const active = time >= r.start && time < r.end;
    drive(r.clip, active, r.clip.in + (time - r.start) * r.clip.speed, r.clip.speed, r.clip.volume * (active ? fadeLevel(r) : 0));
  }
  for (const a of project.audio) {
    const active = time >= a.start && time < a.start + a.out - a.in;
    drive(a, active, a.in + time - a.start, 1, a.volume);
  }
  for (const [id, el] of players) if (!find(id)) { el.pause(); el.gain?.disconnect(); el.removeAttribute('src'); el.load(); players.delete(id); }
}
function textBox(x) {
  const px = x.size / 100 * canvas.height;
  ctx.font = `700 ${px}px system-ui, "Segoe UI", Tahoma, sans-serif`;
  const lines = x.text.split('\n');
  const w = Math.max(...lines.map((l) => ctx.measureText(l).width), px);
  return { px, lines, w, h: lines.length * px * 1.3, cx: x.x * canvas.width, cy: x.y * canvas.height };
}
function draw() {
  ctx.filter = 'none'; ctx.globalAlpha = 1; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  const r = layout().find((r) => time >= r.start && time < r.end) ?? (time > 0 && time >= total() ? layout().findLast((r) => r.end >= total() - 0.001) : null);
  if (r) {
    const c = r.clip, m = media.get(c.mediaId);
    const src = m?.kind === 'image' ? m.image : players.get(c.id);
    const w = src?.videoWidth || src?.naturalWidth, h = src?.videoHeight || src?.naturalHeight;
    if (w && h) {
      const s = (c.fit === 'cover' ? Math.max : Math.min)(canvas.width / w, canvas.height / h);
      ctx.filter = `brightness(${c.brightness}%) contrast(${c.contrast}%) saturate(${c.saturation}%)`;
      ctx.globalAlpha = time >= total() ? 1 : fadeLevel(r);
      ctx.drawImage(src, (canvas.width - w * s) / 2, (canvas.height - h * s) / 2, w * s, h * s);
      ctx.filter = 'none'; ctx.globalAlpha = 1;
    }
  }
  for (const x of project.texts) {
    if (time < x.start || time >= x.start + x.dur) continue;
    const b = textBox(x);
    if (x.bg) { ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(b.cx - b.w / 2 - b.px * 0.3, b.cy - b.h / 2, b.w + b.px * 0.6, b.h); }
    ctx.fillStyle = x.color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    b.lines.forEach((l, i) => ctx.fillText(l, b.cx, b.cy - b.h / 2 + b.px * 1.3 * (i + 0.5)));
  }
}
const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${(s % 60).toFixed(1).padStart(4, '0')}`;
function frame() {
  if (playing) {
    time = (performance.now() - clockStart) / 1000;
    if (time >= total()) { time = total(); pause(); exporting?.finish(); }
  }
  sync(); draw();
  $('clock').textContent = `${fmt(time)} / ${fmt(total())}`;
  $('playhead').style.left = `${time * pps}px`;
  if (exporting) $('progress').value = total() ? time / total() : 0;
  requestAnimationFrame(frame);
}
async function play() {
  if (!total()) return;
  await ensureAudio();
  if (time >= total() - 0.01) time = 0;
  clockStart = performance.now() - time * 1000; playing = true; $('play').textContent = '❚❚';
}
function pause() { playing = false; $('play').textContent = '▶'; }
function seek(s) { time = clamp(s, 0, total()); clockStart = performance.now() - time * 1000; }

/* ---------- editing ---------- */
function split() {
  if (exporting) return;
  pause();
  const sel = find(selected);
  if (sel?.kind === 'audio') {
    const a = sel.item, at = time - a.start;
    if (at <= MIN || at >= a.out - a.in - MIN) return;
    project.audio.push({ ...a, id: uid(), start: time, in: a.in + at });
    a.out = a.in + at;
  } else {
    const r = layout().find((r) => time > r.start + MIN && time < r.end - MIN);
    if (!r) return;
    const cut = r.clip.in + (time - r.start) * r.clip.speed;
    const right = { ...r.clip, id: uid(), in: cut };
    r.clip.out = cut;
    project.clips.splice(project.clips.indexOf(r.clip) + 1, 0, right);
    selected = right.id;
  }
  commit();
}
function remove() {
  const sel = find(selected);
  if (!sel || exporting) return;
  project[sel.kind] = project[sel.kind].filter((x) => x.id !== selected);
  selected = null; commit(); seek(time);
}
function addText() {
  if (exporting) return;
  const x = { id: uid(), text: t('defaultText'), start: time, dur: 3, size: 8, color: '#ffffff', x: 0.5, y: 0.8, bg: true };
  project.texts.push(x); selected = x.id; commit();
}

/* ---------- timeline UI ---------- */
function bar(item, kind, start, len, label) {
  const el = document.createElement('div');
  el.className = `bar ${kind}${item.id === selected ? ' selected' : ''}`;
  el.dataset.id = item.id;
  el.style.left = `${start * pps}px`; el.style.width = `${Math.max(len * pps, 6)}px`;
  const span = document.createElement('span'); span.textContent = label; el.append(span);
  for (const side of ['l', 'r']) { const h = document.createElement('i'); h.className = side; el.append(h); }
  el.addEventListener('pointerdown', (e) => dragBar(e, el, item, kind));
  return el;
}
function dragBar(e, el, item, kind) {
  if (exporting) return;
  e.preventDefault(); pause();
  selected = item.id;
  const side = e.target.tagName === 'I' ? e.target.className : 'move';
  const from = { ...item }, x0 = e.clientX, left0 = parseFloat(el.style.left);
  const m = media.get(item.mediaId);
  const max = !m || m.kind === 'image' ? 600 : m.duration;
  let moved = 0;
  const move = (ev) => {
    moved = ev.clientX - x0;
    if (Math.abs(moved) < 3) return;
    const d = moved / pps;
    if (kind === 'texts') {
      if (side === 'move') item.start = Math.max(0, from.start + d);
      else if (side === 'r') item.dur = Math.max(MIN, from.dur + d);
      else { item.start = clamp(from.start + d, 0, from.start + from.dur - MIN); item.dur = from.start + from.dur - item.start; }
    } else {
      const speed = item.speed ?? 1;
      if (side === 'r') item.out = clamp(from.out + d * speed, from.in + MIN * speed, max);
      else if (side === 'l') {
        const lo = kind === 'audio' ? Math.max(0, from.in - from.start) : 0;
        item.in = clamp(from.in + d * speed, lo, from.out - MIN * speed);
        if (kind === 'audio') item.start = from.start + item.in - from.in;
      } else if (kind === 'audio') item.start = Math.max(0, from.start + d);
    }
    const len = kind === 'texts' ? item.dur : (item.out - item.in) / (item.speed ?? 1);
    el.style.width = `${len * pps}px`;
    el.style.left = `${kind !== 'clips' ? item.start * pps : side === 'move' ? left0 + moved : left0}px`;
  };
  const up = () => {
    removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
    if (kind === 'clips' && side === 'move' && Math.abs(moved) >= 3) {
      const mid = left0 + moved + parseFloat(el.style.width) / 2;
      const others = layout().filter((r) => r.clip !== item);
      let index = 0, at = 0;
      for (const r of others) { const w = (r.end - r.start) * pps; if (mid > at + w / 2) index++; at += w; }
      project.clips = others.map((r) => r.clip); project.clips.splice(index, 0, item);
    }
    commit();
  };
  addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
}
function renderTimeline() {
  const name = (x) => media.get(x.mediaId)?.name ?? '';
  $('tTexts').replaceChildren(...project.texts.map((x) => bar(x, 'texts', x.start, x.dur, x.text)));
  $('tClips').replaceChildren(...layout().map((r) => bar(r.clip, 'clips', r.start, r.end - r.start, name(r.clip))));
  $('tAudio').replaceChildren(...project.audio.map((a) => bar(a, 'audio', a.start, a.out - a.in, name(a))));
  const width = Math.max(total() * pps + 200, $('scroll').clientWidth);
  $('tracks').style.width = `${width}px`;
  const step = [1, 2, 5, 10, 30, 60, 300].find((s) => s * pps >= 55) ?? 600;
  const marks = [];
  for (let s = 0; s * pps < width; s += step) { const el = document.createElement('b'); el.style.left = `${s * pps}px`; el.textContent = fmt(s).slice(0, 5); marks.push(el); }
  $('ruler').replaceChildren(...marks);
}

/* ---------- library & inspector ---------- */
function renderLibrary() {
  $('library').replaceChildren(...[...media.values()].map((m) => {
    const b = document.createElement('button'); b.className = 'asset'; b.title = t('add');
    if (m.thumb) { const img = new Image(); img.src = m.thumb; img.alt = ''; b.append(img); }
    else { const i = document.createElement('div'); i.textContent = '♪'; b.append(i); }
    const s = document.createElement('span'); s.textContent = m.name; b.append(s);
    b.onclick = () => addToTimeline(m);
    return b;
  }));
  $('emptyHint').hidden = media.size > 0;
}
function field(label, item, key, attrs) {
  const wrap = document.createElement('label');
  const name = document.createElement('span'); name.textContent = label;
  let input;
  if (attrs.options) {
    input = document.createElement('select');
    for (const [v, l] of attrs.options) input.add(new Option(l, v));
  } else {
    input = document.createElement(attrs.type === 'textarea' ? 'textarea' : 'input');
    if (attrs.type !== 'textarea') for (const [k, v] of Object.entries(attrs)) input.setAttribute(k, v);
  }
  input.name = key;
  if (attrs.type === 'checkbox') input.checked = item[key]; else input.value = item[key];
  input.addEventListener('input', () => {
    if (attrs.type === 'checkbox') item[key] = input.checked;
    else if (attrs.type === 'range' || attrs.type === 'number' || attrs.numeric) {
      const v = parseFloat(input.value);
      if (!Number.isFinite(v)) return;
      item[key] = clamp(v, +(attrs.min ?? 0), +(attrs.max ?? 1e6));
    } else item[key] = input.value;
    renderTimeline();
  });
  input.addEventListener('change', () => { if (attrs.type === 'number') input.value = item[key]; commitQuiet(); });
  wrap.append(name, input);
  return wrap;
}
function commitQuiet() { // keep focus in the inspector
  const snap = JSON.stringify(project);
  if (snap !== lastSnap) { history.push(lastSnap); future.length = 0; lastSnap = snap; save(); }
}
function renderInspector() {
  const box = $('inspector'), sel = find(selected);
  if (!sel) { const p = document.createElement('p'); p.textContent = t('none'); box.replaceChildren(p); return; }
  const x = sel.item, out = [];
  const range = (min, max, step) => ({ type: 'range', min, max, step });
  if (sel.kind === 'texts') {
    out.push(field(t('content'), x, 'text', { type: 'textarea' }), field(t('size'), x, 'size', range(3, 25, 0.5)), field(t('color'), x, 'color', { type: 'color' }), field(t('bg'), x, 'bg', { type: 'checkbox' }),
      field(t('start_'), x, 'start', { type: 'number', min: 0, step: 0.1 }), field(t('duration'), x, 'dur', { type: 'number', min: 0.1, step: 0.1 }));
  } else {
    out.push(field(t('volume'), x, 'volume', range(0, 2, 0.05)));
    if (sel.kind === 'audio') out.push(field(t('start_'), x, 'start', { type: 'number', min: 0, step: 0.1 }));
    else {
      if (media.get(x.mediaId)?.kind === 'video') out.push(field(t('speed'), x, 'speed', { numeric: true, min: 0.25, max: 4, options: [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 4].map((v) => [v, `${v}×`]) }));
      out.push(field(t('fit'), x, 'fit', { options: [['contain', t('contain')], ['cover', t('cover')]] }),
        field(t('brightness'), x, 'brightness', range(30, 170, 1)), field(t('contrast'), x, 'contrast', range(30, 170, 1)), field(t('saturation'), x, 'saturation', range(0, 200, 1)),
        field(t('fade'), x, 'fade', range(0, 2, 0.1)));
    }
  }
  box.replaceChildren(...out);
}
function resizeCanvas() {
  const [a, b] = project.ratio.split(':').map(Number), short = project.quality;
  const w = a >= b ? Math.round(short * a / b / 2) * 2 : short, h = a >= b ? short : Math.round(short * b / a / 2) * 2;
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  $('ratio').value = project.ratio; $('quality').value = project.quality;
}
function render() { resizeCanvas(); renderTimeline(); renderLibrary(); renderInspector(); }
let toastTimer;
function toast(msg) { const el = $('toast'); el.textContent = msg; el.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => (el.hidden = true), 4000); }

/* ---------- export (real time, via MediaRecorder) ---------- */
async function exportVideo() {
  if (exporting) return;
  if (!project.clips.length) return toast(t('nothing'));
  const type = window.MediaRecorder && ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'].find((m) => MediaRecorder.isTypeSupported(m));
  if (!type || !canvas.captureStream) return toast(t('noExport'));
  pause(); selected = null; render(); await ensureAudio();
  const job = (exporting = { cancelled: false });
  $('overlay').hidden = false;
  time = 0; sync();
  const deadline = performance.now() + 5000;
  await new Promise((r) => setTimeout(r, 200));
  while ([...players.values()].some((el) => el.seeking || el.readyState < 2) && performance.now() < deadline) await new Promise((r) => setTimeout(r, 50));
  if (job.cancelled) return;
  draw();
  const stream = new MediaStream([...canvas.captureStream(30).getVideoTracks(), ...mixOut.stream.getAudioTracks()]);
  const rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: project.quality >= 1080 ? 10e6 : 5e6 });
  const chunks = [], length = total();
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  rec.onstop = async () => {
    stream.getVideoTracks().forEach((tr) => tr.stop());
    exporting = null; $('overlay').hidden = true;
    if (job.cancelled) return;
    const mp4 = type.startsWith('video/mp4');
    let blob = new Blob(chunks, { type: mp4 ? 'video/mp4' : 'video/webm' });
    if (!mp4) blob = await addWebmDuration(blob, length);
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `nova-cut.${mp4 ? 'mp4' : 'webm'}`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    toast(t('done'));
  };
  job.finish = () => setTimeout(() => rec.state !== 'inactive' && rec.stop(), 100);
  job.rec = rec;
  rec.start(500);
  clockStart = performance.now(); playing = true;
}
function cancelExport() {
  if (!exporting) return;
  const job = exporting; job.cancelled = true; pause();
  if (job.rec && job.rec.state !== 'inactive') job.rec.stop(); else { exporting = null; $('overlay').hidden = true; }
}
// Hidden tabs are throttled, so pause the recording instead of producing a broken file.
document.addEventListener('visibilitychange', () => {
  const rec = exporting?.rec;
  if (document.hidden) { if (rec?.state === 'recording') { rec.pause(); pause(); } else if (!exporting) pause(); }
  else if (rec?.state === 'paused') { rec.resume(); clockStart = performance.now() - time * 1000; playing = true; }
});

/* ---------- portable project files ---------- */
$('saveProject').onclick = () => {
  const payload = { format: 'nova-cut-project', version: 1, project, media: [...media.values()].map((m) => ({ id: m.id, name: m.name, kind: m.kind, blob: m.blob })) };
  const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'nova-cut-project.novacut'; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
};
$('loadProject').onclick = () => $('projectFile').click();
$('projectFile').onchange = async (e) => {
  const file = e.target.files?.[0]; e.target.value = '';
  if (!file || exporting) return;
  try {
    const payload = JSON.parse(await file.text());
    if (payload.format !== 'nova-cut-project' || payload.version !== 1 || !payload.project || !Array.isArray(payload.media)) throw new Error('format');
    pause(); clearTimeout(saveTimer);
    media.forEach((m) => URL.revokeObjectURL(m.url)); media.clear();
    players.forEach((el) => { el.pause(); el.removeAttribute('src'); el.load(); }); players.clear();
    await store.clearAll();
    for (const raw of payload.media) {
      if (!raw.blob || !['video','audio','image'].includes(raw.kind)) continue;
      const m = { id: raw.id, name: raw.name, kind: raw.kind, blob: raw.blob };
      await prepare(m); media.set(m.id, m);
      await store.saveMedia({ id: m.id, name: m.name, kind: m.kind, blob: m.blob });
    }
    project = payload.project;
    for (const k of ['clips','audio']) project[k] = (project[k] || []).filter((x) => media.has(x.mediaId));
    project.texts = project.texts || [];
    project.ratio = ['16:9','9:16','1:1','4:5'].includes(project.ratio) ? project.ratio : '16:9';
    project.quality = [720,1080].includes(project.quality) ? project.quality : 720;
    history.length = future.length = 0; selected = null; time = 0; lastSnap = JSON.stringify(project);
    save(); render(); toast('Nova Cut project loaded');
  } catch { toast('Invalid or unsupported Nova Cut project file'); }
};
/* ---------- events ---------- */
$('file').onchange = (e) => { importFiles([...e.target.files]); e.target.value = ''; };
$('importBtn').onclick = () => $('file').click();
$('importUrl').onclick = async () => {
  const input = prompt(t('urlPrompt'));
  if (!input) return;
  try {
    const url = new URL(input.trim());
    if (!['http:', 'https:'].includes(url.protocol)) throw new Error('protocol');
    const response = await fetch(url.href, { mode: 'cors' });
    if (!response.ok) throw new Error('fetch');
    const blob = await response.blob();
    if (!['video/', 'image/', 'audio/'].some((kind) => blob.type.startsWith(kind))) throw new Error('type');
    const fallback = url.pathname.split('/').pop()?.split('?')[0] || 'remote-media';
    const name = decodeURIComponent(fallback);
    await importFiles([new File([blob], name, { type: blob.type })]);
  } catch {
    toast(t('urlBad'));
  }
};
addEventListener('dragover', (e) => e.preventDefault());
addEventListener('drop', (e) => { e.preventDefault(); if (!exporting) importFiles([...e.dataTransfer.files]); });
$('play').onclick = () => (playing ? pause() : play());
$('split').onclick = split;
$('delete').onclick = remove;
$('addText').onclick = addText;
$('undo').onclick = () => travel(history, future);
$('redo').onclick = () => travel(future, history);
$('export').onclick = exportVideo;
$('cancel').onclick = cancelExport;
$('lang').onclick = () => { toggleLang(); render(); };
$('zoom').oninput = (e) => { pps = +e.target.value; renderTimeline(); };
$('ratio').onchange = (e) => { project.ratio = e.target.value; commit(); };
$('quality').onchange = (e) => { project.quality = +e.target.value; commit(); };
$('newProject').onclick = async () => {
  if (!confirm(t('confirmNew'))) return;
  pause(); clearTimeout(saveTimer);
  await store.clearAll();
  media.forEach((m) => URL.revokeObjectURL(m.url)); media.clear();
  project = blank(); lastSnap = JSON.stringify(project); history.length = future.length = 0; selected = null; time = 0;
  render();
};
const rulerSeek = (e) => seek((e.clientX - $('tracks').getBoundingClientRect().left) / pps);
$('ruler').addEventListener('pointerdown', (e) => {
  if (exporting) return;
  rulerSeek(e);
  const up = () => { removeEventListener('pointermove', rulerSeek); removeEventListener('pointerup', up); };
  addEventListener('pointermove', rulerSeek); addEventListener('pointerup', up);
});
// drag text directly on the preview
canvas.addEventListener('pointerdown', (e) => {
  if (exporting) return;
  const point = (ev) => { const r = canvas.getBoundingClientRect(); return [(ev.clientX - r.left) / r.width, (ev.clientY - r.top) / r.height]; };
  const [px, py] = point(e);
  const hit = project.texts.findLast((x) => { if (time < x.start || time >= x.start + x.dur) return false; const b = textBox(x); return Math.abs(px * canvas.width - b.cx) <= b.w / 2 && Math.abs(py * canvas.height - b.cy) <= b.h / 2; });
  if (!hit) return;
  selected = hit.id; render();
  const dx = hit.x - px, dy = hit.y - py;
  const move = (ev) => { const [mx, my] = point(ev); hit.x = clamp(mx + dx, 0, 1); hit.y = clamp(my + dy, 0, 1); };
  const up = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); commit(); };
  addEventListener('pointermove', move); addEventListener('pointerup', up);
});
addEventListener('keydown', (e) => {
  if (e.target.closest('input, textarea, select') || exporting) return;
  const mod = e.ctrlKey || e.metaKey;
  if (mod && e.code === 'KeyZ') { e.preventDefault(); e.shiftKey ? travel(future, history) : travel(history, future); }
  else if (mod) return;
  else if (e.code === 'Space') { e.preventDefault(); playing ? pause() : play(); }
  else if (e.code === 'KeyS') split();
  else if (e.code === 'Delete' || e.code === 'Backspace') remove();
});

/* ---------- start ---------- */
async function init() {
  applyLang();
  try {
    for (const m of await store.allMedia()) { try { await prepare(m); media.set(m.id, m); } catch {} }
    const saved = await store.loadProject();
    if (saved) project = saved;
    for (const k of ['clips', 'audio']) project[k] = project[k].filter((x) => media.has(x.mediaId));
    lastSnap = JSON.stringify(project);
  } catch { toast(t('noSave')); }
  render(); requestAnimationFrame(frame);
  document.body.dataset.ready = '1';
}
init();
