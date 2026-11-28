import asyncio, os, json
from playwright.async_api import async_playwright

BASE = os.environ.get("BASE", "http://127.0.0.1:3311")
TABS = ["오피스 맵", "회의실", "작업실", "비서현황", "AI한도", "메모"]


async def run():
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        for width in (390, 1440):
            page = await browser.new_page(viewport={"width": width, "height": 900})
            await page.goto(BASE, wait_until="networkidle")
            for tab in TABS:
                await page.get_by_role("button", name=tab).first.click()
                await page.wait_for_timeout(350)
                info = await page.evaluate(
                    """() => {
                      const d = document.documentElement;
                      const over = [];
                      document.querySelectorAll('*').forEach((el) => {
                        const r = el.getBoundingClientRect();
                        if (r.right > window.innerWidth + 1 && r.width > 20) {
                          over.push({ tag: el.tagName, cls: (el.className||'').toString().slice(0,70), right: Math.round(r.right), w: Math.round(r.width) });
                        }
                      });
                      return { scrollW: d.scrollWidth, inner: window.innerWidth, over: over.slice(0, 6) };
                    }"""
                )
                print(width, tab, json.dumps(info, ensure_ascii=False))
            await page.close()
        await browser.close()


asyncio.run(run())
