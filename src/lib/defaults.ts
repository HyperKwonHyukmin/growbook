import type { Slot, State } from "./types";

let n = 0;
const id = (p: string) => p + "-" + ++n;
const ALL = [0, 1, 2, 3, 4, 5, 6];
const WEEKDAYS = [1, 2, 3, 4, 5];

// 담당 포켓몬은 그 습관과 어울리는 모습으로 골랐다. 설정에서 바꿀 수 있다.
const habits: [string, Slot, number, number[]?][] = [
  ["일어나기", "morning", 191], // 해너츠: 해
  ["이불 정리하기", "morning", 143], // 잠만보: 침대
  ["세수하기", "morning", 7], // 꼬부기
  ["양치하기", "morning", 258], // 물짱이
  ["옷 갈아입기", "morning", 132], // 메타몽: 변신
  ["외출 준비하기", "morning", 12, WEEKDAYS], // 버터플
  ["외출 후 손 씻기", "afternoon", 134], // 샤미드
  ["가방 정리하기", "afternoon", 115, WEEKDAYS], // 캥카: 주머니
  ["한자 공부하기", "afternoon", 63], // 캐이시
  ["책 읽기", "afternoon", 164], // 야부엉
  ["장난감 정리하기", "afternoon", 66], // 알통몬
  ["목욕하기", "evening", 131], // 라프라스
  ["저녁 양치하기", "evening", 120], // 별가사리
  ["내일 준비하기", "evening", 10, [0, 1, 2, 3, 4]], // 캐터피
  ["잠자리 준비하기", "evening", 39], // 푸린: 자장가
  ["약속한 시간에 잠자기", "evening", 517], // 몽나: 꿈
];

// 아래 세 목록은 예시다. 부모가 설정에서 고치고 지운다.
const praise: [string, number][] = [
  ["스스로 공부 시작하기", 2],
  ["스스로 계획한 일 해내기", 2],
  ["말하기 전에 먼저 준비하기", 2],
  ["어려운 문제에 끝까지 도전하기", 3],
  ["새로운 것에 도전하기", 3],
  ["실패하고 다시 해 보기", 3],
  ["스스로 정한 목표 이루기", 2],
  ["엄마 아빠 일을 먼저 돕기", 2],
  ["다른 사람 배려하기", 2],
  ["친구 도와주기", 2],
  ["특별한 노력", 5],
];

const penalty: [string, number][] = [
  ["영상 시간 넘김", 2],
  ["게임 끝내는 시간 넘김", 2],
  ["때리기", 3],
  ["물건 던지기", 3],
];

const rules = [
  "영상은 약속한 시간만큼만 봐요.",
  "게임은 약속한 때에 끝내요.",
  "화가 나도 때리지 않아요.",
  "물건을 일부러 던지지 않아요.",
  "나쁜 말 대신 내 마음을 말해요.",
  "다른 사람 물건은 물어보고 써요.",
  "밖에서는 엄마 아빠 곁에 있어요.",
];

const rewards: [string, number, string][] = [
  ["먹고 싶은 간식 고르기", 15, "cookie"],
  ["게임 시간 10분 더", 20, "gamepad"],
  ["주말 저녁 메뉴 정하기", 30, "utensils"],
  ["가족 영화 고르기", 30, "film"],
  ["포켓몬 카드 1팩", 50, "cards"],
  ["포켓몬 가오레 한 판", 80, "target"],
  ["몬콜레 사기", 150, "toy"],
  ["특별 장난감", 300, "gift"],
];

export function freshState(): State {
  n = 0;
  return {
    version: 2,
    onboarded: false,
    childName: "",
    partner: null,
    goalRewardId: null,
    pinHash: null,
    habits: habits.map(([name, slot, pokeId, days], i) => ({ id: id("h"), name, slot, pokeId, days: days ?? ALL, order: i })),
    logs: {},
    praiseItems: praise.map(([label, points]) => ({ id: id("p"), label, points })),
    penaltyItems: penalty.map(([label, points]) => ({ id: id("m"), label, points })),
    tx: [],
    rules: rules.map((text) => ({ id: id("r"), text })),
    rewards: rewards.map(([name, cost, icon]) => ({ id: id("w"), name, cost, icon })),
    purchases: [],
  };
}
