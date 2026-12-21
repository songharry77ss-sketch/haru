// The embedded database is for local development only. wrangler.jsonc swaps it for this file, which keeps
// several megabytes of WebAssembly out of the Worker.
export const types = {};
export class PGlite {
  constructor() {
    throw new Error("The embedded database is not available on Cloudflare Workers");
  }
}
