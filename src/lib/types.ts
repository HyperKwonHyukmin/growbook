export type Slot = "morning" | "afternoon" | "evening";
export type HabitStatus = "done" | "rest";

export interface Habit {
  id: string;
  name: string;
  slot: Slot;
  pokeId: number; // 이 습관을 맡은 포켓몬(그림만, 별과 무관)
  days: number[]; // 0=일 … 6=토
  graduatedAt?: string; // 졸업한 날(YYYY-MM-DD)
  order: number;
}

export interface HabitLog {
  status: HabitStatus;
  at: string; // ISO(UTC)
}

/** 부모가 정하는 칭찬 항목·벌점 항목. points 는 늘 양수로 적는다. */
export interface StarItem {
  id: string;
  label: string;
  points: number;
}

/** 별 원장. 고치거나 지우지 않고, 되돌릴 때는 반대 거래를 하나 더 쓴다. */
export interface Tx {
  id: string;
  at: string;
  kind: "praise" | "penalty" | "reverse" | "purchase" | "refund";
  amount: number; // 모은 별 변화(+/-)
  xp: number; // 경험치 변화. 칭찬과 그 취소만 바꾼다(벌점·보상은 0)
  label: string;
  note?: string; // 칭찬: 아이에게 전할 한마디 / 벌점: 부모 메모(30일 뒤 지움)
  asked?: number; // 벌점: 항목에 적힌 점수(모은 별이 모자라면 amount 가 더 작다)
  ref?: string; // reverse → 되돌린 거래, purchase/refund → 구매 id
  reversed?: boolean;
}

export interface Rule {
  id: string;
  text: string; // 아이에게 보여 주는 우리 집 약속
}

export interface Reward {
  id: string;
  name: string;
  cost: number;
  icon: string; // ui.tsx 의 REWARD_ICONS 열쇠
}

export interface Purchase {
  id: string;
  rewardId: string;
  name: string; // 바꾼 때의 이름·값을 남겨 설정이 바뀌어도 기록이 그대로
  cost: number;
  icon: string;
  at: string;
  status: "pending" | "given" | "cancelled";
  doneAt?: string;
}

export interface Partner {
  baseId: number; // 처음 고른 포켓몬(진화 첫 모습)
  picks: Record<number, number>; // 갈래 진화에서 고른 것: 진화 전 id → 고른 id
  name?: string; // 별명
  since: string;
}

export interface State {
  version: 2;
  onboarded: boolean;
  childName: string;
  partner: Partner | null;
  goalRewardId: string | null;
  pinHash: string | null;
  habits: Habit[];
  logs: Record<string, HabitLog>; // "YYYY-MM-DD|habitId"
  praiseItems: StarItem[];
  penaltyItems: StarItem[];
  tx: Tx[];
  rules: Rule[];
  rewards: Reward[];
  purchases: Purchase[];
}
