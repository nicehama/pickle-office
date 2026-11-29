"""수호 비서실 — 웹 푸시·알림음·탭 배지 로컬 검증.

사용:
    npm run build && VAPID_PUBLIC_KEY=... VAPID_PRIVATE_KEY=... npx next start -p 3400
    BASE=http://localhost:3400 OUT=/workspace/downloads/2026-11-29/push python3 scripts/verify_push.py

- 라이브 DB에는 아무것도 쓰지 않습니다(로컬 메모리 저장에서만 확인).
- 확인: /api/push/* · /api/events · /api/health, 서비스 워커·매니페스트, 알림 패널,
        알림음 토글 저장, 새 메시지 수신 시 탭 제목 (n) 배지와 포커스 시 초기화.
"""
import asyncio
import json
import os
import time
import urllib.error
import urllib.request

from playwright.async_api import async_playwright

BASE = os.environ.get("BASE", "http://localhost:3400")
OUT = os.environ.get("OUT", "/workspace/downloads/2026-11-29/push")
os.makedirs(OUT, exist_ok=True)

results = []


def check(label, ok, detail=""):
    results.append({"check": label, "ok": bool(ok), "detail": str(detail)[:400]})
    print(("PASS " if ok else "FAIL ") + label + (f" · {detail}" if detail else ""))


def call(path, method="GET", body=None, headers=None):
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(
        f"{BASE}{path}",
        data=data,
        headers={"Content-Type": "application/json", **(headers or {})},
        method=method,
    )
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return r.status, json.loads(r.read() or b"{}")
    except urllib.error.HTTPError as e:
        try:
            return e.code, json.loads(e.read() or b"{}")
        except Exception:  # noqa: BLE001
            return e.code, {}


FAKE_P256DH = "BJhyiM6P6lTLVdMcGWG7xwS4v2awNbHH_UOYUASHUpVjSqnmVlX5xuUMIKnYOKKOerBHzdRnn_zNfvdoE-3wt74"
FAKE_AUTH = "fZXwgC3eUJY2xRb4Z5dS7A"
FAKE_ENDPOINT = "https://fcm.googleapis.com/fcm/send/pickle-office-local-test"


def api_checks():
    status, health = call("/api/health")
    push = health.get("push") or {}
    check(
        "GET /api/health · 푸시 설정·SQL 안내",
        status == 200 and "configured" in push and "office_push_subscriptions" in (push.get("sql") or ""),
        f"configured={push.get('configured')} table={push.get('table')}",
    )

    status, vapid = call("/api/push/vapid")
    check(
        "GET /api/push/vapid · 공개키",
        status == 200 and vapid.get("configured") and bool(vapid.get("publicKey")),
        (vapid.get("publicKey") or "")[:24] + "…",
    )

    status, bad = call(
        "/api/push/subscribe",
        "POST",
        {"subscription": {"endpoint": "https://evil.example.com/push", "keys": {"p256dh": FAKE_P256DH, "auth": FAKE_AUTH}}},
    )
    check("POST /api/push/subscribe · 알 수 없는 푸시 주소 거절", status == 400 and bad.get("error") == "unsupported_push_endpoint", bad)

    status, sub = call(
        "/api/push/subscribe",
        "POST",
        {
            "subscription": {"endpoint": FAKE_ENDPOINT, "keys": {"p256dh": FAKE_P256DH, "auth": FAKE_AUTH}},
            "clientId": "local-test-client",
            "owner": "suho",
        },
    )
    check("POST /api/push/subscribe · 구독 저장", status == 201 and sub.get("ok") and sub.get("count") >= 1, sub)

    status, health2 = call("/api/health")
    check(
        "GET /api/health · 구독 수 반영",
        (health2.get("push") or {}).get("subscriptions", 0) >= 1,
        (health2.get("push") or {}).get("subscriptions"),
    )

    status, test = call("/api/push/test", "POST", {"clientId": "local-test-client"})
    check(
        "POST /api/push/test · 가짜 구독으로 발송 시도(오류 처리 확인)",
        status == 200 and "sent" in test,
        f"sent={test.get('sent')} failed={test.get('failed')} removed={test.get('removed')}",
    )

    status, sent = call(
        "/api/send",
        "POST",
        {"room": "all", "from": "bui", "text": "로컬 검증용 새 글 · 알림 확인", "mentions": ["jay"]},
        {"x-office-client": "other-browser"},
    )
    check(
        "POST /api/send · 저장 + 푸시 시도",
        status == 201 and sent.get("ok") and (sent.get("push") or {}).get("configured") is True,
        sent.get("push"),
    )

    since = time.strftime("%Y-%m-%dT%H:%M:%S", time.gmtime(time.time() - 30))
    status, events = call(f"/api/events?since={since}")
    texts = [m.get("text") for m in events.get("messages", [])]
    check(
        "GET /api/events · 새 글 수신",
        status == 200 and any("로컬 검증용" in (t or "") for t in texts),
        f"messages={len(events.get('messages', []))}",
    )

    if sent.get("id"):
        call(f"/api/msgs?id={sent['id']}", "DELETE")
    status, unsub = call("/api/push/unsubscribe", "POST", {"endpoint": FAKE_ENDPOINT})
    check("POST /api/push/unsubscribe · 구독 해제", status == 200 and unsub.get("ok"), unsub)


async def browser_checks():
    async with async_playwright() as p:
        browser = await p.chromium.launch(executable_path=os.environ.get("CHROME") or None)
        context = await browser.new_context(viewport={"width": 1440, "height": 1000}, locale="ko-KR")
        await context.grant_permissions(["notifications", "clipboard-read", "clipboard-write"], origin=BASE)
        page = await context.new_page()
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        await page.goto(BASE, wait_until="networkidle")

        check("헤더 알림 버튼", await page.locator('button[aria-label*="알림 설정"]:visible').first.is_visible())
        check("헤더 알림음 토글", await page.locator('button[role="switch"][aria-label*="알림음"]:visible').first.count() >= 1)
        check("기본 탭 제목", (await page.title()).startswith("수호 비서실"), await page.title())

        # 서비스 워커·매니페스트
        sw = await page.evaluate(
            """async () => {
                const reg = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
                await navigator.serviceWorker.ready;
                const res = await fetch('/sw.js');
                return { scope: reg.scope, status: res.status, hasPush: 'PushManager' in window,
                         permission: Notification.permission };
            }"""
        )
        check("서비스 워커 등록(/sw.js·scope /)", sw.get("status") == 200 and sw.get("scope", "").endswith("/"), sw)
        manifest = await page.evaluate(
            """async () => { const l = document.querySelector('link[rel=manifest]'); if (!l) return null;
                 return await (await fetch(l.href)).json(); }"""
        )
        check(
            "PWA 매니페스트(standalone·192/512 아이콘)",
            bool(manifest)
            and manifest.get("display") == "standalone"
            and len(manifest.get("icons") or []) >= 2,
            manifest and manifest.get("name"),
        )

        # 알림 패널
        await page.locator('button[aria-label*="알림 설정"]:visible').first.click()
        panel = page.locator('div[role="dialog"][aria-label="알림 설정"]').first
        await panel.wait_for(state="visible", timeout=5000)
        await page.wait_for_timeout(450)
        check("알림 패널 열림·상태 표시", "웹 푸시" in (await panel.inner_text()))
        await page.screenshot(path=f"{OUT}/notify-panel-desktop.png")

        # 알림 켜기(브라우저 권한은 허용 상태)
        await panel.get_by_role("button", name="알림 켜기").click()
        await page.wait_for_timeout(3500)
        panel_text = await panel.inner_text()
        check(
            "알림 켜기 시도 결과 표시",
            ("켜짐" in panel_text) or ("VAPID" in panel_text) or ("못했습니다" in panel_text),
            panel_text.replace("\n", " ")[:160],
        )
        await page.screenshot(path=f"{OUT}/notify-panel-enabled.png")

        # 알림음 토글 → localStorage 저장 → 새로고침 후 유지
        await page.keyboard.press("Escape")
        sound = page.locator('button[role="switch"][aria-label*="알림음"]:visible').first
        before = await sound.get_attribute("aria-checked")
        await sound.click()
        stored = await page.evaluate("() => JSON.parse(localStorage.getItem('pickle-office-notify-v1') || '{}')")
        await page.reload(wait_until="networkidle")
        after = await page.locator('button[role="switch"][aria-label*="알림음"]:visible').first.get_attribute("aria-checked")
        check(
            "알림음 토글·저장 유지",
            before != after and stored.get("state", {}).get("soundOn") is False,
            f"before={before} after={after} stored={stored}",
        )

        # 새 메시지 → 탭 제목 배지 → 포커스 시 초기화
        call("/api/send", "POST", {"room": "all", "from": "bui", "text": "탭 배지 검증용 새 글", "mentions": ["jay"]})
        badge_ok = False
        for _ in range(24):
            await page.wait_for_timeout(1000)
            title = await page.title()
            if title.startswith("(1)") or title.startswith("(2)") or title.startswith("(3)"):
                badge_ok = True
                break
        check("새 글 수신 → 탭 제목 (n) 배지", badge_ok, await page.title())

        await page.evaluate("() => window.dispatchEvent(new Event('focus'))")
        await page.wait_for_timeout(400)
        check("창 포커스 → 배지 초기화", not (await page.title()).startswith("("), await page.title())

        # AI 초대 지시문 복사 — 추가 전 모달 미리보기·복사, 카드에서 원클릭 복사
        import re

        await page.get_by_role("button", name=re.compile("비서현황")).click()
        await page.get_by_role("button", name="비서 / 직원 추가").click()
        modal = page.locator('div[role="dialog"][aria-label="비서·직원 추가"]')
        await modal.wait_for(state="visible", timeout=5000)
        await modal.get_by_placeholder("예: 뮤즈").fill("테스트비서")
        await modal.get_by_placeholder("예: 콘텐츠 · 디자인 · 기획").fill("자료 정리 · 일정 확인")
        await modal.get_by_role("button", name="미리보기").click()
        preview = await modal.locator("pre").inner_text()
        check(
            "추가 모달 · AI 초대 지시문 미리보기(API·식별자 포함)",
            "/api/msgs?room=all&after=" in preview
            and "/api/send" in preview
            and "/api/tasks" in preview
            and "식별자(from): custom-" in preview
            and "5분" in preview
            and "개인정보" in preview,
            preview[:120].replace("\n", " "),
        )
        await modal.get_by_role("button", name=re.compile("AI 초대 지시문 복사")).click()
        await page.wait_for_timeout(400)
        copied_text = await page.evaluate("() => navigator.clipboard.readText().catch(() => '')")
        status_ok = await modal.get_by_role("status").filter(has_text="복사했습니다").count() > 0
        check(
            "모달 · 복사 버튼(클립보드 또는 완료 표시)",
            status_ok or "수호 비서실" in copied_text,
            (copied_text[:60] or "status 표시만 확인"),
        )
        await page.keyboard.press("Escape")
        await page.wait_for_timeout(300)

        card_copy = page.get_by_role("button", name=re.compile("AI 초대 지시문 복사")).first
        await card_copy.scroll_into_view_if_needed()
        await card_copy.click()
        await page.wait_for_timeout(400)
        card_clip = await page.evaluate("() => navigator.clipboard.readText().catch(() => '')")
        toast_ok = "지시문을 복사했습니다" in (await page.locator('div[role="status"]').first.inner_text())
        check(
            "비서 카드 · 지시문 원클릭 복사",
            toast_ok or "수호 비서실" in card_clip,
            (card_clip[:60] or "토스트 확인"),
        )
        await page.screenshot(path=f"{OUT}/staff-invite.png", full_page=True)
        check("브라우저 런타임 오류 없음", not errors, "; ".join(errors[:3]))

        # 푸시 구독 UI 배선 검증 — 이 샌드박스는 FCM 등록이 막혀 있어, 구독 객체만 대체해
        # '알림 켜기 → POST /api/push/subscribe → 켜짐 표시 → 끄기' 흐름을 확인합니다.
        stub_ctx = await browser.new_context(viewport={"width": 1280, "height": 900}, locale="ko-KR")
        await stub_ctx.grant_permissions(["notifications"], origin=BASE)
        await stub_ctx.add_init_script(
            """
            (() => {
              const sub = {
                endpoint: 'https://fcm.googleapis.com/fcm/send/e2e-stub-browser',
                expirationTime: null,
                options: { userVisibleOnly: true },
                getKey: () => null,
                toJSON() {
                  return { endpoint: this.endpoint, expirationTime: null,
                           keys: { p256dh: '%s', auth: '%s' } };
                },
                unsubscribe: async () => true,
              };
              const pm = { getSubscription: async () => null, subscribe: async () => sub,
                           permissionState: async () => 'granted' };
              try {
                Object.defineProperty(ServiceWorkerRegistration.prototype, 'pushManager',
                  { get: () => pm, configurable: true });
              } catch (e) {}
            })();
            """
            % (FAKE_P256DH, FAKE_AUTH)
        )
        sp = await stub_ctx.new_page()
        await sp.goto(BASE, wait_until="networkidle")
        await sp.locator('button[aria-label*="알림 설정"]:visible').first.click()
        spanel = sp.locator('div[role="dialog"][aria-label="알림 설정"]').first
        await spanel.get_by_role("button", name="알림 켜기").click()
        await sp.wait_for_timeout(2500)
        on_text = await spanel.inner_text()
        status, health3 = call("/api/health")
        check(
            "알림 켜기 → 서버 구독 저장 → 켜짐 표시",
            "켜짐" in on_text and (health3.get("push") or {}).get("subscriptions", 0) >= 1,
            (health3.get("push") or {}).get("subscriptions"),
        )
        await sp.screenshot(path=f"{OUT}/notify-panel-on.png")
        await spanel.get_by_role("button", name="이 기기 알림 끄기").click()
        await sp.wait_for_timeout(1200)
        off_text = await spanel.inner_text()
        check("알림 끄기 → 꺼짐 표시", "꺼짐" in off_text and "이 기기 알림 끄기" not in off_text, off_text.replace("\n", " ")[:120])
        await stub_ctx.close()
        call("/api/push/unsubscribe", "POST", {"endpoint": "https://fcm.googleapis.com/fcm/send/e2e-stub-browser"})

        # 모바일 화면
        mobile = await context.new_page()
        await mobile.set_viewport_size({"width": 390, "height": 844})
        await mobile.goto(BASE, wait_until="networkidle")
        await mobile.locator('button[aria-label*="알림 설정"]:visible').first.click()
        await mobile.wait_for_timeout(600)
        box = await mobile.locator('div[role="dialog"][aria-label="알림 설정"]').first.bounding_box()
        check("모바일 패널 화면 안에 표시", bool(box) and box["x"] >= 0 and box["x"] + box["width"] <= 390, box)
        await mobile.screenshot(path=f"{OUT}/notify-panel-mobile.png")
        check("모바일 알림 패널 노출", await mobile.locator('div[role="dialog"][aria-label="알림 설정"]').first.is_visible())

        await browser.close()


def main():
    api_checks()
    asyncio.run(browser_checks())
    ok = sum(1 for r in results if r["ok"])
    with open(f"{OUT}/results.json", "w", encoding="utf-8") as f:
        json.dump({"base": BASE, "ok": ok, "total": len(results), "results": results}, f, ensure_ascii=False, indent=2)
    print(f"\n{ok}/{len(results)} checks passed → {OUT}/results.json")
    raise SystemExit(0 if ok == len(results) else 1)


if __name__ == "__main__":
    main()
