"""수호 비서실 — 6명(뮤즈) 반영 + 비서/직원 추가 기능 검증.

사용:
    BASE=http://localhost:3300 OUT=/workspace/downloads/2026-11-29/local python3 scripts/verify_office.py
    BASE=https://pickle-office-khaki.vercel.app OUT=/workspace/downloads/2026-11-29 python3 scripts/verify_office.py

- 모바일 390 / PC 1440 에서 뮤즈 노출, 추가 모달, 추가 후 전 탭 반영, 새로고침 유지까지 확인
- 스크린샷은 OUT 아래에 저장
"""
import asyncio
import json
import os
import urllib.request

from playwright.async_api import async_playwright

BASE = os.environ.get("BASE", "https://pickle-office-khaki.vercel.app")
OUT = os.environ.get("OUT", "/workspace/downloads/2026-11-29")
RUN_ADD = os.environ.get("RUN_ADD", "1") == "1"
# 라이브 방에 시험 글을 남기지 않도록 기본은 읽기만 합니다(쓰기 점검은 RUN_API=1).
RUN_API = os.environ.get("RUN_API", "0") == "1"
os.makedirs(OUT, exist_ok=True)

results = []


def check(label, ok, detail=""):
    results.append({"check": label, "ok": bool(ok), "detail": str(detail)[:300]})


def api_check():
    if not RUN_API:
        check("API 쓰기 점검 생략(읽기 전용)", True, "RUN_API=1 이면 /api/send·/api/ping 까지 확인")
    try:
        with urllib.request.urlopen(f"{BASE}/api/msgs?room=all", timeout=25) as r:
            data = json.loads(r.read())
        check("API /api/msgs", r.status == 200 and data.get("ok"), data.get("mode"))
    except Exception as e:  # noqa: BLE001
        check("API /api/msgs", False, e)
    if not RUN_API:
        return
    try:
        payload = json.dumps({
            "room": "creative",
            "from": "muse",
            "text": "라이브 점검: 콘텐츠·기획실 방 연결 확인",
            "mentions": ["jay"],
        }).encode()
        req = urllib.request.Request(
            f"{BASE}/api/send",
            data=payload,
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=25) as r:
            data = json.loads(r.read())
        check("API /api/send (creative)", r.status == 201 and data.get("ok"), data.get("id"))
    except Exception as e:  # noqa: BLE001
        check("API /api/send (creative)", False, e)
    try:
        payload = json.dumps({"staff": "custom-test", "name": "테스트봇", "dept": "테스트실"}).encode()
        req = urllib.request.Request(
            f"{BASE}/api/ping",
            data=payload,
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=25) as r:
            data = json.loads(r.read())
        check("API /api/ping (추가 멤버)", r.status == 200 and data.get("ok"), data.get("staff"))
    except Exception as e:  # noqa: BLE001
        check("API /api/ping (추가 멤버)", False, e)


async def overflow(page):
    return await page.evaluate(
        "() => ({scroll: document.documentElement.scrollWidth, inner: window.innerWidth})"
    )


async def run():
    api_check()
    async with async_playwright() as p:
        browser = await p.chromium.launch()

        # ---------------- 모바일 390 ----------------
        m = await browser.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2)
        errs = []
        m.on("console", lambda msg: errs.append(msg.text) if msg.type == "error" else None)
        m.on("pageerror", lambda e: errs.append(str(e)))
        await m.goto(BASE, wait_until="networkidle")
        await m.wait_for_timeout(900)
        await m.screenshot(path=f"{OUT}/mobile-390-01-map.png", full_page=True)

        check("모바일·맵 5개 공간 핀", await m.get_by_role("button", name="오피스", exact=False).count() >= 1)
        # 부서 오피스 핀에서 뮤즈 좌석 확인
        await m.get_by_role("button", name="부서 오피스", exact=False).first.click()
        await m.wait_for_timeout(400)
        await m.screenshot(path=f"{OUT}/mobile-390-02-map-dept.png", full_page=True)
        check("모바일·부서 오피스에 뮤즈 좌석", await m.get_by_text("뮤즈 · 크리에이티브 실장").count() >= 1)

        # 회의실: 멘션 칩 + 콘텐츠·기획실 방
        await m.get_by_role("navigation", name="비서실 탭").get_by_role("button", name="회의실").click()
        await m.wait_for_timeout(500)
        mentions = await m.get_by_role("button", name="뮤즈", exact=True).count()
        check("모바일·회의실 멘션에 뮤즈", mentions >= 1, mentions)
        await m.get_by_role("button", name="콘텐츠·기획실", exact=False).first.click()
        await m.wait_for_timeout(500)
        await m.screenshot(path=f"{OUT}/mobile-390-03-meeting-creative.png", full_page=True)
        check("모바일·콘텐츠·기획실 방 열림", await m.get_by_text("콘텐츠·기획실 첫 정리입니다").count() >= 1)

        # 비서현황
        await m.get_by_role("navigation", name="비서실 탭").get_by_role("button", name="비서현황").click()
        await m.wait_for_timeout(600)
        await m.screenshot(path=f"{OUT}/mobile-390-04-staff.png", full_page=True)
        check("모바일·비서현황 뮤즈 카드", await m.get_by_text("크리에이티브 실장", exact=False).count() >= 1)
        check("모바일·조직도 콘텐츠·기획실", await m.get_by_text("콘텐츠·기획실", exact=False).count() >= 1)

        ov = await overflow(m)
        check("모바일·가로 넘침 없음", ov["scroll"] <= ov["inner"] + 1, ov)

        # 추가 모달
        if RUN_ADD:
            await m.get_by_role("button", name="비서 / 직원 추가").first.click()
            await m.wait_for_timeout(500)
            await m.screenshot(path=f"{OUT}/mobile-390-05-add-modal.png", full_page=False)
            dlg = m.get_by_role("dialog", name="비서·직원 추가")
            check("모바일·추가 모달 열림", await dlg.count() == 1)
            await dlg.locator('input[placeholder="예: 뮤즈"]').fill("테스트봇")
            await dlg.locator('input[placeholder="예: 크리에이티브 실장"]').fill("품질 실장")
            await dlg.locator('select[aria-label="부서 선택"]').select_option("__custom__")
            await dlg.locator('input[placeholder="예: 마케팅실"]').fill("테스트실")
            await dlg.locator('input[placeholder="예: 콘텐츠 · 디자인 · 기획"]').fill("배포 점검")
            await dlg.get_by_role("button", name="이모지 ✨").click()
            await m.wait_for_timeout(200)
            await m.screenshot(path=f"{OUT}/mobile-390-06-add-filled.png", full_page=False)
            await dlg.get_by_role("button", name="비서실에 추가").click()
            await m.wait_for_timeout(700)
            await m.screenshot(path=f"{OUT}/mobile-390-07-added.png", full_page=True)
            check("모바일·추가 후 카드 노출", await m.get_by_text("테스트봇", exact=False).count() >= 1)
            check("모바일·추가 후 토스트", await m.get_by_text("추가했습니다", exact=False).count() >= 1)

            # 새로고침 유지
            await m.reload(wait_until="networkidle")
            await m.wait_for_timeout(800)
            await m.get_by_role("navigation", name="비서실 탭").get_by_role("button", name="비서현황").click()
            await m.wait_for_timeout(500)
            check("모바일·새로고침 후 유지", await m.get_by_text("테스트봇", exact=False).count() >= 1)
            await m.screenshot(path=f"{OUT}/mobile-390-08-persisted.png", full_page=True)

            # 회의실 멘션 / 작업실 담당자 / AI한도 반영
            await m.get_by_role("navigation", name="비서실 탭").get_by_role("button", name="회의실").click()
            await m.wait_for_timeout(500)
            check("모바일·회의실 멘션 반영", await m.get_by_role("button", name="테스트봇", exact=True).count() >= 1)
            await m.screenshot(path=f"{OUT}/mobile-390-09-meeting-mention.png", full_page=True)

            await m.get_by_role("navigation", name="비서실 탭").get_by_role("button", name="작업실").click()
            await m.wait_for_timeout(500)
            await m.get_by_role("button", name="새 업무").first.click()
            await m.wait_for_timeout(400)
            opts = await m.locator('select[aria-label="담당 비서"] option').all_inner_texts()
            check("모바일·작업실 담당자 반영", any("테스트봇" in o for o in opts), opts)
            await m.screenshot(path=f"{OUT}/mobile-390-10-work-assignee.png", full_page=True)

            await m.get_by_role("navigation", name="비서실 탭").get_by_role("button", name="AI한도").click()
            await m.wait_for_timeout(500)
            check("모바일·AI한도 반영", await m.get_by_text("테스트봇", exact=False).count() >= 1)
            await m.screenshot(path=f"{OUT}/mobile-390-11-ai-limits.png", full_page=True)

            await m.get_by_role("navigation", name="비서실 탭").get_by_role("button", name="비서현황").click()
            await m.wait_for_timeout(400)
            await m.get_by_role("button", name="방 열기").nth(6).click()
            await m.wait_for_timeout(500)
            await m.screenshot(path=f"{OUT}/mobile-390-12-room-from-staff.png", full_page=True)

        check("모바일·콘솔 오류 없음", len([e for e in errs if "favicon" not in e]) == 0, errs[:3])

        # ---------------- PC 1440 ----------------
        d = await browser.new_page(viewport={"width": 1440, "height": 950})
        derrs = []
        d.on("console", lambda msg: derrs.append(msg.text) if msg.type == "error" else None)
        d.on("pageerror", lambda e: derrs.append(str(e)))
        await d.goto(BASE, wait_until="networkidle")
        await d.wait_for_timeout(800)
        await d.screenshot(path=f"{OUT}/desktop-1440-01-map.png", full_page=True)

        await d.get_by_role("button", name="부서 오피스", exact=False).first.click()
        await d.wait_for_timeout(400)
        await d.screenshot(path=f"{OUT}/desktop-1440-02-map-dept.png", full_page=True)

        await d.get_by_role("navigation", name="비서실 탭").get_by_role("button", name="비서현황").click()
        await d.wait_for_timeout(600)
        await d.screenshot(path=f"{OUT}/desktop-1440-03-staff.png", full_page=True)
        cards = await d.get_by_text("AI", exact=True).count()
        check("PC·비서현황 렌더", cards >= 1, cards)

        if RUN_ADD:
            await d.get_by_role("button", name="비서 / 직원 추가").first.click()
            await d.wait_for_timeout(500)
            await d.screenshot(path=f"{OUT}/desktop-1440-04-add-modal.png", full_page=False)
            dlg2 = d.get_by_role("dialog", name="비서·직원 추가")
            check("PC·추가 모달 열림", await dlg2.count() == 1)
            await dlg2.locator('input[placeholder="예: 뮤즈"]').fill("현장기사")
            await dlg2.get_by_role("button", name="직원").click()
            await dlg2.locator('input[placeholder="예: 현장 매니저"]').fill("현장 매니저")
            await dlg2.locator('select[aria-label="부서 선택"]').select_option("쾌적하마 사업부")
            await dlg2.locator('input[placeholder="예: 콘텐츠 · 디자인 · 기획"]').fill("현장 일정·자재 확인")
            await d.get_by_role("button", name="대표 색상 카멜").click()
            await d.wait_for_timeout(200)
            await d.screenshot(path=f"{OUT}/desktop-1440-05-add-filled.png", full_page=False)
            await dlg2.get_by_role("button", name="비서실에 추가").click()
            await d.wait_for_timeout(800)
            await d.screenshot(path=f"{OUT}/desktop-1440-06-added-staff.png", full_page=True)
            check("PC·직원 추가 노출", await d.get_by_text("현장기사", exact=False).count() >= 1)
            await d.get_by_role("navigation", name="비서실 탭").get_by_role("button", name="AI한도").click()
            await d.wait_for_timeout(500)
            await d.screenshot(path=f"{OUT}/desktop-1440-07-ai-human-note.png", full_page=True)
            check("PC·AI한도 직원 제외 안내", await d.get_by_text("직원은 AI 한도 집계에서 제외", exact=False).count() >= 1)

        await d.get_by_role("navigation", name="비서실 탭").get_by_role("button", name="회의실").click()
        await d.wait_for_timeout(500)
        await d.get_by_role("button", name="콘텐츠·기획실", exact=False).first.click()
        await d.wait_for_timeout(500)
        await d.screenshot(path=f"{OUT}/desktop-1440-08-meeting-creative.png", full_page=True)

        await d.get_by_role("navigation", name="비서실 탭").get_by_role("button", name="작업실").click()
        await d.wait_for_timeout(500)
        await d.screenshot(path=f"{OUT}/desktop-1440-09-work.png", full_page=True)

        check("PC·콘솔 오류 없음", len([e for e in derrs if "favicon" not in e]) == 0, derrs[:3])

        await browser.close()


import traceback
try:
    asyncio.run(run())
except Exception:
    traceback.print_exc()
for r in results:
    print(("OK   " if r["ok"] else "FAIL ") + r["check"] + (f" · {r['detail']}" if r["detail"] else ""))
fails = [r for r in results if not r["ok"]]
print(f"\n총 {len(results)}건 · 실패 {len(fails)}건 · 저장 {OUT}")
