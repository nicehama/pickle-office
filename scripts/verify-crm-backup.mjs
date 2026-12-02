import puppeteer from "puppeteer-core";
import chromium from "@sparticuz/chromium";
import fs from "fs";

process.env.TMPDIR = "/workspace/.tools/tmp";
const BASE = "http://127.0.0.1:3300";
const DL = "/workspace/work/pickle-office/verify-crm/downloads";
fs.rmSync(DL, { recursive: true, force: true });
fs.mkdirSync(DL, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await puppeteer.launch({
  args: [...chromium.args, "--no-sandbox", "--font-render-hinting=none"],
  executablePath: await chromium.executablePath(),
  headless: true,
  defaultViewport: null,
});

async function clickText(page, selector, text, root = "document") {
  const ok = await page.evaluate((sel, t, r) => {
    const scope = r === "document" ? document : document.querySelector(r);
    const el = [...(scope?.querySelectorAll(sel) ?? [])].find((x) => (x.innerText || "").includes(t));
    if (!el) return false;
    el.scrollIntoView({ block: "center" });
    el.click();
    return true;
  }, selector, text, root);
  await wait(500);
  return ok;
}

const page = await browser.newPage();
const client = await page.createCDPSession();
await client.send("Browser.setDownloadBehavior", { behavior: "allow", downloadPath: DL, eventsEnabled: true }).catch(async () => {
  await client.send("Page.setDownloadBehavior", { behavior: "allow", downloadPath: DL });
});
await page.setViewport({ width: 1200, height: 1000 });
await page.goto(BASE, { waitUntil: "networkidle2" });
await wait(1200);
await clickText(page, "nav button", "경영·세무");
await clickText(page, "button", "고객·수주 CRM");

await clickText(page, "button", "백업");
await wait(400);
await clickText(page, "button", "JSON 백업 내려받기");
await wait(1500);
const files = fs.readdirSync(DL);
console.log("downloads", files);
let backup = null;
for (const f of files) {
  if (!f.endsWith(".json")) continue;
  const parsed = JSON.parse(fs.readFileSync(`${DL}/${f}`, "utf8"));
  backup = { file: f, hasCrm: Array.isArray(parsed?.data?.crm), crmCount: parsed?.data?.crm?.length, sample: parsed?.data?.crm?.[0]?.org };
}
console.log("backup", JSON.stringify(backup));

// close modal
await page.evaluate(() => {
  const dlg = document.querySelector('[role="dialog"]');
  const btn = [...(dlg?.querySelectorAll("button") ?? [])].find((b) => b.getAttribute("aria-label") === "닫기");
  btn?.click();
});
await wait(500);

// reset samples (two-step)
const before = await page.evaluate(() => document.body.innerText.includes("테스트빌딩"));
await clickText(page, "button", "샘플 초기화");
await clickText(page, "button", "정말 삭제?");
await wait(700);
const after = await page.evaluate(() => ({
  hasTest: document.body.innerText.includes("테스트빌딩"),
  count: JSON.parse(localStorage.getItem("pickle-office-biz-v1") || "{}")?.state?.crm?.length,
  sampleBadges: document.querySelectorAll("article").length,
}));
console.log("reset", { before, after });

await page.screenshot({ path: "/workspace/work/pickle-office/verify-crm/m7_reset.png" });
await browser.close();
console.log("DONE");
