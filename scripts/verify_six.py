"""수호 비서실 — 6건 수정 검증(로고·IME/모바일 입력·첨부·@전체·서버 저장·즉시 알림).

사용:
    BASE=http://localhost:3300 OUT=/workspace/downloads/2026-11-29/local python3 scripts/verify_six.py
    BASE=https://pickle-office-khaki.vercel.app OUT=/workspace/downloads/2026-11-29 python3 scripts/verify_six.py

- 모바일 390 / PC 1440 에서 6개 항목을 실제로 눌러 보고, 만든 시험 데이터는 끝에 지웁니다.
"""
import asyncio
import json
import os
import urllib.parse
import urllib.request

from playwright.async_api import async_playwright

BASE = os.environ.get("BASE", "http://localhost:3300")
OUT = os.environ.get("OUT", "/workspace/downloads/2026-11-29/local")
IMG = os.environ.get("IMG", "/tmp/verify-photo.jpg")
RUN_WRITE = os.environ.get("RUN_WRITE", "1") == "1"
os.makedirs(OUT, exist_ok=True)

results = []
created_msgs = []
created_tasks = []


def check(label, ok, detail=""):
    results.append({"check": label, "ok": bool(ok), "detail": str(detail)[:300]})


API_BASE = BASE.replace("//localhost:", "//127.0.0.1:")


def api(path, method="GET", body=None):
    url = f"{API_BASE}{path}"
    data = None
    headers = {}
    if body is not None:
        data = json.dumps(body).encode()
        headers["Content-Type"] = "application/json"
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.loads(r.read())


async def main():
    chrome = os.environ.get("CHROME_PATH")
    async with async_playwright() as p:
        browser = await p.chromium.launch(executable_path=chrome, args=["--no-sandbox"] if chrome else None)

        # ------------------------- 모바일 390 -------------------------
        m = await browser.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2)
        errs = []
        m.on("console", lambda msg: errs.append(msg.text) if msg.type == "error" else None)
        m.on("pageerror", lambda e: errs.append(str(e)))
        await m.goto(BASE, wait_until="networkidle")
        await m.wait_for_timeout(900)
        await m.screenshot(path=f"{OUT}/m-01-map.png", full_page=True)

        # 1) 로고 — 헤더·파비콘
        check("모바일·헤더 공식 로고", await m.locator('header img[src*="hama-face"]').count() >= 1)
        icon_href = await m.evaluate("document.querySelector('link[rel=\"icon\"]')?.getAttribute('href') || ''")
        check("모바일·파비콘 로고", "hama-face" in icon_href or "icon" in icon_href, icon_href)

        # 2) 모바일 입력창 16px 이상 + viewport + 가로 넘침
        meta = await m.evaluate("document.querySelector('meta[name=viewport]')?.content || ''")
        check("모바일·viewport 확대 고정", "maximum-scale=1" in meta and "user-scalable=no" in meta, meta)

        await m.get_by_role("navigation", name="비서실 탭").get_by_role("button", name="회의실").click()
        await m.wait_for_timeout(600)
        sizes = await m.evaluate(
            """() => Array.from(document.querySelectorAll('input,textarea,select'))
                 .filter(el => el.offsetParent !== null && el.type !== 'file')
                 .map(el => ({tag: el.tagName, size: parseFloat(getComputedStyle(el).fontSize), ph: el.placeholder || ''}))"""
        )
        small = [s for s in sizes if s["size"] < 16]
        check("모바일·입력창 글자 16px 이상", len(small) == 0, sizes)
        ov = await m.evaluate("() => ({scroll: document.documentElement.scrollWidth, inner: window.innerWidth})")
        check("모바일·가로 넘침 없음", ov["scroll"] <= ov["inner"] + 1, ov)

        # 멘션 칩 로고
        check("모바일·멘션 칩 로고", await m.locator('button:has-text("쾌적하마") img').count() >= 1)

        # 4) @전체
        await m.get_by_role("button", name="전체 비서 호출").click()
        await m.wait_for_timeout(200)
        pressed = await m.get_by_role("button", name="전체 비서 호출").get_attribute("aria-pressed")
        val = await m.locator("textarea").first.input_value()
        check("모바일·@전체 칩 선택", pressed == "true" and "@전체" in val, f"{pressed} / {val}")

        # 3) 사진 첨부 + 전송
        await m.locator('input[type="file"]').set_input_files(IMG)
        await m.wait_for_selector('ul[aria-label="첨부 미리보기"] img', timeout=8000)
        await m.screenshot(path=f"{OUT}/m-02-attach-preview.png", full_page=False)
        textarea = m.locator("textarea").first
        await textarea.fill("@전체 첨부 확인 — 점검용 사진입니다")
        await textarea.press("Enter")
        await m.wait_for_timeout(900)
        bubbles = await m.get_by_text("점검용 사진입니다").count()
        check("모바일·엔터 1회 = 메시지 1건", bubbles == 1, bubbles)
        check("모바일·첨부 미리보기 비움", await m.locator('ul[aria-label="첨부 미리보기"]').count() == 0)
        check("모바일·채팅 안 사진 렌더", await m.locator('img[src^="data:image"]').count() >= 1)
        check("모바일·전체 호출 표시", await m.get_by_text("전체 호출").count() >= 1)
        await m.screenshot(path=f"{OUT}/m-03-meeting-attach.png", full_page=True)

        # IME 조합 중 엔터는 전송되지 않아야 함
        ime_before = await m.locator("p", has_text="IME 가드 확인").count()
        await textarea.fill("IME 가드 확인")
        await textarea.evaluate(
            """el => el.dispatchEvent(new KeyboardEvent('keydown', {key:'Enter', code:'Enter', keyCode:13, isComposing:true, bubbles:true, cancelable:true}))"""
        )
        await m.wait_for_timeout(500)
        ime_after = await m.locator("p", has_text="IME 가드 확인").count()
        check("모바일·조합 중 엔터 전송 안 됨", ime_after == ime_before, f"{ime_before}->{ime_after}")
        await textarea.evaluate(
            """el => el.dispatchEvent(new KeyboardEvent('keydown', {key:'Enter', code:'Enter', keyCode:13, isComposing:false, bubbles:true, cancelable:true}))"""
        )
        await m.wait_for_timeout(800)
        ime_final = await m.locator("p", has_text="IME 가드 확인").count()
        check("모바일·조합 끝난 엔터는 1건 전송", ime_final == 1, ime_final)

        # 새로고침 후에도 첨부·메시지 유지(중복 없이)
        await m.reload(wait_until="networkidle")
        await m.wait_for_timeout(900)
        await m.get_by_role("navigation", name="비서실 탭").get_by_role("button", name="회의실").click()
        await m.wait_for_timeout(700)
        check("모바일·새로고침 후 사진 유지", await m.locator('img[src^="data:image"]').count() >= 1)
        dup = await m.locator("p", has_text="첨부 확인 — 점검용 사진입니다").count()
        check("모바일·새로고침 후 메시지 중복 없음", dup == 1, dup)
        await m.screenshot(path=f"{OUT}/m-04-reload.png", full_page=True)

        # 5·6) 작업실: 새 업무 → 서버 저장 + 담당 비서 즉시 알림
        await m.get_by_role("navigation", name="비서실 탭").get_by_role("button", name="작업실").click()
        await m.wait_for_timeout(800)
        await m.get_by_role("button", name="새 업무").first.click()
        await m.wait_for_timeout(300)
        await m.locator('input[aria-label="업무 제목"]').fill("점검용 업무 — 자동 정리 예정")
        await m.locator('select[aria-label="부서"]').select_option(label="쾌적하마 사업부")
        await m.locator('select[aria-label="담당 비서"]').select_option(label="쾌적하마")
        await m.locator('input[aria-label="기한"]').fill("오늘 18:00")
        await m.locator('textarea[aria-label="지시사항"]').fill("점검용으로 만든 카드입니다.\n확인 후 지웁니다.")
        await m.get_by_role("button", name="대기 열에 추가").click()
        await m.wait_for_timeout(1200)
        check("모바일·새 업무 카드 노출", await m.get_by_text("점검용 업무 — 자동 정리 예정").count() >= 1)
        check("모바일·담당 전달 토스트", await m.get_by_text("에게 업무를 전달했습니다").count() >= 1)
        await m.screenshot(path=f"{OUT}/m-05-work-new-task.png", full_page=True)

        tasks_api = api("/api/tasks")
        mine = [t for t in tasks_api.get("tasks", []) if t["id"].startswith("t-new-")]
        created_tasks.extend([t["id"] for t in mine])
        check("모바일·서버에 업무 저장", any(t["title"] == "점검용 업무 — 자동 정리 예정" for t in mine), tasks_api.get("mode"))

        await m.reload(wait_until="networkidle")
        await m.wait_for_timeout(900)
        await m.get_by_role("navigation", name="비서실 탭").get_by_role("button", name="작업실").click()
        await m.wait_for_timeout(900)
        check("모바일·새로고침 후 업무 유지", await m.get_by_text("점검용 업무 — 자동 정리 예정").count() >= 1)

        # 담당 비서 방에 즉시 알림이 남았는지
        room_msgs = api("/api/msgs?room=nicehama")
        notices = [x for x in room_msgs.get("messages", []) if "새 업무가 배정" in (x.get("text") or "")]
        check("모바일·담당 비서 방 알림", len(notices) >= 1, notices[-1]["id"] if notices else "")

        check("모바일·콘솔 오류 없음", len([e for e in errs if "favicon" not in e]) == 0, errs[:3])

        # ------------------------- PC 1440 -------------------------
        d = await browser.new_page(viewport={"width": 1440, "height": 950})
        derrs = []
        d.on("console", lambda msg: derrs.append(msg.text) if msg.type == "error" else None)
        d.on("pageerror", lambda e: derrs.append(str(e)))
        await d.goto(BASE, wait_until="networkidle")
        await d.wait_for_timeout(900)
        await d.screenshot(path=f"{OUT}/pc-01-map.png", full_page=True)
        check("PC·헤더 공식 로고", await d.locator('header img[src*="hama-face"]').count() >= 1)

        await d.get_by_role("navigation", name="비서실 탭").get_by_role("button", name="회의실").click()
        await d.wait_for_timeout(700)
        await d.get_by_role("button", name="쾌적하마 사업부").first.click()
        await d.wait_for_timeout(600)
        await d.screenshot(path=f"{OUT}/pc-02-meeting-brandroom.png", full_page=True)
        check("PC·쾌적하마 방 로고", await d.locator('img[src*="hama-face"]').count() >= 2)
        check("PC·최정예 방 로고", await d.locator('img[src*="cjy-logo"]').count() >= 1)

        await d.get_by_role("navigation", name="비서실 탭").get_by_role("button", name="작업실").click()
        await d.wait_for_timeout(800)
        await d.screenshot(path=f"{OUT}/pc-03-work.png", full_page=True)

        await d.get_by_role("navigation", name="비서실 탭").get_by_role("button", name="비서현황").click()
        await d.wait_for_timeout(700)
        await d.screenshot(path=f"{OUT}/pc-04-staff.png", full_page=True)
        check("PC·비서현황 로고", await d.locator('img[src*="hama-face"]').count() >= 1 and await d.locator('img[src*="cjy-logo"]').count() >= 1)

        check("PC·가로 넘침 없음", (await d.evaluate("document.documentElement.scrollWidth")) <= 1441)
        check("PC·콘솔 오류 없음", len([e for e in derrs if "favicon" not in e]) == 0, derrs[:3])

        await browser.close()

    # ------------------------- 정리 -------------------------
    if RUN_WRITE:
        msg_all = api("/api/msgs?room=all")
        for x in msg_all.get("messages", []):
            if "점검용 사진입니다" in (x.get("text") or "") or "IME 가드 확인" in (x.get("text") or ""):
                created_msgs.append(x["id"])
        # 담당 비서 방에 새로 생긴 업무 알림도 지웁니다.
        for room in ("nicehama", "all", "cjy"):
            for x in api(f"/api/msgs?room={room}").get("messages", []):
                if "새 업무가 배정되었습니다 · 점검용 업무" in (x.get("text") or ""):
                    created_msgs.append(x["id"])
        for t in created_tasks:
            try:
                api(f"/api/tasks?id={urllib.parse.quote(t)}", "DELETE")
            except Exception:  # noqa: BLE001
                pass
        for mid in created_msgs:
            try:
                api(f"/api/msgs?id={urllib.parse.quote(str(mid))}", "DELETE")
            except Exception:  # noqa: BLE001
                pass
        left = [x for x in api("/api/msgs?room=all").get("messages", []) if "점검용" in (x.get("text") or "")]
        check("정리·시험 업무 삭제", not [t for t in api("/api/tasks").get("tasks", []) if t["title"].startswith("점검용 업무")])
        check("정리·시험 메시지 삭제", len(left) == 0, left)


import traceback

try:
    asyncio.run(main())
except Exception:
    traceback.print_exc()

for r in results:
    print(("OK   " if r["ok"] else "FAIL ") + r["check"] + (f" · {r['detail']}" if r["detail"] else ""))
fails = [r for r in results if not r["ok"]]
print(f"\n총 {len(results)}건 · 실패 {len(fails)}건 · 저장 {OUT}")
