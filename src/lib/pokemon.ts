import data from "../data/pokemon.json";
import type { Partner } from "./types";

export interface Mon {
  id: number;
  ko: string;
  types: string[];
  from: number | null;
  to?: number[];
  baby?: boolean;
  rare?: boolean;
}

const list = data as Mon[];
const byId = new Map(list.map((m) => [m.id, m]));
export const mon = (id: number) => byId.get(id);
export const monName = (id: number) => byId.get(id)?.ko ?? "#" + id;
export const allMons = list;

// 그림은 PokeAPI 그림 저장소에서 바로 불러온다(이 사이트에 그림 파일을 올리지 않기 위해서).
const ART = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/";
export const artUrl = (id: number, shiny = false) => `${ART}${shiny ? "shiny/" : ""}${id}.png`;

/** 파트너로 고를 수 있는 첫 모습. 아기 포켓몬이 있는 줄을 앞에 둔다(알 → 아기 → … 단계가 길다). */
export const STARTERS = [172, 175, 173, 174, 133, 1, 4, 7, 152, 155, 158];

export type Stage =
  | { kind: "egg" }
  | { kind: "mon"; id: number }
  | { kind: "choose"; from: number; options: number[] } // 갈래 진화: 아이가 고를 차례
  | { kind: "shiny"; id: number };

/** 알 → 진화 순서 → 빛나는 모습. 갈래에서 아직 안 골랐으면 그 자리에 'choose' 를 둔다. */
export function stagesOf(p: Partner): Stage[] {
  const out: Stage[] = [{ kind: "egg" }];
  let cur = p.baseId;
  out.push({ kind: "mon", id: cur });
  for (let guard = 0; guard < 5; guard++) {
    const next = (mon(cur)?.to ?? []).filter((id) => byId.has(id));
    if (next.length === 0) break;
    const picked = next.length === 1 ? next[0] : p.picks[cur];
    if (!picked) {
      out.push({ kind: "choose", from: cur, options: next });
      return out;
    }
    cur = picked;
    out.push({ kind: "mon", id: cur });
  }
  out.push({ kind: "shiny", id: cur });
  return out;
}

/** 단계별로 필요한 누적 경험치. 아이 기준 '몇 주에 한 번' 바뀌는 속도(상점 하루 4~6점 가정). */
export const STAGE_XP = [0, 10, 60, 150, 280, 450];

export function levelOf(xp: number) {
  const level = Math.floor(xp / 10) + 1;
  return { level, into: xp % 10, need: 10 };
}

export interface Growth {
  stages: Stage[];
  index: number; // 지금 단계
  current: Stage;
  next: Stage | null;
  nextAt: number | null; // 다음 단계에 필요한 누적 경험치
  ready: boolean; // 경험치는 찼는데 아이가 갈래를 골라야 함
}

export function growthOf(p: Partner, xp: number): Growth {
  const stages = stagesOf(p);
  let index = 0;
  for (let i = 1; i < stages.length; i++) {
    if (xp >= STAGE_XP[i] && stages[i].kind !== "choose") index = i;
    else break;
  }
  const next = stages[index + 1] ?? null;
  const nextAt = next ? STAGE_XP[index + 1] : null;
  return { stages, index, current: stages[index], next, nextAt, ready: !!next && next.kind === "choose" && xp >= (nextAt ?? Infinity) };
}

export function stageName(s: Stage, nick?: string) {
  if (s.kind === "egg") return "알";
  if (s.kind === "choose") return "???";
  if (s.kind === "shiny") return "빛나는 " + (nick || monName(s.id));
  return nick || monName(s.id);
}
