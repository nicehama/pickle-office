import asyncio, os
from playwright.async_api import async_playwright

BASE = os.environ.get("BASE", "http://127.0.0.1:3311")
OUT = os.environ.get("OUT", "/workspace/downloads/2026-11-29/preview")
os.makedirs(OUT, exist_ok=True)


async def run():
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        m = await browser.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2)
        errors = []
        m.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
        m.on("pageerror", lambda e: errors.append(str(e)))
        await m.goto(BASE, wait_until="networkidle")
        await m.wait_for_timeout(900)
        await m.screenshot(path=f"{OUT}/m-map.png", full_page=True)

        await m.get_by_role("button", name="라운지").first.click()
        await m.wait_for_timeout(500)
        await m.screenshot(path=f"{OUT}/m-map-lounge.png", full_page=True)

        await m.get_by_role("button", name="회의실").first.click()
        await m.wait_for_timeout(600)
        await m.screenshot(path=f"{OUT}/m-meeting.png", full_page=True)

        await m.get_by_role("button", name="작업실").first.click()
        await m.wait_for_timeout(500)
        await m.screenshot(path=f"{OUT}/m-work.png", full_page=True)

        await m.get_by_role("button", name="비서현황").first.click()
        await m.wait_for_timeout(500)
        await m.screenshot(path=f"{OUT}/m-staff.png", full_page=True)

        await m.get_by_role("button", name="AI한도").first.click()
        await m.wait_for_timeout(500)
        await m.screenshot(path=f"{OUT}/m-ai.png", full_page=True)

        await m.get_by_role("button", name="메모").first.click()
        await m.wait_for_timeout(500)
        await m.screenshot(path=f"{OUT}/m-memo.png", full_page=True)

        d = await browser.new_page(viewport={"width": 1440, "height": 950})
        await d.goto(BASE, wait_until="networkidle")
        await d.wait_for_timeout(800)
        await d.screenshot(path=f"{OUT}/d-map.png", full_page=True)
        await d.get_by_role("button", name="회의실").first.click()
        await d.wait_for_timeout(600)
        await d.screenshot(path=f"{OUT}/d-meeting.png", full_page=True)
        await d.get_by_role("button", name="작업실").first.click()
        await d.wait_for_timeout(500)
        await d.screenshot(path=f"{OUT}/d-work.png", full_page=True)
        await d.get_by_role("button", name="비서현황").first.click()
        await d.wait_for_timeout(500)
        await d.screenshot(path=f"{OUT}/d-staff.png", full_page=True)
        await d.get_by_role("button", name="AI한도").first.click()
        await d.wait_for_timeout(500)
        await d.screenshot(path=f"{OUT}/d-ai.png", full_page=True)
        await d.get_by_role("button", name="메모").first.click()
        await d.wait_for_timeout(500)
        await d.screenshot(path=f"{OUT}/d-memo.png", full_page=True)

        print("console errors:", errors)
        await browser.close()


asyncio.run(run())
print("done")
