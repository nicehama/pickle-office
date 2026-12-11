"""서제이(부팀장) 기본 멤버 추가 검증 — 조직도·회의실·작업실·AI한도·저장본 마이그레이션.

사용:
    BASE=http://localhost:3311 OUT=/workspace/work/pickle-office/verify-seojay python3 scripts/verify_seojay.py
    BASE=https://pickle-office-khaki.vercel.app OUT=/workspace/downloads/2026-12-12/live python3 scripts/verify_seojay.py

- 라이브에는 아무것도 남기지 않습니다(업무·메시지 생성 없음, /api/ping 은 로컬 데모 저장소에서만 호출).

확인 항목
1) 새 브라우저(localStorage 없음): 비서현황 조직도에서 제이 팀장 바로 아래 서제이 부팀장
2) v5 저장본(localStorage: 서제이 없음 + 대표님이 추가한 custom 멤버): 새로고침 후 서제이 자동 합쳐짐
3) 회의실 멤버 목록·@멘션 목록, 작업실 담당자 드롭다운, 지휘실에서 지시하기 받는 사람 목록
4) API /api/ping 이 seojay 를 아는지
"""
import json
import os
import sys

from playwright.sync_api import sync_playwright

BASE = os.environ.get("BASE", "http://localhost:3311").rstrip("/")
# playwright 의 request API 가 localhost 를 풀지 못하는 환경이 있어 IP 로 바꿔 부릅니다.
API_BASE = BASE.replace("//localhost", "//127.0.0.1")
OUT = os.environ.get("OUT", os.path.join(os.getcwd(), "verify-seojay"))
os.makedirs(OUT, exist_ok=True)
report = {"checks": [], "shots": []}


def check(name, ok, detail=""):
    report["checks"].append({"check": name, "ok": bool(ok), "detail": detail})
    print(("PASS " if ok else "FAIL ") + name + ((" · " + str(detail)) if detail else ""))


def shot(page, name):
    path = os.path.join(OUT, name + ".png")
    page.screenshot(path=path, full_page=False)
    report["shots"].append(path)


def staff_from_storage(page):
    raw = page.evaluate("() => localStorage.getItem('pickle-office-v1')")
    if not raw:
        return None
    data = json.loads(raw)
    st = data.get("state", data)
    return {"version": data.get("version"), "staff": st.get("staff", []),
            "tasks": st.get("tasks", []), "messages": list((st.get("messages") or {}).keys())}


V5_STAFF = [
    {"id": "jay", "name": "제이", "emoji": "👑", "color": "#C98B97", "title": "팀장", "dept": "지휘실",
     "duty": "총괄 지휘 · 세무·절세 총괄 · 일정 취합·배포", "room": "지휘실", "presence": "online",
     "lastSeen": "3분 전", "todayDone": 9, "quotaUsed": 77, "quotaTotal": 120, "avgResp": "12초",
     "note": "옛 저장본 문구", "kind": "ai", "taxLead": True},
    {"id": "nicehama", "name": "쾌적하마", "emoji": "🦛", "color": "#8FAE85", "title": "사업부장",
     "dept": "쾌적하마 사업부", "duty": "현장·견적·고객 응대", "room": "쾌적하마 사업부", "presence": "online",
     "lastSeen": "10분 전", "todayDone": 6, "quotaUsed": 55, "quotaTotal": 120, "avgResp": "18초",
     "note": "현장 사진 정리", "kind": "ai", "logo": "/brand/hama-face-sm.png"},
    {"id": "cjy", "name": "최정예", "emoji": "🎓", "color": "#C9A97C", "title": "교육부장",
     "dept": "최정예아카데미 교육부", "duty": "교육과정 · 교재 · 수강생 관리", "room": "교육부",
     "presence": "online", "lastSeen": "12분 전", "todayDone": 4, "quotaUsed": 35, "quotaTotal": 120,
     "avgResp": "21초", "note": "교육 자료", "kind": "ai", "logo": "/brand/cjy-logo-sm.png"},
    {"id": "bui", "name": "부이", "emoji": "🐳", "color": "#5F86A0", "title": "개발실장", "dept": "개발실",
     "duty": "아키텍처 · API · 화면 구현", "room": "개발실", "presence": "idle", "lastSeen": "30분 전",
     "todayDone": 3, "quotaUsed": 71, "quotaTotal": 120, "avgResp": "26초", "note": "개발실", "kind": "ai"},
    {"id": "keyring", "name": "키링", "emoji": "🐰", "color": "#B2717D", "title": "디자인·UX",
     "dept": "개발실", "duty": "UI/UX · 반응형 · QA", "room": "개발실", "presence": "idle",
     "lastSeen": "41분 전", "todayDone": 2, "quotaUsed": 29, "quotaTotal": 120, "avgResp": "34초",
     "note": "QA", "kind": "ai"},
    {"id": "muse", "name": "뮤즈", "emoji": "🎨", "color": "#9B8AA6", "title": "크리에이티브 실장",
     "dept": "콘텐츠·기획실", "duty": "콘텐츠 · 디자인 · 기획", "room": "콘텐츠·기획실", "presence": "online",
     "lastSeen": "2분 전", "todayDone": 2, "quotaUsed": 12, "quotaTotal": 120, "avgResp": "23초",
     "note": "브랜드 문구", "kind": "ai"},
    {"id": "custom-abc123", "name": "테스트직원", "emoji": "🧑‍💼", "color": "#B98A6B", "title": "직원",
     "dept": "총무팀", "duty": "총무", "room": "총무팀", "presence": "offline", "lastSeen": "어제",
     "todayDone": 0, "quotaUsed": 0, "quotaTotal": 0, "avgResp": "—", "note": "추가한 직원", "kind": "human",
     "custom": True},
]
V5_TASKS = [{"id": "t-old-1", "title": "옛 저장본 업무", "dept": "지휘실", "assignee": "jay",
             "status": "backlog", "due": "이번 주", "priority": "normal"}]


def main():
    with sync_playwright() as p:
        browser = p.chromium.launch()

        # ---------- 1) 새 브라우저 ----------
        ctx = browser.new_context(viewport={"width": 1280, "height": 1000}, locale="ko-KR")
        page = ctx.new_page()
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(BASE, wait_until="networkidle")
        page.wait_for_timeout(1200)

        page.get_by_role("button", name="비서현황").first.click()
        page.wait_for_timeout(900)

        body = page.inner_text("body")
        check("새 브라우저 · 조직도에 서제이 부팀장 표시", "서제이 · 부팀장" in body, "")
        check("새 브라우저 · 조직도 경로 문구", "서제이 부팀장 → 부서" in body, "")
        # 제이 팀장 카드가 서제이보다 위에 있는지 (DOM 순서)
        order = page.evaluate("""() => {
            const txt = document.body.innerText;
            return [txt.indexOf('제이 · 팀장'), txt.indexOf('서제이 · 부팀장'), txt.indexOf('쾌적하마 사업부')];
        }""")
        check("팀장 → 부팀장 → 부서 순서", 0 <= order[0] < order[1] < order[2], order)
        shot(page, "01_staff_new_org")

        # 비서현황 카드
        card = page.locator("section", has_text="서제이").first
        check("비서현황 카드 · 담당 업무", "사무총괄 · 예약하마 PC 관제" in body, "")
        check("비서현황 카드 · 지휘실", body.count("지휘실") >= 2, body.count("지휘실"))
        page.evaluate("() => window.scrollTo(0, document.body.scrollHeight*0.45)")
        page.wait_for_timeout(400)
        shot(page, "02_staff_new_cards")

        st = staff_from_storage(page)
        ids = [s["id"] for s in st["staff"]]
        check("새 브라우저 저장본 · 기본 7명 + 순서", ids == ["jay", "seojay", "nicehama", "cjy", "bui", "keyring", "muse"], ids)
        check("저장본 version = 6", st["version"] == 6, st["version"])

        # 회의실 멤버·멘션
        page.get_by_role("button", name="회의실").first.click()
        page.wait_for_timeout(1200)
        mbody = page.inner_text("body")
        check("회의실 · 멤버 목록에 서제이", "서제이" in mbody, "")
        shot(page, "03_meeting_room")

        # 작업실 담당자 드롭다운
        page.get_by_role("button", name="작업실").first.click()
        page.wait_for_timeout(900)
        page.get_by_role("button", name="새 업무").first.click()
        page.wait_for_timeout(500)
        opts = page.eval_on_selector_all("select[aria-label='담당 비서'] option", "els => els.map(e => [e.value, e.textContent])")
        check("작업실 담당자 드롭다운에 서제이", ["seojay", "서제이"] in opts, opts)
        check("드롭다운 순서 제이 바로 아래", [o[0] for o in opts][:2] == ["jay", "seojay"], [o[0] for o in opts])
        shot(page, "04_workroom_assignee")

        # 지휘실에서 지시하기 받는 사람
        page.get_by_role("button", name="오피스 맵").first.click()
        page.wait_for_timeout(800)
        page.get_by_role("button", name="지휘실에서 지시하기").first.click()
        page.wait_for_timeout(600)
        dlg = page.get_by_role("dialog")
        check("지시하기 받는 사람에 서제이", "서제이" in dlg.inner_text(), "")
        shot(page, "05_dispatch_targets")
        page.get_by_role("button", name="닫기").first.click()
        page.wait_for_timeout(500)

        # 오피스 맵 지휘실 occupants
        page.locator('button[aria-label^="지휘실"]').first.click()
        page.wait_for_timeout(500)
        check("오피스 맵 지휘실에 서제이", "서제이 · 부팀장" in page.inner_text("body"), "")
        shot(page, "06_map_command")

        # AI한도 목록
        page.get_by_role("button", name="AI한도").first.click()
        page.wait_for_timeout(700)
        check("AI한도 · 서제이", "서제이" in page.inner_text("body"), "")

        # 서버(로컬 데모 저장소)도 seojay 를 아는지 — /api/ping 은 기본 멤버 목록(STAFF)으로 검증합니다.
        # 이름을 보내지 않아도 서버가 기본 멤버 목록에서 찾아내면 seojay 를 아는 것입니다.
        ping = page.request.post(API_BASE + "/api/ping", data={"staff": "seojay"})
        pj = ping.json()
        check("API /api/ping · seojay 인식", bool(pj.get("ok")) and pj.get("staff") == "seojay", {k: pj.get(k) for k in ("ok", "mode", "id", "staff")})
        unknown = page.request.post(API_BASE + "/api/ping", data={"staff": "no-such-staff"})
        check("API /api/ping · 모르는 id 거부", unknown.status == 400, unknown.status)

        check("콘솔 오류 없음", len(errors) == 0, errors[:3])
        ctx.close()

        # ---------- 2) v5 저장본 마이그레이션 ----------
        ctx2 = browser.new_context(viewport={"width": 430, "height": 950}, locale="ko-KR")
        page2 = ctx2.new_page()
        state = {
            "state": {
                "staff": V5_STAFF,
                "messages": {},
                "tasks": V5_TASKS,
                "memos": [],
                "pings": {"jay": 2},
                "lastRoom": "nicehama",
                "pendingTaskDeletes": [],
            },
            "version": 5,
        }
        page2.add_init_script(
            "localStorage.setItem('pickle-office-v1', %s);" % json.dumps(json.dumps(state, ensure_ascii=False))
        )
        errs2 = []
        page2.on("pageerror", lambda e: errs2.append(str(e)))
        page2.goto(BASE, wait_until="networkidle")
        page2.wait_for_timeout(1500)
        page2.get_by_role("button", name="비서현황").first.click()
        page2.wait_for_timeout(900)

        st2 = staff_from_storage(page2)
        ids2 = [s["id"] for s in st2["staff"]]
        check("v5 저장본 → 서제이 자동 합쳐짐", "seojay" in ids2, ids2)
        check("v5 저장본 → 제이 바로 아래", ids2[:2] == ["jay", "seojay"], ids2)
        check("v5 저장본 → custom 멤버 유지", "custom-abc123" in ids2, ids2)
        check("v5 저장본 → version 6 로 올라감", st2["version"] == 6, st2["version"])
        jay = next(s for s in st2["staff"] if s["id"] == "jay")
        check("v5 저장본 → 저장값(사용량) 유지", jay["quotaUsed"] == 77 and jay["lastSeen"] == "3분 전", jay["quotaUsed"])
        check("v5 저장본 → 직책 정의 갱신", jay["title"] == "팀장" and jay["note"] != "옛 저장본 문구", jay["note"][:20])
        seo = next(s for s in st2["staff"] if s["id"] == "seojay")
        check("v5 저장본 → 서제이 정의", seo["title"] == "부팀장" and seo["duty"] == "사무총괄 · 예약하마 PC 관제", seo["duty"])
        check("v5 저장본 → 옛 업무 카드 유지", any(t["id"] == "t-old-1" for t in st2["tasks"]), len(st2["tasks"]))
        check("v5 저장본 화면에 서제이", "서제이 · 부팀장" in page2.inner_text("body"), "")
        shot(page2, "07_legacy_mobile_org")

        # 새로고침 후에도 유지
        page2.reload(wait_until="networkidle")
        page2.wait_for_timeout(1200)
        st3 = staff_from_storage(page2)
        check("새로고침 후 서제이 유지", [s["id"] for s in st3["staff"]][:2] == ["jay", "seojay"], [s["id"] for s in st3["staff"]])
        check("v5 마이그레이션 콘솔 오류 없음", len(errs2) == 0, errs2[:3])
        ctx2.close()
        browser.close()

    with open(os.path.join(OUT, "report.json"), "w") as f:
        json.dump(report, f, ensure_ascii=False, indent=2)
    failed = [c for c in report["checks"] if not c["ok"]]
    print("\n%d checks · %d failed" % (len(report["checks"]), len(failed)))
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
