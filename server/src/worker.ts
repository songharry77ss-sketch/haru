import { httpServerHandler } from "cloudflare:node";
import { app, errorHandler } from "./app.js";
import { d1, type D1Binding } from "./d1.js";
import { setDb } from "./db.js";
import { finished, move } from "./neon-copy.js";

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
  async fetch(request: Request, env: Env, ctx: unknown): Promise<Response> {
    // 이전하는 1~2분 동안은 아무것도 쓰지 않게 막는다(마지막 복사가 끝나면 저절로 열린다)
    if (!(await finished(env.DB))) {
      return Response.json(
        { error: "maintenance", message: "잠깐 정리하고 있어. 1분만 기다려 줘!" },
        { status: 503, headers: { "access-control-allow-origin": request.headers.get("origin") ?? "*", "cache-control": "no-store", "retry-after": "60" } },
      );
    }
    setDb(d1(env.DB));
    return node.fetch(request, env, ctx);
  },
  scheduled: (_event: unknown, env: Env) => move(env.DB),
};
