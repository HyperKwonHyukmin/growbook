// 저장은 UTC(ISO), 화면과 '오늘' 판단은 한국 시간.
import type { Slot } from "./types";

const dayFmt = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit" });
const timeFmt = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", hour: "numeric", minute: "2-digit" });
const wdFmt = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Seoul", weekday: "short" });
const hourFmt = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Seoul", hour: "2-digit", hourCycle: "h23" });
const WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const WEEKDAY_KO = ["일", "월", "화", "수", "목", "금", "토"];

export const nowIso = () => new Date().toISOString();
export const dayKey = (d: Date | string = new Date()) => dayFmt.format(typeof d === "string" ? new Date(d) : d);
export const timeText = (iso: string) => timeFmt.format(new Date(iso));
export const weekday = (key: string) => WD.indexOf(wdFmt.format(new Date(key + "T12:00:00+09:00")));

export function addDays(key: string, n: number) {
  const d = new Date(key + "T12:00:00+09:00");
  d.setUTCDate(d.getUTCDate() + n);
  return dayKey(d);
}

export function dayLabel(key: string) {
  const [, m, d] = key.split("-").map(Number);
  return m + "월 " + d + "일 " + WEEKDAY_KO[weekday(key)] + "요일";
}

export function relDay(key: string) {
  const t = dayKey();
  if (key === t) return "오늘";
  if (key === addDays(t, -1)) return "어제";
  return dayLabel(key);
}

export function daysBetween(fromKey: string, toKey: string) {
  return Math.round((Date.parse(toKey + "T12:00:00+09:00") - Date.parse(fromKey + "T12:00:00+09:00")) / 864e5);
}

export const SLOTS: Slot[] = ["morning", "afternoon", "evening"];
export const SLOT_KO: Record<Slot, string> = { morning: "아침", afternoon: "오후", evening: "저녁" };

/** 지금 시간대(한국 시간): 12시 전 아침, 18시 전 오후, 그 뒤 저녁. */
export function slotNow(d: Date = new Date()): Slot {
  const h = Number(hourFmt.format(d));
  return h < 12 ? "morning" : h < 18 ? "afternoon" : "evening";
}
