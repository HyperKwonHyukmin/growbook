// 가족 기록 서버의 규칙. Durable Object(worker/index.ts)가 저장소만 넘겨 부른다.
// Cloudflare 전용 API 를 쓰지 않아 Node 테스트(tests/sync-core.test.ts)로 그대로 확인한다.

export interface Store {
  /** 열쇠 지문과 판 번호. 가족 기록이 없으면 null */
  head(): Promise<{ version: number; keyHash: string } | null>;
  /** 기록 JSON 문자열 */
  body(): Promise<string>;
  save(version: number, keyHash: string, state: string, day: string): Promise<void>;
  backups(): Promise<{ day: string; version: number }[]>;
  backup(day: string): Promise<string | null>;
}

const MAX_BYTES = 8_000_000;

const json = (status: number, data: unknown) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
const raw = (status: number, text: string) => new Response(text, { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });

export async function sha256(s: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** 길이가 같은 두 문자열을 시간 차이 없이 비교 */
function equal(a: string, b: string) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

export function newKey() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** 기록으로 받아들일 수 있는지: GrowBook 2판 모양의 객체 */
function validState(text: string) {
  try {
    const s = JSON.parse(text);
    return typeof s === "object" && s !== null && s.version === 2 && Array.isArray(s.tx) && typeof s.logs === "object";
  } catch {
    return false;
  }
}

async function readBody(req: Request) {
  const text = await req.text();
  if (text.length > MAX_BYTES) return null;
  try {
    return JSON.parse(text) as Record<string, unknown>;
  } catch {
    return null;
  }
}

const today = (now: Date) => new Date(now.getTime() + 9 * 3600_000).toISOString().slice(0, 10); // 한국 날짜

export async function handle(req: Request, store: Store, now = new Date()): Promise<Response> {
  const url = new URL(req.url);
  const path = url.pathname;
  const head = await store.head();

  // 가족 기록 만들기: 한 번만 된다(두 번째부터는 409). 열쇠는 이때 한 번만 돌려준다.
  if (path === "/api/family" && req.method === "POST") {
    if (head) return json(409, { error: "exists" });
    const b = await readBody(req);
    const state = b && JSON.stringify(b.state);
    if (!state || !validState(state)) return json(400, { error: "bad-state" });
    const key = newKey();
    await store.save(1, await sha256(key), state, today(now));
    return json(201, { key, version: 1 });
  }

  if (!head) return json(404, { error: "no-family" });
  const auth = req.headers.get("authorization") ?? "";
  const key = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  if (!key || !equal(await sha256(key), head.keyHash)) return json(401, { error: "bad-key" });

  if (path === "/api/state" && req.method === "GET") {
    if (url.searchParams.get("since") === String(head.version)) return new Response(null, { status: 204, headers: { "cache-control": "no-store" } });
    return raw(200, '{"version":' + head.version + ',"state":' + (await store.body()) + "}");
  }

  if (path === "/api/state" && req.method === "PUT") {
    const b = await readBody(req);
    if (!b || typeof b.base !== "number") return json(400, { error: "bad-request" });
    // 그 사이 다른 기기가 먼저 저장했으면 지금 기록을 돌려주고, 기기가 다시 합쳐서 보낸다.
    if (b.base !== head.version) return raw(409, '{"version":' + head.version + ',"state":' + (await store.body()) + "}");
    const state = JSON.stringify(b.state);
    if (!validState(state)) return json(400, { error: "bad-state" });
    const version = head.version + 1;
    await store.save(version, head.keyHash, state, today(now));
    return json(200, { version });
  }

  if (path === "/api/backups" && req.method === "GET") return json(200, { backups: await store.backups() });
  if (path === "/api/backup" && req.method === "GET") {
    const text = await store.backup(url.searchParams.get("day") ?? "");
    return text ? raw(200, text) : json(404, { error: "no-backup" });
  }

  return json(404, { error: "not-found" });
}

/** 테스트용 메모리 저장소 */
export function memoryStore(): Store & { data: { version: number; keyHash: string; state: string } | null; days: Map<string, { version: number; state: string }> } {
  const s = {
    data: null as { version: number; keyHash: string; state: string } | null,
    days: new Map<string, { version: number; state: string }>(),
    async head() {
      return s.data && { version: s.data.version, keyHash: s.data.keyHash };
    },
    async body() {
      return s.data?.state ?? "null";
    },
    async save(version: number, keyHash: string, state: string, day: string) {
      if (s.data && !s.days.has(day)) s.days.set(day, { version: s.data.version, state: s.data.state });
      s.data = { version, keyHash, state };
    },
    async backups() {
      return [...s.days].map(([day, v]) => ({ day, version: v.version })).sort((a, b) => (a.day < b.day ? 1 : -1));
    },
    async backup(day: string) {
      return s.days.get(day)?.state ?? null;
    },
  };
  return s;
}
