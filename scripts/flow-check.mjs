// 실제 브라우저로 주요 흐름을 끝까지 눌러 본다. (npm run dev 를 켠 뒤) node scripts/flow-check.mjs [주소] [저장 폴더]
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { freshState } from "../src/lib/defaults.ts";
import { praise, setHabit } from "../src/lib/logic.ts";
import { addDays, dayKey } from "../src/lib/date.ts";
import { KEY } from "./fixture.mjs";

const URL = process.argv[2] ?? "http://127.0.0.1:5180/";
const OUT = process.argv[3] ?? ".cache/shots";
mkdirSync(OUT, { recursive: true });
const d0 = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date());
const NOW = Date.parse(d0 + "T08:30:00+09:00");
let artFails = 0;
const log = [];
const ok = (c, m) => log.push((c ? "통과 " : "실패 ") + m);
const browser = await chromium.launch({ channel: "chrome" });
const ago = (ms) => new Date(NOW - ms).toISOString();
const base = (over = {}) => ({ ...freshState(), onboarded: true, childName: "하늘", partner: { baseId: 172, picks: {}, since: ago(5 * 864e5) }, ...over });
const pinHash = async (pin) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode("growbook:" + pin)))].map((b) => b.toString(16).padStart(2, "0")).join("");

async function withState(name, s, fn) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: "ko-KR", timezoneId: "Asia/Seoul" });
  await ctx.clock.setFixedTime(new Date(NOW));
  await ctx.addInitScript(([k, v]) => { if (!sessionStorage.getItem("seeded")) { if (v) localStorage.setItem(k, v); sessionStorage.setItem("seeded", "1"); } }, [KEY, s ? JSON.stringify(s) : null]);
  const page = await ctx.newPage();
  const errs = [];
  page.on("pageerror", (e) => errs.push(e.message));
  page.on("console", (m) => {
    if (m.type() !== "error") return;
    // 포켓몬 그림 서버(남의 서버)가 연결을 끊은 것은 앱 오류가 아니다. 따로 세어 끝에 알린다.
    if (/raw\.githubusercontent\.com/.test(m.location().url)) artFails++;
    else errs.push(m.text());
  });
  await page.goto(URL, { waitUntil: "networkidle" });
  try {
    await fn(page);
  } catch (e) {
    ok(false, name + ": 중간에 멈춤 · " + String(e.message).split("\n")[0]);
    await page.screenshot({ path: OUT + "/flow-fail-" + name + ".png" });
  }
  ok(errs.length === 0, name + ": 페이지 오류 없음 " + errs.join(" | "));
  await ctx.close();
}
const stars = (page) => page.locator(".star-num").textContent();
const toParent = async (page) => { await page.getByRole("button", { name: "엄마 아빠" }).click(); await page.waitForTimeout(250); };
const toKid = async (page) => { await page.getByRole("button", { name: "아이 화면으로" }).click(); await page.waitForSelector(".kid-head"); };
const kidTab = async (page, name) => { await page.locator(".kid-tabs").getByRole("button", { name, exact: true }).click(); await page.waitForTimeout(250); };

// 1) 처음 여는 안내: 이름 → 첫 친구 → 비밀번호 → 알이 놓인 첫 화면
await withState("처음", null, async (page) => {
  await page.getByLabel("아이 이름").fill("하늘");
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "피츄" }).click();
  await page.getByRole("button", { name: /알 받기/ }).click();
  await page.getByLabel("비밀번호 네 자리").fill("1234");
  await page.keyboard.press("Enter");
  await page.waitForSelector(".kid-head");
  ok(/하늘의 칭찬판/.test(await page.locator(".kid-head h1").textContent()), "처음: 이름이 들어간 칭찬판으로 시작");
  ok(/알이 꿈틀/.test(await page.locator(".bubble").textContent()), "처음: 알 상태의 말풍선");
  ok((await page.locator(".buddy .egg").count()) === 1, "처음: 파트너가 알로 보임");
  await page.reload({ waitUntil: "networkidle" });
  ok(await page.locator(".kid-head").isVisible(), "처음: 새로고침해도 안내를 다시 묻지 않음");
  // 방금 비밀번호를 정했으니 바로 들어가진다. 칭찬 5+3+2 = 10 으로 알이 깨어난다.
  await toParent(page);
  await page.waitForSelector(".p-top");
  for (const l of ["특별한 노력", "어려운 문제에 끝까지 도전하기", "스스로 공부 시작하기"]) await page.locator(".items button", { hasText: l }).click();
  await page.waitForSelector(".celebrate");
  ok(/알에서 피츄가 나왔어요/.test(await page.locator(".celebrate").textContent()), "처음: 칭찬 별 10개로 알에서 피츄가 나옴");
  await page.waitForTimeout(900);
  await page.screenshot({ path: OUT + "/flow-hatch.png" });
  await page.getByRole("button", { name: "와!" }).click();
  await toKid(page);
  ok(/별 2개 받았어!/.test(await page.locator(".bubble").textContent()), "처음: 깨어난 파트너가 친구 말투로 말함");
});

// 2) 습관: 누르면 스티커, 다시 누르면 되돌림, 길게 누르면 쉬기
await withState("습관", base(), async (page) => {
  const cell = page.getByRole("button", { name: /^일어나기/ });
  const count = page.locator(".board.is-now .count");
  ok((await count.textContent()).replace(/\s/g, "") === "0/5", "습관: 처음은 0 / 5 (토요일이라 평일 습관 빠짐) → " + (await count.textContent()));
  await cell.click();
  ok((await cell.getAttribute("aria-pressed")) === "true" && (await cell.locator(".is-sticker").count()) === 1, "습관: 누르면 스티커가 붙음");
  ok(/스티커 1개/.test(await page.locator(".bubble").textContent()), "습관: 파트너가 반응하는 말");
  ok((await stars(page)) === "0", "습관: 별은 그대로(습관은 별과 무관)");
  await page.screenshot({ path: OUT + "/flow-habit.png" });
  await cell.click();
  ok((await cell.getAttribute("aria-pressed")) === "false", "습관: 다시 누르면 되돌림");
  await page.getByRole("button", { name: /^양치하기/ }).click({ delay: 800 });
  await page.getByRole("button", { name: "오늘은 쉬기" }).click();
  ok((await count.textContent()).replace(/\s/g, "") === "0/4" && (await page.locator(".cell.is-rest").count()) === 1, "습관: 길게 눌러 쉬면 해야 할 일에서 빠짐");
  await page.reload({ waitUntil: "networkidle" });
  ok((await page.locator(".cell.is-rest").count()) === 1, "습관: 새로고침해도 유지");
});

// 3) 부모 영역 잠금: 틀린 번호, 주소로 바로 들어가기, 맞는 번호, 5분 안 다시 들어가기
await withState("잠금", base({ pinHash: await pinHash("1234") }), async (page) => {
  await toParent(page);
  await page.getByLabel("비밀번호 네 자리").fill("0000");
  await page.waitForTimeout(300);
  ok(await page.getByRole("alert").isVisible() && (await page.locator(".p-top").count()) === 0, "잠금: 틀린 번호는 못 들어가고 이유를 알려 줌");
  await page.keyboard.press("Escape");
  await page.goto(URL + "#parent/settings");
  await page.waitForTimeout(300);
  ok((await page.locator(".p-top").count()) === 0 && (await page.locator(".kid-head").isVisible()), "잠금: 주소에 #parent/settings 를 쳐도 아이 화면");
  await toParent(page);
  await page.getByLabel("비밀번호 네 자리").fill("1234");
  await page.waitForSelector(".p-top");
  ok(true, "잠금: 맞는 번호로 들어감");
  await toKid(page);
  await toParent(page);
  await page.waitForSelector(".p-top", { timeout: 2000 });
  ok(true, "잠금: 나갔다가 바로 다시 들어갈 때는 묻지 않음");
});

// 4) 칭찬(한마디 포함) → 아이 화면 말풍선 → 진화 축하 → 실행 취소
let s = base();
s = praise(s, ago(864e5), "특별한 노력", 50).state;
s = praise(s, ago(864e5 - 5000), "스스로 공부 시작하기", 8).state;
await withState("칭찬", s, async (page) => {
  ok((await stars(page)) === "58", "칭찬: 시작 별 58개");
  await toParent(page);
  await page.getByPlaceholder("파트너가 아이에게 전해요").fill("끝까지 해내서 멋졌어");
  await page.getByRole("button", { name: /새로운 것에 도전하기/ }).click();
  await page.waitForSelector(".celebrate");
  ok(/피카츄로 자랐어요/.test(await page.locator(".celebrate").textContent()), "칭찬: 별 3개로 60을 넘어 피카츄로 자람");
  await page.waitForTimeout(900);
  await page.screenshot({ path: OUT + "/flow-evolve.png" });
  await page.getByRole("button", { name: "와!" }).click();
  ok(/별 3개를 줬어요/.test(await page.locator(".toast").textContent()), "칭찬: 준 것을 알려 주고 실행 취소가 보임");
  await toKid(page);
  ok((await stars(page)) === "61", "칭찬: 아이 화면 별 61개");
  ok(/끝까지 해내서 멋졌어/.test(await page.locator(".bubble").textContent()) && /엄마 아빠가 전해 달래/.test(await page.locator(".bubble").textContent()), "칭찬: 한마디를 파트너가 전함");
  await toParent(page);
  await page.getByRole("button", { name: "새로운 것에 도전하기 취소" }).click();
  await toKid(page);
  ok((await stars(page)) === "58", "칭찬: 취소하면 별 58개로 돌아감");
  await kidTab(page, "내 친구");
  ok(/피츄/.test(await page.locator(".friend-hero h2").textContent()), "칭찬: 취소하면 피츄로 돌아감");
});

// 5) 벌점: 확인 한 번, 별만 줄고 파트너는 그대로, 0 아래로 안 내려감, 아이 화면에 내역 없음
s = base();
s = praise(s, ago(864e5), "특별한 노력", 12).state;
await withState("벌점", s, async (page) => {
  await kidTab(page, "내 친구");
  const before = await page.locator(".friend-hero h2").textContent();
  await toParent(page);
  await page.getByRole("button", { name: "벌점", exact: true }).click();
  await page.getByRole("button", { name: /때리기/ }).click();
  ok(/별 3개를 뺄까요/.test(await page.locator(".sheet[open] h2").textContent()), "벌점: 빼기 전에 한 번 묻는다");
  await page.getByPlaceholder("어떤 일이었나요?").fill("동생을 밀침");
  await page.keyboard.press("Enter");
  ok(/별 3개를 뺐어요/.test(await page.locator(".toast").textContent()), "벌점: 결과와 실행 취소를 보여 줌");
  ok((await page.locator(".p-bal").textContent()).trim() === "9", "벌점: 모은 별 12 → 9");
  // 직접 적어서 10점: 모은 별이 9개라 9개만 빠진다
  const direct = async (label, plus) => {
    await page.getByRole("button", { name: "직접 적어서 주기" }).click();
    await page.locator(".sheet[open] input").first().fill(label);
    for (let i = 0; i < plus; i++) await page.getByRole("button", { name: "하나 늘리기" }).click();
    await page.locator(".sheet[open] .btn.navy").click();
    await page.waitForSelector(".sheet[open] .ask-label");
  };
  await direct("약속 어김", 8);
  ok(/9개만 빠져요/.test(await page.locator(".sheet[open]").textContent()), "벌점: 별이 모자라면 있는 만큼만 빠진다고 미리 알려 줌");
  await page.locator(".sheet[open] .btn.navy").click();
  ok((await page.locator(".p-bal").textContent()).trim() === "0", "벌점: 10점을 줘도 0에서 멈춤");
  await direct("한 번 더", 0);
  ok(/기록만 남아요/.test(await page.locator(".sheet[open]").textContent()), "벌점: 별이 없으면 기록만 남는다고 미리 알려 줌");
  await page.locator(".sheet[open] .btn.navy").click();
  ok((await page.locator(".p-bal").textContent()).trim() === "0" && /기록만 남겼어요/.test(await page.locator(".toast").textContent()), "벌점: 별이 없으면 0 그대로, 기록만 남김");
  await page.screenshot({ path: OUT + "/flow-penalty.png", fullPage: true });
  await toKid(page);
  const kidText = await page.locator(".kid").textContent();
  ok(!/때리기|벌점|동생을 밀침/.test(kidText), "벌점: 아이 화면(오늘)에 내역이 없음");
  await kidTab(page, "내 친구");
  ok((await page.locator(".friend-hero h2").textContent()) === before, "벌점: 파트너는 그대로 (" + before + ")");
  ok(!/때리기|벌점/.test(await page.locator(".kid").textContent()), "벌점: 아이 화면(내 친구)에 내역이 없음");
});

// 6) 보상: 아이가 목표 고르기 → 부모가 바꿔 주기 → 곧 받을 거예요 → 줬어요
s = base();
s = praise(s, ago(864e5), "특별한 노력", 40).state;
await withState("보상", s, async (page) => {
  await kidTab(page, "보상");
  await page.getByRole("button", { name: /게임 시간 10분 더/ }).click();
  ok(/내 목표/.test(await page.locator(".board.goal").textContent()) && /별이 다 모였어요/.test(await page.locator(".board.goal").textContent()), "보상: 아이가 목표를 고름");
  await toParent(page);
  await page.locator(".p-tabs").getByRole("button", { name: "보상" }).click();
  await page.locator(".rewards-p li", { hasText: "게임 시간 10분 더" }).getByRole("button", { name: "바꿔 주기" }).click();
  ok((await page.locator(".p-bal").textContent()).trim() === "20", "보상: 별 40 → 20");
  ok(await page.locator(".rewards-p li", { hasText: "포켓몬 카드 1팩" }).getByRole("button").isDisabled(), "보상: 별이 모자란 보상은 누를 수 없음");
  await toKid(page);
  await kidTab(page, "보상");
  ok(/곧 받을 거예요/.test(await page.locator(".kid").textContent()), "보상: 아이 화면에 '곧 받을 거예요'");
  await toParent(page);
  await page.locator(".p-tabs").getByRole("button", { name: "보상" }).click();
  await page.getByRole("button", { name: "줬어요" }).click();
  ok((await page.locator(".pending").count()) === 0 && /최근에 준 보상/.test(await page.locator(".p-main").textContent()), "보상: 줬어요를 누르면 준 보상으로 옮겨짐");
});

// 7) 갈래 진화: 이브이는 아이가 고른다
s = base({ partner: { baseId: 133, picks: {}, since: ago(864e5) } });
s = praise(s, ago(864e5), "특별한 노력", 50).state;
s = praise(s, ago(864e5 - 5000), "새로운 것에 도전하기", 20).state;
await withState("갈래", s, async (page) => {
  ok(/골라 줘/.test(await page.locator(".bubble").textContent()), "갈래: 파트너가 골라 달라고 말함");
  await kidTab(page, "내 친구");
  ok((await page.locator(".choose-grid button").count()) === 8, "갈래: 이브이 갈래 8개");
  await page.locator(".choose-grid button", { hasText: "님피아" }).click();
  await page.waitForSelector(".celebrate");
  ok(/님피아로 자랐어요/.test(await page.locator(".celebrate").textContent()), "갈래: 고른 모습으로 자람");
  await page.getByRole("button", { name: "와!" }).click();
  ok(/님피아/.test(await page.locator(".friend-hero h2").textContent()), "갈래: 내 친구가 님피아");
});

// 8) 졸업: 2주 동안 꾸준히 → 부모 기록의 추천 → 졸업장
s = base();
const today = dayKey(new Date(NOW));
for (let i = 1; i <= 14; i++) s = setHabit(s, ago(i * 864e5), addDays(today, -i), s.habits[2].id, "done");
await withState("졸업", s, async (page) => {
  await toParent(page);
  await page.locator(".p-tabs").getByRole("button", { name: "기록" }).click();
  await page.getByRole("button", { name: "이번 주" }).click();
  await page.getByRole("button", { name: "졸업장 주기" }).click();
  await toKid(page);
  ok((await page.getByRole("button", { name: /^세수하기/ }).count()) === 0, "졸업: 졸업한 습관은 오늘 판에서 빠짐");
  await kidTab(page, "내 친구");
  ok(/세수하기/.test(await page.locator(".diplomas").textContent()), "졸업: 내 친구에 졸업장");
  await page.screenshot({ path: OUT + "/flow-diploma.png", fullPage: true });
});

// 9) 설정: 칭찬 항목·벌점 항목을 부모가 직접 넣는다(Enter 로 저장)
await withState("항목", base(), async (page) => {
  await toParent(page);
  await page.locator(".p-tabs").getByRole("button", { name: "설정" }).click();
  await page.locator(".chips").getByRole("button", { name: "칭찬", exact: true }).click();
  await page.getByRole("button", { name: "칭찬 항목 추가" }).click();
  await page.locator(".sheet[open] input").first().fill("동생 책 읽어 주기");
  await page.getByRole("button", { name: "하나 늘리기" }).click();
  await page.locator(".sheet[open] input").first().press("Enter");
  ok(/동생 책 읽어 주기/.test(await page.locator(".rows").textContent()), "항목: 칭찬 항목 추가(Enter 로 저장)");
  await page.locator(".chips").getByRole("button", { name: "벌점", exact: true }).click();
  await page.getByRole("button", { name: "벌점 항목 추가" }).click();
  await page.locator(".sheet[open] input").first().fill("식탁에서 장난치기");
  await page.locator(".sheet[open] .btn.navy").click();
  ok(/식탁에서 장난치기/.test(await page.locator(".rows").textContent()), "항목: 벌점 항목 추가");
  await page.locator(".p-tabs").getByRole("button", { name: "별 주기" }).click();
  await page.getByRole("button", { name: /동생 책 읽어 주기/ }).click();
  ok((await page.locator(".p-bal").textContent()).trim() === "3", "항목: 새 칭찬 항목으로 별 3개 줌");
  await page.getByRole("button", { name: "벌점", exact: true }).click();
  ok(/식탁에서 장난치기/.test(await page.locator(".items").textContent()), "항목: 새 벌점 항목이 별 주기 화면에 보임");
  await page.getByRole("button", { name: /식탁에서 장난치기/ }).click();
  await page.locator(".sheet[open] .btn.navy").click();
  ok((await page.locator(".p-bal").textContent()).trim() === "1", "항목: 새 벌점 항목으로 별 2개 빠짐");
});

await browser.close();
console.log(log.join("\n"));
if (artFails) console.log("참고: 그림 서버 연결 실패 " + artFails + "번(앱은 한 번 다시 받아 보고, 안 되면 이름 첫 글자로 대신 보여 준다)");
const failed = log.filter((l) => l.startsWith("실패"));
console.log("\n" + (failed.length ? "실패 " + failed.length + "개" : "모두 통과 (" + log.length + "개)"));
