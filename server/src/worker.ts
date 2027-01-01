import { httpServerHandler } from "cloudflare:node";
import { app, errorHandler } from "./app.js";
import { d1, type D1Binding } from "./d1.js";
import { setDb } from "./db.js";

// Cloudflare Workers entry. Only /api/* reaches this; every other path is a static file (see wrangler.jsonc).
app.use(errorHandler);
app.listen(8787);
const node = httpServerHandler({ port: 8787 }) as {
  fetch(request: Request, env: Env, ctx: unknown): Promise<Response>;
};

interface Env {
  DB: D1Binding;
}

export default {
  fetch(request: Request, env: Env, ctx: unknown): Promise<Response> {
    setDb(d1(env.DB));
    return node.fetch(request, env, ctx);
  },
};
