// 가족 기록 확인: 휴대폰 두 대(브라우저 두 개)가 한 기록을 함께 쓰는지.
// 이 스크립트가 로컬 Worker(:8787, 매번 새 가족 이름)를 띄우고, 개발 서버는 :5180 에 떠 있으면 그것을 쓰고 없으면 :5183 에 띄운다. 띄운 것은 끝나면 PID 로 끈다.
// 실행: node scripts/sync-check.mjs
import { spawn, execFileSync } from "node:child_process";
import { chromium } from "playwright";

let APP = "http://127.0.0.1:5183/";
const procs = [];
function start(args, ready) {
  return new Promise((res, rej) => {
    const p = spawn(process.execPath, args, { cwd: process.cwd(), env: { ...process.env, NO_COLOR: "1", FORCE_COLOR: "0" } });
    procs.push(p);
    let out = "";
    const t = setTimeout(() => rej(new Error("시작하지 못함: " + args.join(" ") + "\n" + out.slice(-800))), 60000);
    const on = (b) => {
      out += b;
      if (ready.test(out)) (clearTimeout(t), res(p));
    };
    p.stdout.on("data", on);
    p.stderr.on("data", on);
  });
}
function stopAll() {
  for (const p of procs) {
    try {
      if (process.platform === "win32") execFileSync("taskkill", ["/PID", String(p.pid), "/T", "/F"], { stdio: "ignore" });
      else p.kill();
    } catch {
      /* 이미 꺼짐 */
    }
  }
}

let failed = 0;
const errors = [];
const SHOTS = process.env.SHOTS; // 폴더를 주면 화면을 찍어 둔다
const shot = async (page, name) => SHOTS && page.screenshot({ path: SHOTS + "/" + name + ".png" });
const ok = (cond, msg) => {
  console.log((cond ? "통과 " : "실패 ") + msg);
  if (!cond) failed++;
};

try {
  await start(["node_modules/wrangler/bin/wrangler.js", "dev", "--ip", "127.0.0.1", "--port", "8787", "--var", "DEV:1", "--var", "FAMILY_NAME:check-" + Date.now()], /Ready on/);
  const running = await fetch("http://127.0.0.1:5180/").then((r) => r.ok, () => false);
  if (running) APP = "http://127.0.0.1:5180/";
  else await start(["node_modules/vite/bin/vite.js", "--host", "127.0.0.1", "--port", "5183", "--strictPort"], /Local:/);

  const browser = await chromium.launch({ channel: "chrome" });
  const phone = async () => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: "ko-KR", timezoneId: "Asia/Seoul" });
    const page = await ctx.newPage();
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => m.type() === "error" && !/Failed to load resource|raw\.githubusercontent/.test(m.text()) && errors.push(m.text()));
    return { ctx, page };
  };
  const bal = async (page) => (await page.locator(".p-bal").textContent()).trim();
  const kidStars = async (page) => (await page.locator(".star-num").first().textContent()).trim();
  const settle = async (page) => {
    // 받아 오기를 바로 부른다(실제로는 12초마다, 화면이 다시 보일 때, 인터넷이 다시 될 때)
    await page.evaluate(() => dispatchEvent(new Event("focus")));
    await page.waitForTimeout(700);
  };
  const toParent = async (page) => (await page.getByRole("button", { name: "엄마 아빠" }).click(), await page.waitForTimeout(250));
  const toKid = async (page) => (await page.getByRole("button", { name: "아이 화면으로" }).click(), await page.waitForSelector(".kid-head"));
  const praise = async (page, label) => (await page.locator(".items button", { hasText: label }).click(), await page.waitForTimeout(400));
  const closeCelebrate = async (page) => {
    if (await page.locator(".celebrate").count()) await page.getByRole("button", { name: "와!" }).click();
  };

  // 1) 엄마 휴대폰: 처음 안내 → 가족 기록 만들기 → QR
  const A = await phone();
  await A.page.goto(APP);
  await A.page.getByLabel("아이 이름").fill("하늘");
  await A.page.getByRole("button", { name: "다음" }).click();
  await A.page.getByRole("button", { name: "피츄" }).click();
  await A.page.getByRole("button", { name: /알 받기/ }).click();
  await A.page.getByRole("button", { name: "비밀번호 없이 시작하기" }).click();
  await toParent(A.page);
  await A.page.locator(".p-tabs").getByRole("button", { name: "설정" }).click();
  await A.page.locator(".chips").getByRole("button", { name: "가족", exact: true }).click();
  await shot(A.page, "1-family-off");
  await A.page.getByRole("button", { name: "가족 기록 만들기" }).click();
  await A.page.waitForSelector(".sheet[open] svg.qr");
  await shot(A.page, "2-share-qr");
  ok(await A.page.locator(".sheet[open] svg.qr path").count() === 1, "만들기: 가족 기록을 만들면 연결 QR이 뜬다");
  const key = await A.page.evaluate(() => JSON.parse(localStorage.getItem("growbook-sync")).key);
  await A.page.locator(".sheet[open]").getByRole("button", { name: "닫기" }).click();
  ok(/가족 기록과 맞췄어요/.test(await A.page.locator(".sync-line").textContent()), "만들기: 설정에 '맞췄어요' 상태가 보인다");
  await shot(A.page, "3-family-on");

  // 2) 아빠 휴대폰: QR 주소로 열기 → 연결
  const B = await phone();
  await B.page.goto(APP + "#join=" + key);
  ok(await B.page.getByRole("heading", { name: "가족 칭찬판에 연결할까요?" }).isVisible(), "연결: QR 주소로 열면 연결할지 묻는다");
  await shot(B.page, "4-join-prompt");
  ok(!(await B.page.evaluate(() => location.hash.includes("join"))), "연결: 열쇠는 주소창에서 바로 지운다");
  await B.page.getByRole("button", { name: "연결하기" }).click();
  await B.page.waitForSelector(".kid-head");
  ok(/하늘의 칭찬판/.test(await B.page.locator(".kid-head h1").textContent()), "연결: 처음 안내 없이 같은 칭찬판이 열린다");

  // 3) 엄마가 칭찬 → 아빠 휴대폰에 보인다
  await A.page.locator(".p-tabs").getByRole("button", { name: "별 주기" }).click();
  await praise(A.page, "특별한 노력");
  await closeCelebrate(A.page);
  await A.page.waitForTimeout(600);
  await settle(B.page);
  ok((await kidStars(B.page)) === (await bal(A.page)) && (await bal(A.page)) !== "0", "함께: 엄마가 준 별이 아빠 휴대폰 아이 화면에 보인다 (" + (await bal(A.page)) + ")");

  // 3-1) 서버 백업: 오늘 처음 저장하기 직전 기록이 하루치로 남았다
  await A.page.locator(".p-tabs").getByRole("button", { name: "설정" }).click();
  await A.page.locator(".chips").getByRole("button", { name: "가족", exact: true }).click();
  await A.page.getByRole("button", { name: "백업 목록 보기" }).click();
  await A.page.waitForTimeout(500);
  const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
  ok((await A.page.locator(".rows li").count()) === 1 && (await A.page.locator(".rows li b").textContent()) === today, "백업: 서버 백업 목록에 오늘 것이 하나 있다");
  const dl = A.page.waitForEvent("download");
  await A.page.locator(".rows li button").click();
  ok(/growbook-server-/.test((await dl).suggestedFilename()), "백업: 그날 기록을 파일로 받는다");
  await A.page.locator(".p-tabs").getByRole("button", { name: "별 주기" }).click();

  // 4) 아빠 휴대폰은 인터넷이 끊긴 채 칭찬, 그동안 엄마도 칭찬 → 다시 연결되면 둘 다 남는다
  await toParent(B.page);
  const before = Number(await bal(A.page));
  await B.ctx.setOffline(true);
  await praise(B.page, "스스로 공부 시작하기");
  await closeCelebrate(B.page);
  await B.page.waitForTimeout(600);
  await shot(B.page, "5-offline-note");
  ok(/인터넷 연결을 기다리는 중/.test((await B.page.locator(".sync-note").textContent().catch(() => "")) ?? ""), "끊김: 부모 화면에 '연결을 기다리는 중'이 보인다");
  await praise(A.page, "어려운 문제에 끝까지 도전하기");
  await closeCelebrate(A.page);
  await A.page.waitForTimeout(600);
  await B.ctx.setOffline(false);
  await B.page.evaluate(() => dispatchEvent(new Event("online")));
  await B.page.waitForTimeout(1500);
  await settle(A.page);
  const a1 = Number(await bal(A.page)), b1 = Number(await bal(B.page));
  ok(a1 === b1 && a1 > before + 2, "충돌: 동시에 준 칭찬이 두 휴대폰 모두에 남는다 (" + before + " → 엄마 " + a1 + " / 아빠 " + b1 + ")");

  // 5) 인터넷이 끊긴 채 앱을 닫았다가 다시 열어도, 연결되면 올라간다
  await B.ctx.setOffline(true);
  await praise(B.page, "특별한 노력");
  await closeCelebrate(B.page);
  await B.page.waitForTimeout(400);
  const b2 = Number(await bal(B.page));
  await B.page.reload().catch(() => {});
  await B.ctx.setOffline(false);
  await B.page.reload();
  await B.page.waitForTimeout(1500);
  await settle(A.page);
  ok(Number(await bal(A.page)) === b2, "다시 열기: 끊긴 채 닫았던 칭찬도 연결되면 엄마 휴대폰에 보인다 (" + b2 + ")");

  // 6) 아빠 휴대폰 연결 끊기 → 기록은 남고 더는 함께 바뀌지 않는다
  await B.page.goto(APP + "#parent/settings");
  await B.page.locator(".chips").getByRole("button", { name: "가족", exact: true }).click();
  await B.page.getByRole("button", { name: "이 휴대폰 연결 끊기" }).click();
  await B.page.getByRole("button", { name: /한 번 더 누르면/ }).click();
  await B.page.waitForTimeout(300);
  ok(await B.page.getByRole("button", { name: "가족 기록 만들기" }).isVisible(), "끊기: 연결을 끊으면 다시 처음 상태(만들기·연결)로");
  await B.page.getByRole("button", { name: "가족 기록 만들기" }).click();
  await B.page.waitForTimeout(500);
  ok(/이미 가족 기록이 있어요/.test(await B.page.locator(".toast").textContent()), "끊기: 가족 기록은 하나뿐이라 두 번째로 만들 수 없다");

  ok(errors.length === 0, "페이지 오류 없음 " + errors.join(" | "));
  await browser.close();
} catch (e) {
  failed++;
  console.log("실패 " + (e && e.message ? e.message : e));
} finally {
  stopAll();
}
console.log(failed ? "\n실패 " + failed + "개" : "\n모두 통과");
process.exit(failed ? 1 : 0);
