// 파트너의 말풍선에 들어갈 한 줄. 좋은 일만 말하고, 못 한 일을 세지 않는다.
import { dayKey, SLOT_KO } from "./date";
import type { Growth } from "./pokemon";
import { habitsFor, statusOf } from "./stats";
import type { Slot, State } from "./types";

export interface Say {
  text: string;
  quote?: boolean; // 부모가 칭찬에 붙인 한마디를 그대로 전하는 것
}

/** 알일 때는 파트너가 말하지 않고 화면이 존댓말로 알려 준다. 깨어난 뒤에는 파트너가 친구 말투로 말한다. */
export function sayToday(s: State, day: string, slot: Slot, g: Growth | null, xp: number): Say {
  const egg = g?.current.kind === "egg";
  const left = Math.max(1, (g?.nextAt ?? 0) - xp);
  const todays = s.tx.filter((t) => t.kind === "praise" && !t.reversed && dayKey(t.at) === day);
  const last = todays[todays.length - 1];
  if (last?.note) return { text: (egg ? "엄마 아빠의 말이에요. “" : "엄마 아빠가 전해 달래! “") + last.note + "”", quote: true };
  if (g?.ready) return { text: "내가 어떤 모습으로 자랄지 골라 줘!" };
  if (last) return { text: egg ? "별 " + last.amount + "개를 받았어요! " + left + "개만 더 받으면 알이 깨어나요." : "‘" + last.label + "’ 별 " + last.amount + "개 받았어!" };

  const list = habitsFor(s, day).filter((h) => h.slot === slot);
  const done = list.filter((h) => statusOf(s, day, h.id) === "done").length;
  const next = list.find((h) => statusOf(s, day, h.id) === null);
  if (egg) {
    if (!done) return { text: "알이 꿈틀거려요. 칭찬 별 " + left + "개를 받으면 깨어나요." };
    return { text: next ? "스티커 " + done + "개를 붙였어요! 다음은 " + next.name + "." : SLOT_KO[slot] + " 일을 다 했어요! 알이 기뻐서 꿈틀거려요." };
  }
  if (list.length === 0) return { text: "지금은 할 일이 없어. 같이 놀자!" };
  if (!next) return { text: done ? SLOT_KO[slot] + " 일을 다 했어! 최고야!" : "오늘은 푹 쉬는 날이야." };
  if (done) return { text: "스티커 " + done + "개 붙였어! 다음은 " + next.name + "." };
  return { text: "먼저 " + next.name + "부터 해 볼까?" };
}
