import "server-only";

type BoxHeader = { size: number; type: string; header: number };

function boxHeader(bytes: Uint8Array, offset: number, remaining: number): BoxHeader | null {
  if (bytes.length < offset + 8 || remaining < 8) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset + offset, bytes.byteLength - offset);
  let size = view.getUint32(0);
  const type = String.fromCharCode(
    bytes[offset + 4] ?? 0,
    bytes[offset + 5] ?? 0,
    bytes[offset + 6] ?? 0,
    bytes[offset + 7] ?? 0,
  );
  let header = 8;
  if (size === 1) {
    if (bytes.length < offset + 16) return null;
    const big = view.getBigUint64(8);
    size = Number(big);
    header = 16;
  } else if (size === 0) {
    size = remaining;
  }
  if (!Number.isFinite(size) || size < header || size > remaining) return null;
  return { size, type, header };
}

function parseMoovDuration(bytes: Uint8Array, length: number): number | null {
  let offset = 0;
  let guard = 0;
  while (offset + 8 <= length && guard < 200) {
    guard += 1;
    const header = boxHeader(bytes, offset, length - offset);
    if (!header) return null;
    if (header.type === "mvhd") {
      const payload = offset + header.header;
      if (payload + 20 > length) return null;
      const view = new DataView(bytes.buffer, bytes.byteOffset + payload, Math.min(length - payload, 64));
      const version = view.getUint8(0);
      let timescale = 0;
      let duration = 0;
      if (version === 1) {
        if (view.byteLength < 32) return null;
        timescale = view.getUint32(20);
        duration = Number(view.getBigUint64(24));
      } else {
        timescale = view.getUint32(12);
        duration = view.getUint32(16);
      }
      if (!timescale || !Number.isFinite(duration) || duration <= 0) return null;
      return duration / timescale;
    }
    offset += header.size;
  }
  return null;
}

async function readRange(url: string, start: number, end: number): Promise<Uint8Array | null> {
  try {
    const response = await fetch(url, {
      headers: { Range: `bytes=${start}-${end}` },
      cache: "no-store",
    });
    if (!response.ok && response.status !== 206) return null;
    const buffer = await response.arrayBuffer();
    if (response.status === 200) {
      // Storage ignored Range; keep only the requested slice.
      return new Uint8Array(buffer, Math.min(start, buffer.byteLength), Math.max(0, Math.min(buffer.byteLength, end + 1) - Math.min(start, buffer.byteLength)));
    }
    return new Uint8Array(buffer);
  } catch {
    return null;
  }
}

/** Parse an MP4/MOV duration from an accessible URL using small range reads. */
export async function parseMp4DurationFromUrl(
  url: string,
  fileSize: number,
): Promise<number | null> {
  if (!url || !Number.isFinite(fileSize) || fileSize < 16) return null;
  let offset = 0;
  let boxes = 0;
  while (offset + 8 <= fileSize && boxes < 300) {
    boxes += 1;
    const head = await readRange(url, offset, offset + 15);
    if (!head) return null;
    const header = boxHeader(head, 0, fileSize - offset);
    if (!header) return null;
    if (header.type === "moov") {
      const payloadLength = Math.min(header.size - header.header, 768 * 1024);
      if (payloadLength <= 0) return null;
      const moov = await readRange(url, offset + header.header, offset + header.header + payloadLength - 1);
      if (!moov) return null;
      return parseMoovDuration(moov, moov.length);
    }
    offset += header.size;
  }
  return null;
}
