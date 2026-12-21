// Stand-in for iconv-lite on Cloudflare Workers (see "alias" in wrangler.jsonc). iconv-lite tells bundlers to
// drop its stream support and then crashes at startup because Workers looks like Node. express.json() only needs
// it to turn request bytes into text, which TextDecoder does.
export function encodingExists(name: string): boolean {
  try {
    new TextDecoder(name);
    return true;
  } catch {
    return false;
  }
}

export function decode(bytes: Uint8Array, name: string): string {
  return new TextDecoder(name).decode(bytes);
}

export function getDecoder(name: string) {
  if (!encodingExists(name)) throw new Error(`Encoding not recognized: '${name}'`);
  const decoder = new TextDecoder(name);
  return {
    write: (bytes: Uint8Array) => decoder.decode(bytes, { stream: true }),
    end: () => decoder.decode(),
  };
}
