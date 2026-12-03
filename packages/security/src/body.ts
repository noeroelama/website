import { jsonError } from "./errors";

export async function readBodyLimited(
  request: Request,
  maxBytes: number,
): Promise<Uint8Array | null> {
  const declared = Number(request.headers.get("content-length") ?? "0");
  if (declared > maxBytes) return null;
  const chunks: Uint8Array[] = [];
  let size = 0;
  const reader = (request.body as ReadableStream<Uint8Array> | null)?.getReader();
  for (let next = await reader?.read(); next && !next.done; next = await reader?.read()) {
    const chunk = next.value;
    size += chunk.byteLength;
    if (size > maxBytes) {
      await reader?.cancel();
      return null;
    }
    chunks.push(chunk);
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return bytes;
}

/**
 * A POST endpoint for `navigator.sendBeacon`: reads a small body, parses it (null = invalid), stores it,
 * answers 204. Errors are the generic ones; the cause is never sent.
 */
export function createBeaconRoute<T>(options: {
  maxBytes: number;
  parse: (text: string) => T | null;
  record: (value: T) => Promise<void>;
}): (request: Request) => Promise<Response> {
  return async (request) => {
    const bytes = await readBodyLimited(request, options.maxBytes);
    const value =
      bytes && bytes.byteLength > 0 ? options.parse(new TextDecoder().decode(bytes)) : null;
    if (value === null) return jsonError("invalid_input");
    try {
      await options.record(value);
    } catch {
      return jsonError("internal");
    }
    return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  };
}
