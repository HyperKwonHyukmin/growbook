// 휴대폰 크기 화면 확인: 예시 기록을 넣고 주요 화면을 캡처, 가로 넘침·콘솔 오류를 보고한다.
// 실행: (npm run dev 를 켠 뒤) node scripts/shots.mjs [주소] [저장 폴더]
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { KEY, sample } from "./fixture.mjs";

const URL = process.argv[2] ?? "http://127.0.0.1:5180/";
const OUT = process.argv[3] ?? ".cache/shots";
mkdirSync(OUT, { recursive: true });
// 오늘 아침 8시 30분(한국 시간)으로 고정: 아침 판이 맨 위에 오는 화면을 늘 같은 모습으로 찍는다.
const d = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date());
const NOW = Date.parse(d + "T08:30:00+09:00");
const sizes = [[360, 800], [390, 844], [430, 932]];
const pages = [["kid-today", ""], ["kid-reward", "#reward"], ["kid-friend", "#friend"], ["parent-stars", "#parent/stars"], ["parent-reward", "#parent/reward"], ["parent-records", "#parent/records"], ["parent-settings", "#parent/settings"]];
const browser = await chromium.launch({ channel: "chrome" });
let artFails = 0;
const problems = [];

async function open(w, h, state) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: "ko-KR", timezoneId: "Asia/Seoul" });
  await ctx.clock.setFixedTime(new Date(NOW));
  await ctx.addInitScript(([k, s]) => { if (!sessionStorage.getItem("seeded")) { if (s) localStorage.setItem(k, s); sessionStorage.setItem("seeded", "1"); } }, [KEY, state]);
  const page = await ctx.newPage();
  page.on("console", (m) => {
    if (m.type() !== "error") return;
    // 포켓몬 그림 서버(남의 서버)가 연결을 끊은 것은 화면 문제가 아니다. 따로 세어 알린다.
    if (/raw\.githubusercontent\.com/.test(m.location().url)) artFails++;
    else problems.push(w + "px console: " + m.text());
  });
  page.on("pageerror", (e) => problems.push(w + "px pageerror: " + e.message));
  const check = async (name, full = true) => {
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(900);
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    if (over > 0) problems.push(w + "px " + name + ": 가로 넘침 " + over + "px");
    // 긴 화면은 창을 문서 높이만큼 늘려 찍는다(아래 고정 메뉴가 화면 중간에 찍히지 않게).
    const docH = full ? await page.evaluate(() => document.documentElement.scrollHeight) : h;
    if (docH > h) await page.setViewportSize({ width: w, height: docH });
    await page.screenshot({ path: OUT + "/" + w + "-" + name + ".png" });
    if (docH > h) await page.setViewportSize({ width: w, height: h });
  };
  return { ctx, page, check };
}

for (const [w, h] of sizes) {
  const { ctx, page, check } = await open(w, h, JSON.stringify(sample(NOW)));
  for (const [name, hash] of pages) {
    await page.goto(URL + hash, { waitUntil: "networkidle" });
    await check(name);
  }
  if (w === 390) {
    await page.goto(URL, { waitUntil: "networkidle" });
    await check("kid-today-top", false);
    await page.goto(URL + "#parent/stars", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: "벌점", exact: true }).click();
    await check("parent-penalty");
    await page.getByRole("button", { name: /때리기/ }).click();
    await check("sheet-penalty", false);
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "직접 적어서 주기" }).click();
    await check("sheet-custom", false);
    await page.keyboard.press("Escape");
    await page.goto(URL + "#parent/records", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: "이번 주" }).click();
    await check("parent-week");
    await page.goto(URL + "#parent/settings", { waitUntil: "networkidle" });
    for (const sec of ["습관", "칭찬", "벌점", "보상", "약속", "백업"]) {
      await page.locator(".chips").getByRole("button", { name: sec, exact: true }).click();
      await check("settings-" + sec);
    }
    await page.locator(".chips").getByRole("button", { name: "습관", exact: true }).click();
    await page.getByRole("button", { name: /양치하기/ }).first().click();
    await check("sheet-habit", false);
  }
  await ctx.close();
}

// 처음 여는 안내(기록 없이)
{
  const { ctx, page, check } = await open(390, 844, null);
  await page.goto(URL, { waitUntil: "networkidle" });
  await check("onboard-1", false);
  await page.getByLabel("아이 이름").fill("하늘");
  await page.getByRole("button", { name: "다음" }).click();
  await check("onboard-2");
  await page.getByRole("button", { name: "피츄" }).click();
  await page.getByRole("button", { name: /알 받기/ }).click();
  await check("onboard-3", false);
  await page.getByRole("button", { name: "비밀번호 없이 시작하기" }).click();
  await check("kid-first-day", false);
  await ctx.close();
}
await browser.close();
console.log(problems.length ? problems.join("\n") : "문제 없음");
if (artFails) console.log("참고: 그림 서버 연결 실패 " + artFails + "번");
