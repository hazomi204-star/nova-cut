// MediaRecorder writes WebM without a duration, which breaks seeking in many players.
// This inserts a Duration element into the Segment > Info block.
export async function addWebmDuration(blob, seconds) {
  const head = new Uint8Array(await blob.slice(0, 4096).arrayBuffer());
  let i = 0;
  while (i < head.length - 12 && !(head[i] === 0x15 && head[i+1] === 0x49 && head[i+2] === 0xa9 && head[i+3] === 0x66)) i++;
  if (i >= head.length - 12) return blob;
  const first = head[i+4];
  let len = 1;
  while (len <= 8 && !(first & (0x80 >> (len - 1)))) len++;
  if (len > 8) return blob;
  let size = first & (0xff >> len);
  for (let k = 1; k < len; k++) size = size * 256 + head[i+4+k];
  const bodyStart = i + 4 + len, bodyEnd = bodyStart + size;
  if (bodyEnd > head.length) return blob;
  for (let k = bodyStart; k < bodyEnd - 1; k++) if (head[k] === 0x44 && head[k+1] === 0x89) return blob;
  const dur = new Uint8Array(11);
  dur.set([0x44, 0x89, 0x88]);
  new DataView(dur.buffer).setFloat64(3, seconds * 1000); // default timecode scale is 1ms
  const newSize = new Uint8Array(8);
  let v = size + dur.length;
  for (let k = 7; k > 0; k--) { newSize[k] = v % 256; v = Math.floor(v / 256); }
  newSize[0] = 0x01;
  return new Blob([blob.slice(0, i + 4), newSize, blob.slice(bodyStart, bodyEnd), dur, blob.slice(bodyEnd)], { type: blob.type });
}
