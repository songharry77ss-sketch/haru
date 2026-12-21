import { httpServerHandler } from "cloudflare:node";
import { app, errorHandler } from "./app.js";
import { withRequestDb } from "./db.js";

// Cloudflare Workers entry. Only /api/* reaches this; every other path is a static file (see wrangler.jsonc).
app.use(errorHandler);
app.listen(8787);
const node = httpServerHandler({ port: 8787 }) as {
  fetch(request: Request, env: unknown, ctx: Context): Promise<Response>;
};

interface Context {
  waitUntil(work: Promise<unknown>): void;
}

export default {
  async fetch(request: Request, env: unknown, ctx: Context): Promise<Response> {
    const { result, release } = await withRequestDb(() => node.fetch(request, env, ctx));
    ctx.waitUntil(release());
    return result;
  },
};
