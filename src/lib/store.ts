// 기록은 이 기기의 브라우저 저장소(localStorage)에 먼저 두고, 가족 기록에 연결돼 있으면 서버(worker/)와 주고받는다.
// 바꾸는 동작은 모두 run() 을 거친다. 연결돼 있으면 그 동작을 대기열에 쌓아 서버에 올리고,
// 다른 기기가 먼저 저장했으면(409) 서버 기록 위에 대기열의 동작을 다시 해서 둘 다 살린다.
import { useSyncExternalStore } from "react";
import { merge3 } from "./merge";
import { freshState } from "./defaults";
import { pruneNotes, RuleError } from "./logic";
import { nowIso } from "./date";
import type { State } from "./types";

// v1(초안)의 기록은 옮기지 않는다(2026-12-19 결정). 예전 열쇠 growbook-v1 은 건드리지 않고 그대로 둔다.
const KEY = "growbook-v2";
const subs = new Set<() => void>();
let saveFailed = false;

const LISTS = ["habits", "praiseItems", "penaltyItems", "tx", "rules", "rewards", "purchases"] as const;

function migrate(raw: unknown): State | null {
  if (!raw || typeof raw !== "object" || (raw as State).version !== 2) return null;
  const s = { ...freshState(), ...(raw as State) };
  for (const k of LISTS) if (!Array.isArray(s[k])) return null;
  if (!s.logs || typeof s.logs !== "object") return null;
  return s;
}

function load(): State {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s = migrate(JSON.parse(raw));
      if (s) return pruneNotes(s, nowIso());
    }
  } catch {
    /* 읽지 못하면 새로 시작하되 원본은 지우지 않는다 */
  }
  return freshState();
}

let state: State = load();

export function getState() {
  return state;
}

function persist(next: State) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
    saveFailed = false;
  } catch {
    saveFailed = true; // 저장 공간이 꽉 찬 경우. 화면에 알린다
  }
  subs.forEach((f) => f());
}

/** 기록 전체를 바꾼다(백업 가져오기·처음부터 다시). 가족 기록에 연결돼 있으면 그 기록도 이것으로 바뀐다. */
export function setState(next: State) {
  persist(next);
  queue(() => next);
}

export const isSaveFailed = () => saveFailed;

function subscribe(f: () => void) {
  subs.add(f);
  return () => subs.delete(f);
}

// 같은 기기의 다른 탭에서 바꾸면 이 탭에도 반영
if (typeof window !== "undefined")
  window.addEventListener("storage", (e) => {
    if (e.key === KEY) {
      state = load();
      subs.forEach((f) => f());
    }
    if (e.key === SYNC_KEY) {
      meta = loadMeta();
      base = meta ? loadBase() : null;
      pending = [];
      setStatus(meta ? { phase: "ok" } : { phase: "off" });
    }
  });

export const useStore = () => useSyncExternalStore(subscribe, getState);

// ── 알림(토스트): 한 번에 하나만 보인다 ─────────────────────────
export interface Toast {
  id: number;
  text: string;
  tone: "ok" | "error" | "star";
  undo?: () => void;
}
let toasts: Toast[] = [];
const toastSubs = new Set<() => void>();
let tid = 0;
export function toast(text: string, tone: Toast["tone"] = "ok", undo?: () => void) {
  const t = { id: ++tid, text, tone, undo };
  toasts = [t];
  toastSubs.forEach((f) => f());
  setTimeout(() => dismiss(t.id), undo ? 5000 : 2600);
}
export function dismiss(id: number) {
  if (!toasts.some((t) => t.id === id)) return;
  toasts = toasts.filter((t) => t.id !== id);
  toastSubs.forEach((f) => f());
}
/** 아이 화면과 부모 영역을 오갈 때 남은 알림을 지운다(부모 영역의 알림이 아이 화면에 보이지 않게). */
export function clearToasts() {
  if (toasts.length === 0) return;
  toasts = [];
  toastSubs.forEach((f) => f());
}
export const useToasts = () =>
  useSyncExternalStore(
    (f) => (toastSubs.add(f), () => toastSubs.delete(f)),
    () => toasts,
  );

/** 상태 바꾸기 + 결과 알림. 규칙 위반(RuleError)은 알림으로 보여 주고 아무것도 바꾸지 않는다. */
export function run(fn: (s: State) => State, ok?: string, opts: { tone?: Toast["tone"]; undo?: (s: State) => State } = {}) {
  try {
    const next = fn(state);
    persist(next);
    queue(fn);
    if (ok) toast(ok, opts.tone ?? "ok", opts.undo ? () => run(opts.undo!, "되돌렸어요") : undefined);
    return true;
  } catch (e) {
    toast(e instanceof RuleError ? e.message : "저장하지 못했어요. 다시 해 주세요.", "error");
    if (!(e instanceof RuleError)) console.error(e);
    return false;
  }
}

// ── 부모 영역 잠금 ──────────────────────────────────────────
export async function hashPin(pin: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("growbook:" + pin));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

const UNLOCK_KEY = "growbook-unlock";
const UNLOCK_MS = 5 * 60 * 1000;
/** 비밀번호를 맞혔거나 부모 영역을 쓰고 있는 동안 계속 불러 준다. 마지막으로 부른 때부터 5분 동안 다시 묻지 않는다. */
export function markUnlocked() {
  try {
    sessionStorage.setItem(UNLOCK_KEY, String(Date.now()));
  } catch {
    /* 저장하지 못하면 다음에 다시 묻는다 */
  }
}
export function isUnlocked() {
  if (!state.pinHash) return true;
  try {
    return Date.now() - Number(sessionStorage.getItem(UNLOCK_KEY) ?? 0) < UNLOCK_MS;
  } catch {
    return false;
  }
}

// ── 백업 ────────────────────────────────────────────────────
export function exportJson() {
  const blob = new Blob([JSON.stringify(state, null, 1)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "growbook-" + new Date().toISOString().slice(0, 10) + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/** 가져오기·처음부터 다시·가족 기록 연결 전에 지금 기록을 따로 한 벌 남긴다(growbook-v2-before-import / -reset / -join). */
export function keepCopy(tag: "import" | "reset" | "join") {
  localStorage.setItem(KEY + "-before-" + tag, JSON.stringify(state));
}

export function importJson(text: string) {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new RuleError("백업 파일을 읽지 못했어요(JSON 형식이 아니에요).");
  }
  const s = migrate(parsed);
  if (!s) throw new RuleError("GrowBook 백업 파일이 아니거나 예전 형식이에요.");
  keepCopy("import");
  setState(s);
}

// ── 가족 기록(여러 기기가 한 기록) ─────────────────────────────
// 서버 주소: 배포판은 Worker 기본 주소(workers.dev), 개발 서버(npm run dev)는 같은 컴퓨터의 wrangler dev(:8787).
const API: string =
  (import.meta.env.VITE_SYNC_API as string | undefined) ??
  (import.meta.env.DEV && typeof location !== "undefined" ? location.protocol + "//" + location.hostname + ":8787" : "https://growbook-sync.khm7529.workers.dev");

const SYNC_KEY = "growbook-sync"; // { key, version, dirty } — 이 기기의 가족 열쇠와 마지막으로 맞춘 판 번호
const BASE_KEY = "growbook-v2-base"; // 마지막으로 서버와 맞춘 기록(다시 열었을 때 합치기용)
const POLL_MS = 12_000;

type Op = (s: State) => State;
interface Meta {
  key: string;
  version: number;
  dirty: boolean;
}
export type SyncPhase = "off" | "ok" | "saving" | "offline" | "error";
export interface SyncStatus {
  phase: SyncPhase;
  at?: number; // 마지막으로 서버와 맞춘 때
  msg?: string;
}

function loadMeta(): Meta | null {
  try {
    const m = JSON.parse(localStorage.getItem(SYNC_KEY) ?? "null");
    return m && typeof m.key === "string" && typeof m.version === "number" ? { key: m.key, version: m.version, dirty: !!m.dirty } : null;
  } catch {
    return null;
  }
}
function loadBase(): State | null {
  try {
    return migrate(JSON.parse(localStorage.getItem(BASE_KEY) ?? "null"));
  } catch {
    return null;
  }
}
function saveMeta() {
  try {
    if (meta) localStorage.setItem(SYNC_KEY, JSON.stringify(meta));
    else localStorage.removeItem(SYNC_KEY);
  } catch {
    /* 저장 공간 문제는 기록 저장에서 이미 알린다 */
  }
}
function saveBase() {
  try {
    if (base) localStorage.setItem(BASE_KEY, JSON.stringify(base));
    else localStorage.removeItem(BASE_KEY);
  } catch {
    /* 위와 같음 */
  }
}

let meta: Meta | null = typeof localStorage !== "undefined" ? loadMeta() : null;
let base: State | null = meta ? loadBase() : null;
let pending: Op[] = [];
let inflight = false;
let epoch = 0; // 이 기기에서 기록이 바뀔 때마다 1씩. 받아 오는 사이 바뀌었으면 받은 것을 버린다
let retry: ReturnType<typeof setTimeout> | undefined;
let status: SyncStatus = { phase: meta ? "ok" : "off" };
const syncSubs = new Set<() => void>();

// 인터넷이 끊긴 채 닫혔다가 다시 열린 경우: 그때 바뀐 동작은 다시 할 수 없으니 결과끼리 합친다.
if (meta?.dirty && base) {
  const b = base;
  const mine = state;
  pending = [(srv) => migrate(merge3(b, mine, srv)) ?? mine];
}

function setStatus(s: SyncStatus) {
  status = { at: status.at, ...s };
  syncSubs.forEach((f) => f());
}
export const useSync = () => useSyncExternalStore((f) => (syncSubs.add(f), () => syncSubs.delete(f)), () => status);
export const isFamily = () => meta !== null;

function queue(op: Op) {
  if (!meta) return;
  epoch++;
  pending.push(op);
  if (!meta.dirty) {
    meta.dirty = true;
    saveMeta();
  }
  clearTimeout(retry);
  retry = setTimeout(push, 250); // 잇달아 누른 것을 한 번에 올린다
}

const headers = () => ({ authorization: "Bearer " + meta!.key, "content-type": "application/json" });

/** 서버 기록 위에 대기열의 동작을 다시 한다. 규칙에 걸리는 동작(예: 그 사이 별이 모자라짐)은 빼고 알린다. */
function replay(srv: State) {
  let s = srv;
  const kept: Op[] = [];
  let dropped = 0;
  for (const op of pending) {
    try {
      s = op(s);
      kept.push(op);
    } catch {
      dropped++;
    }
  }
  pending = kept;
  if (dropped) toast("다른 기기에서 먼저 바뀌어 " + dropped + "개는 반영하지 못했어요.", "error");
  return s;
}

function adopt(version: number, srv: State) {
  meta!.version = version;
  base = srv;
  saveBase();
  const next = pending.length ? replay(srv) : srv;
  meta!.dirty = pending.length > 0;
  saveMeta();
  persist(pruneNotes(next, nowIso()));
}

async function push(): Promise<void> {
  if (!meta || inflight || pending.length === 0) return;
  inflight = true;
  setStatus({ phase: "saving" });
  const m = meta;
  const n = pending.length;
  const snap = state;
  let again = false;
  try {
    const r = await fetch(API + "/api/state", { method: "PUT", headers: headers(), body: JSON.stringify({ base: m.version, state: snap }) });
    if (meta !== m) return; // 그 사이 연결을 끊었거나 다른 가족 기록으로 바꿈
    if (r.status === 200) {
      const { version } = (await r.json()) as { version: number };
      meta.version = version;
      base = snap;
      saveBase();
      pending = pending.slice(n);
      meta.dirty = pending.length > 0;
      saveMeta();
      setStatus({ phase: "ok", at: Date.now() });
      again = pending.length > 0;
    } else if (r.status === 409) {
      const d = (await r.json()) as { version: number; state: unknown };
      const srv = migrate(d.state);
      if (!srv) throw new Error("bad server state");
      adopt(d.version, srv);
      again = pending.length > 0;
    } else if (r.status === 401 || r.status === 404) {
      setStatus({ phase: "error", msg: "가족 기록 열쇠가 맞지 않아요. 설정 → 가족에서 다시 연결해 주세요." });
    } else throw new Error("HTTP " + r.status);
  } catch {
    if (meta === m) {
      setStatus({ phase: "offline" });
      clearTimeout(retry);
      retry = setTimeout(push, 8000);
    }
  } finally {
    inflight = false;
  }
  if (again) await push();
}

/** 다른 기기가 바꾼 것을 받아 온다. 이 기기에 올리지 않은 것이 있으면 올리기(push)가 합쳐 준다. */
export async function pull(): Promise<void> {
  if (!meta) return;
  if (pending.length) return push();
  if (inflight) return;
  const started = epoch;
  const m = meta;
  try {
    const r = await fetch(API + "/api/state?since=" + m.version, { headers: headers(), cache: "no-store" });
    if (r.status === 204) return setStatus({ phase: "ok", at: Date.now() });
    if (r.status === 401 || r.status === 404) return setStatus({ phase: "error", msg: "가족 기록 열쇠가 맞지 않아요. 설정 → 가족에서 다시 연결해 주세요." });
    if (!r.ok) throw new Error("HTTP " + r.status);
    const d = (await r.json()) as { version: number; state: unknown };
    const srv = migrate(d.state);
    if (!srv) throw new Error("bad server state");
    if (epoch !== started || pending.length || inflight || meta !== m) return; // 그 사이 이 기기에서 바뀜 → 다음 차례에
    adopt(d.version, srv);
    setStatus({ phase: "ok", at: Date.now() });
  } catch {
    if (meta === m) setStatus({ phase: "offline" });
  }
}

class SyncError extends RuleError {}

/** 이 기기의 기록으로 가족 기록을 만든다. 열쇠는 이때 한 번만 받는다. */
export async function createFamily() {
  let r: Response;
  try {
    r = await fetch(API + "/api/family", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ state }) });
  } catch {
    throw new SyncError("가족 기록 서버에 연결하지 못했어요. 인터넷 연결을 확인해 주세요.");
  }
  if (r.status === 409) throw new SyncError("이미 가족 기록이 있어요. 먼저 만든 휴대폰의 설정 → 가족에서 QR을 찍어 연결해 주세요.");
  if (!r.ok) throw new SyncError("가족 기록을 만들지 못했어요(" + r.status + ").");
  const d = (await r.json()) as { key: string; version: number };
  meta = { key: d.key, version: d.version, dirty: false };
  base = state;
  pending = [];
  saveMeta();
  saveBase();
  setStatus({ phase: "ok", at: Date.now() });
}

/** 연결 주소(…#join=열쇠)나 열쇠만 받아 가족 기록으로 바꾼다. 지금 기록은 한 벌 남긴다. */
export async function joinFamily(input: string) {
  const key = (input.match(/join=([A-Za-z0-9_-]+)/)?.[1] ?? input).trim();
  if (!/^[A-Za-z0-9_-]{30,}$/.test(key)) throw new SyncError("연결 주소가 아니에요. 다른 휴대폰에서 '연결 주소 복사'로 받은 주소를 붙여 넣어 주세요.");
  let r: Response;
  try {
    r = await fetch(API + "/api/state", { headers: { authorization: "Bearer " + key }, cache: "no-store" });
  } catch {
    throw new SyncError("가족 기록 서버에 연결하지 못했어요. 인터넷 연결을 확인해 주세요.");
  }
  if (r.status === 401 || r.status === 404) throw new SyncError("열쇠가 맞지 않아요. 다른 휴대폰에서 QR을 다시 띄워 주세요.");
  if (!r.ok) throw new SyncError("가족 기록을 받지 못했어요(" + r.status + ").");
  const d = (await r.json()) as { version: number; state: unknown };
  const srv = migrate(d.state);
  if (!srv) throw new SyncError("가족 기록을 읽지 못했어요.");
  keepCopy("join");
  meta = { key, version: d.version, dirty: false };
  base = srv;
  pending = [];
  saveMeta();
  saveBase();
  persist(pruneNotes(srv, nowIso()));
  setStatus({ phase: "ok", at: Date.now() });
}

/** 이 기기만 가족 기록에서 뺀다. 이 기기에는 지금 기록이 그대로 남는다. */
export function leaveFamily() {
  meta = null;
  base = null;
  pending = [];
  clearTimeout(retry);
  saveMeta();
  saveBase();
  setStatus({ phase: "off" });
}

/** 다른 휴대폰에 보여 줄 연결 주소(열쇠는 # 뒤에 있어 어느 서버에도 보내지지 않는다). */
export const joinLink = () => (meta ? location.origin + location.pathname + "#join=" + meta.key : "");

export async function listBackups() {
  if (!meta) return [];
  const r = await fetch(API + "/api/backups", { headers: headers(), cache: "no-store" });
  if (!r.ok) throw new SyncError("서버 백업 목록을 받지 못했어요.");
  return ((await r.json()) as { backups: { day: string; version: number }[] }).backups;
}

export async function downloadBackup(day: string) {
  const r = await fetch(API + "/api/backup?day=" + encodeURIComponent(day), { headers: headers(), cache: "no-store" });
  if (!r.ok) throw new SyncError("그날 백업을 받지 못했어요.");
  const blob = new Blob([await r.text()], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "growbook-server-" + day + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// 열려 있는 동안 몇 초마다, 다시 보일 때, 인터넷이 다시 될 때 받아 온다.
if (typeof window !== "undefined") {
  const visible = () => document.visibilityState === "visible";
  setInterval(() => visible() && pull(), POLL_MS);
  document.addEventListener("visibilitychange", () => visible() && pull());
  addEventListener("online", () => pull());
  addEventListener("focus", () => pull());
  if (meta) setTimeout(pull, 0);
}
