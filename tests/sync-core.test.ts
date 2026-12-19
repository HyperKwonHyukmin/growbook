import test from "node:test";
import assert from "node:assert/strict";
import { handle, memoryStore } from "../worker/core.ts";
import { freshState } from "../src/lib/defaults.ts";

const URL0 = "https://sync.test";
const st = (name = "하늘") => ({ ...freshState(), onboarded: true, childName: name });
const req = (method: string, path: string, body?: unknown, key?: string) =>
  new Request(URL0 + path, { method, headers: { "content-type": "application/json", ...(key ? { authorization: "Bearer " + key } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });

test("서버: 가족 기록은 한 번만 만들고, 열쇠가 있어야 읽는다", async () => {
  const s = memoryStore();
  const r1 = await handle(req("POST", "/api/family", { state: st() }), s);
  assert.equal(r1.status, 201);
  const { key, version } = await r1.json();
  assert.equal(version, 1);
  assert.ok(key.length >= 40);
  assert.equal((await handle(req("POST", "/api/family", { state: st() }), s)).status, 409);
  assert.equal((await handle(req("GET", "/api/state"), s)).status, 401);
  assert.equal((await handle(req("GET", "/api/state", undefined, key + "x"), s)).status, 401);
  const r2 = await handle(req("GET", "/api/state", undefined, key), s);
  assert.equal(r2.status, 200);
  assert.equal((await r2.json()).state.childName, "하늘");
  assert.equal((await handle(req("GET", "/api/state?since=1", undefined, key), s)).status, 204);
});

test("서버: 판 번호가 맞아야 저장하고, 늦은 기기에는 지금 기록을 돌려준다", async () => {
  const s = memoryStore();
  const { key } = await (await handle(req("POST", "/api/family", { state: st() }), s)).json();
  const ok = await handle(req("PUT", "/api/state", { base: 1, state: st("바다") }, key), s);
  assert.equal(ok.status, 200);
  assert.equal((await ok.json()).version, 2);
  const late = await handle(req("PUT", "/api/state", { base: 1, state: st("산") }, key), s);
  assert.equal(late.status, 409);
  const d = await late.json();
  assert.equal(d.version, 2);
  assert.equal(d.state.childName, "바다");
  assert.equal((await handle(req("PUT", "/api/state", { base: 2, state: { version: 1 } }, key), s)).status, 400);
});

test("서버: 그날 처음 저장할 때 바로 전 기록을 하루치 백업으로 남긴다", async () => {
  const s = memoryStore();
  const d1 = new Date("2026-12-19T03:00:00Z");
  const d2 = new Date("2026-12-20T03:00:00Z");
  const { key } = await (await handle(req("POST", "/api/family", { state: st("첫날") }), s, d1)).json();
  await handle(req("PUT", "/api/state", { base: 1, state: st("첫날 저녁") }, key), s, d1);
  await handle(req("PUT", "/api/state", { base: 2, state: st("둘째 날") }, key), s, d2);
  await handle(req("PUT", "/api/state", { base: 3, state: st("둘째 날 저녁") }, key), s, d2);
  const list = await (await handle(req("GET", "/api/backups", undefined, key), s)).json();
  assert.deepEqual(list.backups.map((b: { day: string }) => b.day), ["2026-12-20", "2026-12-19"]);
  const b2 = await (await handle(req("GET", "/api/backup?day=2026-12-20", undefined, key), s)).json();
  assert.equal(b2.childName, "첫날 저녁");
});
