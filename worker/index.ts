// 가족 기록 서버(Cloudflare Worker + Durable Object). 앱(GitHub Pages)이 여기에 기록을 읽고 쓴다.
// 규칙은 core.ts. 이 파일은 주소·출처(CORS) 확인과 SQLite 저장만 맡는다.
import { DurableObject } from "cloudflare:workers";
import { handle, type Store } from "./core";

interface Env {
  FAMILY: DurableObjectNamespace<Family>;
  /** 가족 기록 하나의 이름. 바꾸면 빈 새 기록으로 시작한다(되돌리려면 이전 이름으로) */
  FAMILY_NAME: string;
  /** 쉼표로 나눈 허용 출처 */
  ALLOWED_ORIGINS: string;
  /** wrangler dev 에서만 1: localhost·사설 IP 출처도 허용 */
  DEV?: string;
}

const CHUNK = 500_000; // SQLite 한 칸 2MB 제한보다 작게 나눠 담는다
const KEEP_DAYS = 14;

function split(text: string) {
  const out: string[] = [];
  let i = 0;
  while (i < text.length) {
    let end = Math.min(i + CHUNK, text.length);
    const c = text.charCodeAt(end - 1);
    if (end < text.length && c >= 0xd800 && c <= 0xdbff) end--; // 이모지 같은 두 칸 글자를 가르지 않게
    out.push(text.slice(i, end));
    i = end;
  }
  return out.length ? out : [""];
}

export class Family extends DurableObject<Env> {
  private store: Store;
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    const sql = ctx.storage.sql;
    sql.exec("CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT NOT NULL)");
    sql.exec("CREATE TABLE IF NOT EXISTS chunks (i INTEGER PRIMARY KEY, data TEXT NOT NULL)");
    sql.exec("CREATE TABLE IF NOT EXISTS backup (day TEXT NOT NULL, i INTEGER NOT NULL, version INTEGER NOT NULL, data TEXT NOT NULL, PRIMARY KEY (day, i))");
    const meta = () => Object.fromEntries(sql.exec<{ k: string; v: string }>("SELECT k, v FROM meta").toArray().map((r) => [r.k, r.v]));
    this.store = {
      async head() {
        const m = meta();
        return m.keyHash ? { version: Number(m.version), keyHash: m.keyHash } : null;
      },
      async body() {
        return sql.exec<{ data: string }>("SELECT data FROM chunks ORDER BY i").toArray().map((r) => r.data).join("");
      },
      async save(version, keyHash, state, day) {
        ctx.storage.transactionSync(() => {
          // 그날 처음 저장할 때 바로 전 기록을 하루치 백업으로 남긴다(KEEP_DAYS 일 보관)
          const m = meta();
          const has = sql.exec("SELECT 1 FROM backup WHERE day = ? LIMIT 1", day).toArray().length > 0;
          if (m.keyHash && !has) sql.exec("INSERT INTO backup (day, i, version, data) SELECT ?, i, ?, data FROM chunks", day, Number(m.version));
          const days = sql.exec<{ day: string }>("SELECT DISTINCT day FROM backup ORDER BY day DESC").toArray().map((r) => r.day);
          for (const old of days.slice(KEEP_DAYS)) sql.exec("DELETE FROM backup WHERE day = ?", old);
          sql.exec("DELETE FROM chunks");
          split(state).forEach((part, i) => sql.exec("INSERT INTO chunks (i, data) VALUES (?, ?)", i, part));
          sql.exec("INSERT OR REPLACE INTO meta (k, v) VALUES ('version', ?), ('keyHash', ?)", String(version), keyHash);
        });
      },
      async backups() {
        return sql.exec<{ day: string; version: number }>("SELECT day, MAX(version) AS version FROM backup GROUP BY day ORDER BY day DESC").toArray();
      },
      async backup(day) {
        const parts = sql.exec<{ data: string }>("SELECT data FROM backup WHERE day = ? ORDER BY i", day).toArray();
        return parts.length ? parts.map((r) => r.data).join("") : null;
      },
    };
  }
  async fetch(req: Request) {
    return handle(req, this.store);
  }
}

function allowed(origin: string, env: Env) {
  if (env.ALLOWED_ORIGINS.split(",").map((s) => s.trim()).includes(origin)) return true;
  return env.DEV === "1" && /^http:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+)(:\d+)?$/.test(origin);
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const origin = req.headers.get("origin") ?? "";
    const cors: Record<string, string> = allowed(origin, env)
      ? { "access-control-allow-origin": origin, "access-control-allow-methods": "GET, POST, PUT, OPTIONS", "access-control-allow-headers": "authorization, content-type", "access-control-max-age": "86400", vary: "Origin" }
      : { vary: "Origin" };
    if (req.method === "OPTIONS") return new Response(null, { status: allowed(origin, env) ? 204 : 403, headers: cors });
    const path = new URL(req.url).pathname;
    if (!path.startsWith("/api/")) return new Response("GrowBook family sync", { status: 404, headers: cors });
    if (origin && !allowed(origin, env)) return new Response("origin not allowed", { status: 403, headers: cors });
    const stub = env.FAMILY.get(env.FAMILY.idFromName(env.FAMILY_NAME || "family"));
    const res = await stub.fetch(req);
    const out = new Response(res.body, res);
    for (const [k, v] of Object.entries(cors)) out.headers.set(k, v);
    return out;
  },
} satisfies ExportedHandler<Env>;
