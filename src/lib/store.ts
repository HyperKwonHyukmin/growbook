// 이 기기의 브라우저 저장소(localStorage)에 모든 기록을 둔다. 나중에 서버 동기화로 바꿀 때 이 파일만 갈아 끼운다.
import { useSyncExternalStore } from "react";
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

export function setState(next: State) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
    saveFailed = false;
  } catch {
    saveFailed = true; // 저장 공간이 꽉 찬 경우. 화면에 알린다
  }
  subs.forEach((f) => f());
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
    setState(next);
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

/** 가져오거나 처음부터 다시 하기 전에 지금 기록을 따로 한 벌 남긴다(growbook-v2-before-import / -before-reset). */
export function keepCopy(tag: "import" | "reset") {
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
