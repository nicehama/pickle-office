import puppeteer from "puppeteer-core";
import chromium from "@sparticuz/chromium";
import fs from "fs";

process.env.TMPDIR = "/workspace/.tools/tmp";
const BASE = "http://127.0.0.1:3300";
const OUT = "/workspace/work/pickle-office/verify-crm";
fs.mkdirSync(OUT, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await puppeteer.launch({
  args: [...chromium.args, "--no-sandbox", "--font-render-hinting=none", "--lang=ko-KR"],
  executablePath: await chromium.executablePath(),
  headless: true,
  defaultViewport: null,
});

const requests = [];
const track = (page) => page.on("request", (r) => {
  const u = r.url();
  if (u.includes("/api/")) requests.push({ method: r.method(), url: u.replace(BASE, "") });
});

async function clickText(page, selector, text, root = "document") {
  const ok = await page.evaluate(
    (sel, t, rootSel) => {
      const scope = rootSel === "document" ? document : document.querySelector(rootSel);
      if (!scope) return "no-root";
      const el = [...scope.querySelectorAll(sel)].find((x) => (x.innerText || "").replace(/\s+/g, " ").trim().includes(t));
      if (!el) return false;
      el.scrollIntoView({ block: "center" });
      el.click();
      return true;
    },
    selector,
    text,
    root,
  );
  await wait(400);
  return ok;
}

async function shot(page, name) {
  await page.screenshot({ path: `${OUT}/${name}.png` });
  console.log("shot", name);
}

async function gotoCrm(page) {
  await clickText(page, "nav button", "경영·세무");
  await wait(600);
  await clickText(page, "button", "고객·수주 CRM");
  await wait(500);
  await page.evaluate(() => document.documentElement.style.scrollBehavior = "auto");
}

const health = await (await fetch(`${BASE}/api/health`)).json();
console.log("mode", health.mode);

const m = await browser.newPage();
track(m);
await m.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await m.goto(BASE, { waitUntil: "networkidle2", timeout: 90000 });
await wait(1400);
await gotoCrm(m);
await m.evaluate(() => {
  const nav = [...document.querySelectorAll("button")].find((b) => (b.innerText || "").includes("고객·수주 CRM"));
  nav?.scrollIntoView({ block: "start" });
  window.scrollBy(0, -70);
});
await wait(400);
await shot(m, "m1_crm_top");

const gap = await m.evaluate(() => {
  const nav = [...document.querySelectorAll("button")].find((b) => (b.innerText || "").includes("고객·수주 CRM"))?.closest("div");
  const scopeLine = [...document.querySelectorAll("div")].find((d) => (d.innerText || "").trim().startsWith("지금 범위"));
  return {
    navBottom: nav?.getBoundingClientRect().bottom ?? null,
    scopeTop: scopeLine?.getBoundingClientRect().top ?? null,
  };
});
console.log("layout gap", gap);

// open modal and fill
await clickText(m, "button", "견적 문의 등록");
await wait(500);
await shot(m, "m2_modal_top");
await m.type('input[placeholder="예) 판교 IT 기업 A사"]', "테스트빌딩 주식회사");
await m.type('input[placeholder="예) 김담당"]', "홍테스트");
await m.type('input[placeholder="010-0000-0000"]', "010-9999-8888");
await m.evaluate(() => {
  const dlg = document.querySelector('[role="dialog"]');
  dlg?.querySelector('input[placeholder="예) 본관 3~5층"]')?.scrollIntoView({ block: "center" });
});
await wait(300);
await m.type('input[placeholder="예) 본관 3~5층"]', "A동 2~3층");
await m.type('input[placeholder="예) 12"]', "7");
await m.type('input[placeholder="2026-12-15"]').catch(() => {});
await clickText(m, "button", "4way 시스템", '[role="dialog"]');
await m.type('textarea[placeholder="작업 조건·특이사항 (상세 주소 제외)"]', "야간 작업 희망, 주차 등록 필요.").catch(() => {});
const saveRes = await clickText(m, "button", "등록", '[role="dialog"]');
console.log("save click", saveRes);
await wait(800);
const added = await m.evaluate(() => document.body.innerText.includes("테스트빌딩 주식회사"));
console.log("added visible", added);
await shot(m, "m3_added");

// scroll to the new card and advance
await m.evaluate(() => {
  const card = [...document.querySelectorAll("article")].find((c) => (c.innerText || "").includes("테스트빌딩 주식회사"));
  card?.scrollIntoView({ block: "center" });
});
await wait(300);
await shot(m, "m4_new_card");
const advanced = await m.evaluate(() => {
  const card = [...document.querySelectorAll("article")].find((c) => (c.innerText || "").includes("테스트빌딩 주식회사"));
  if (!card) return "no-card";
  const btn = [...card.querySelectorAll("button")].find((b) => (b.innerText || "").replace(/\s/g, "").includes("견적발송→"));
  if (!btn) return "no-button:" + [...card.querySelectorAll("button")].map((b) => b.innerText.trim()).join("|");
  btn.click();
  return "clicked";
});
await wait(700);
console.log("advance", advanced);
await shot(m, "m5_stage_moved");

// reload persistence
await m.reload({ waitUntil: "networkidle2" });
await wait(1200);
await gotoCrm(m);
const persisted = await m.evaluate(() => {
  const card = [...document.querySelectorAll("article")].find((c) => (c.innerText || "").includes("테스트빌딩 주식회사"));
  return card ? card.innerText.replace(/\s+/g, " ").slice(0, 140) : null;
});
console.log("persisted", persisted);

// customer view
await clickText(m, "button", "고객·현장");
await wait(500);
await m.evaluate(() => {
  const el = [...document.querySelectorAll("h3")].find((h) => (h.innerText || "").includes("테스트빌딩"));
  el?.scrollIntoView({ block: "center" });
});
await wait(300);
await shot(m, "m6_customers");

const ls = await m.evaluate(() => {
  const parsed = JSON.parse(localStorage.getItem("pickle-office-biz-v1") || "null");
  const crm = parsed?.state?.crm ?? [];
  return { count: crm.length, stages: crm.map((c) => `${c.org}:${c.stage}`), test: crm.find((c) => c.org.includes("테스트빌딩")) };
});
console.log("localStorage", JSON.stringify(ls).slice(0, 700));

// desktop
const d = await browser.newPage();
track(d);
await d.setViewport({ width: 1440, height: 1000, deviceScaleFactor: 1 });
await d.goto(BASE, { waitUntil: "networkidle2", timeout: 90000 });
await wait(1200);
await gotoCrm(d);
await d.evaluate(() => {
  const nav = [...document.querySelectorAll("button")].find((b) => (b.innerText || "").includes("고객·수주 CRM"));
  nav?.scrollIntoView({ block: "start" });
  window.scrollBy(0, -90);
});
await wait(400);
await shot(d, "d1_crm_top");
await d.evaluate(() => window.scrollBy(0, 700));
await wait(300);
await shot(d, "d2_crm_list");

const apiCalls = requests.filter((r) => !r.url.includes("/api/health"));
const writes = apiCalls.filter((r) => r.method !== "GET");
console.log("api", JSON.stringify(apiCalls));
console.log("non-GET", JSON.stringify(writes));

fs.writeFileSync(`${OUT}/report.json`, JSON.stringify({ health, gap, added, advanced, persisted, ls, apiCalls }, null, 2));
await browser.close();
console.log("DONE");
