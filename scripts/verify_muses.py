"""쾌적뮤즈·최정예뮤즈 기본 멤버 추가 + 부이·키링·뮤즈 전문 분야 문구 정리 검증.

사용:
    BASE=http://localhost:3311 OUT=/workspace/work/pickle-office/verify-muses python3 scripts/verify_muses.py
    BASE=https://pickle-office-khaki.vercel.app OUT=/workspace/downloads/2026-12-12/live python3 scripts/verify_muses.py

- 라이브에는 아무것도 남기지 않습니다(업무·메시지 생성 없음, /api/ping 은 로컬 데모 저장소에서만 호출).

확인 항목
1) 새 브라우저(localStorage 없음): 조직도·비서현황 카드에 쾌적뮤즈·최정예뮤즈, 전문 분야 문구, 인원수 9명
2) 저장본 기본 9명 순서·version 8·기본 멤버 직책(키링 리서치·자동화)
3) 회의실 참여자·멘션, 작업실 담당자 드롭다운, 지휘실 지시 대상
4) API /api/ping 이 새 멤버 id 를 아는지
5) v6 저장본(서제이까지 있음, 뮤즈 2명 없음, 옛 전문 분야 문구·옛 키링 직책): 새로고침 후 자동 삽입·문구 갱신·저장값 유지
6) v7 저장본(키링 직책 디자인·UX): 새로고침 후 직책만 리서치·자동화로, 부서·방·전문 분야·사용량은 유지
"""
import json
import os
import sys

from playwright.sync_api import sync_playwright

BASE = os.environ.get("BASE", "http://localhost:3311").rstrip("/")
# playwright 의 request API 가 localhost 를 풀지 못하는 환경이 있어 IP 로 바꿔 부릅니다.
API_BASE = BASE.replace("//localhost", "//127.0.0.1")
OUT = os.environ.get("OUT", os.path.join(os.getcwd(), "verify-muses"))
# READONLY=1: 라이브 확인용 — 쓰기(POST·PATCH·DELETE)를 브라우저에서 모두 막고,
# 저장본 마이그레이션 시험(가짜 업무 카드)은 건너뜁니다. 라이브 DB에 아무것도 남기지 않습니다.
READONLY = os.environ.get("READONLY") == "1"
LOCAL = "127.0.0.1" in API_BASE or "localhost" in API_BASE
os.makedirs(OUT, exist_ok=True)
report = {"checks": [], "shots": [], "notes": []}


def block_writes(context):
    def handler(route):
        if route.request.method in ("POST", "PATCH", "PUT", "DELETE"):
            route.abort()
        else:
            route.continue_()

    context.route("**/api/**", handler)

EXPECTED_ORDER = [
    "jay", "seojay", "nicehama", "hamamuse", "cjy", "cjymuse", "bui", "keyring", "muse",
]
DUTY = {
    "hamamuse": "기사님/PC관제 UX 검수",
    "cjymuse": "그림 가이드/톤 검수",
    "bui": "DB·API·AI 파싱·자동화 설계",
    "keyring": "문자·캘린더·지도·PDF/엑셀·정책 리서치",
    "muse": "UI/UX·고령자 친화 동선·아이콘/시각 디자인",
}
# 기본 멤버 직책(코드 정의) — 저장본이 옛 직책이어도 이 값으로 맞춰져야 합니다.
TITLE = {
    "jay": "팀장",
    "seojay": "부팀장",
    "nicehama": "사업부장",
    "hamamuse": "UX 검수",
    "cjy": "교육부장",
    "cjymuse": "톤 검수",
    "bui": "개발실장",
    "keyring": "리서치·자동화",
    "muse": "크리에이티브 실장",
}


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


# v6 저장본: 서제이까지 있고, 뮤즈 2명은 없고, 부이·키링·뮤즈는 옛 전문 분야 문구.
V6_STAFF = [
    {"id": "jay", "name": "제이", "emoji": "👑", "color": "#C98B97", "title": "팀장", "dept": "지휘실",
     "duty": "총괄 지휘 · 세무·절세 총괄 · 일정 취합·배포", "room": "지휘실", "presence": "online",
     "lastSeen": "3분 전", "todayDone": 9, "quotaUsed": 77, "quotaTotal": 120, "avgResp": "12초",
     "note": "옛 저장본 문구", "kind": "ai", "taxLead": True},
    {"id": "seojay", "name": "서제이", "emoji": "📋", "color": "#7FA7A0", "title": "부팀장", "dept": "지휘실",
     "duty": "사무총괄 · 예약하마 PC 관제", "room": "지휘실", "presence": "online",
     "lastSeen": "5분 전", "todayDone": 3, "quotaUsed": 44, "quotaTotal": 120, "avgResp": "15초",
     "note": "옛 저장본 문구", "kind": "ai", "deputy": True},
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
V6_TASKS = [{"id": "t-old-1", "title": "옛 저장본 업무", "dept": "지휘실", "assignee": "jay",
             "status": "backlog", "due": "이번 주", "priority": "normal"}]


def main():
    with sync_playwright() as p:
        browser = p.chromium.launch()

        # ---------- 1) 새 브라우저 ----------
        ctx = browser.new_context(viewport={"width": 1280, "height": 1000}, locale="ko-KR")
        if READONLY:
            block_writes(ctx)
        page = ctx.new_page()
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(BASE, wait_until="networkidle")
        page.wait_for_timeout(1400)

        check("탭 제목 · AI 비서 9명", "AI 비서 9명" in page.title(), page.title())

        page.get_by_role("button", name="비서현황").first.click()
        page.wait_for_timeout(1000)

        body = page.inner_text("body")
        check("새 브라우저 · 조직도에 쾌적뮤즈", "쾌적뮤즈" in body, "")
        check("새 브라우저 · 조직도에 최정예뮤즈", "최정예뮤즈" in body, "")
        check("조직도 경로 문구", "서제이 부팀장 → 부서" in body, "")
        check("인원수 표기 AI 9명", "AI 9명" in body, "")

        # 부서 타일 안에서 두 뮤즈가 자기 부서에 붙어 있는지 (DOM 텍스트 순서)
        order = page.evaluate("""() => {
            const txt = document.body.innerText;
            return {
              nice: txt.indexOf('쾌적하마 사업부'),
              hamamuse: txt.indexOf('쾌적뮤즈'),
              cjy: txt.indexOf('최정예아카데미 교육부'),
              cjymuse: txt.indexOf('최정예뮤즈'),
              dev: txt.indexOf('개발실'),
              content: txt.indexOf('콘텐츠·기획실'),
            };
        }""")
        check("부서 순서 · 쾌적하마 사업부 → 최정예아카데미 교육부",
              0 <= order["nice"] < order["cjy"] < order["dev"] < order["content"], order)
        check("두 뮤즈 표시 위치", order["hamamuse"] > 0 and order["cjymuse"] > 0, order)
        shot(page, "01_staff_new_org")

        # 비서현황 카드의 전문 분야 문구
        for sid, duty in DUTY.items():
            check("카드 전문 분야 · " + sid, ("전문 분야 · " + duty) in body, duty)
        check("카드 · 쾌적뮤즈 직책", "UX 검수 · 쾌적하마 사업부" in body, "")
        check("카드 · 최정예뮤즈 직책", "톤 검수 · 최정예아카데미 교육부" in body, "")
        check("카드 · 키링 직책 리서치·자동화", "리서치·자동화 · 개발실" in body, "")
        check("카드에 옛 키링 직책 없음", "디자인·UX" not in body, "디자인·UX" in body)
        page.evaluate("() => window.scrollTo(0, document.body.scrollHeight*0.30)")
        page.wait_for_timeout(400)
        shot(page, "02_staff_new_cards")
        page.evaluate("() => window.scrollTo(0, document.body.scrollHeight*0.60)")
        page.wait_for_timeout(400)
        shot(page, "03_staff_new_cards_lower")

        st = staff_from_storage(page)
        ids = [s["id"] for s in st["staff"]]
        check("새 브라우저 저장본 · 기본 9명 순서", ids == EXPECTED_ORDER, ids)
        check("저장본 version = 8", st["version"] == 8, st["version"])
        duties = {s["id"]: s.get("duty") for s in st["staff"]}
        check("저장본 · 새 멤버 담당 문구", all(duties.get(k) == v for k, v in DUTY.items()),
              {k: duties.get(k) for k in DUTY})
        titles = {s["id"]: s.get("title") for s in st["staff"]}
        check("저장본 · 기본 멤버 직책", all(titles.get(k) == v for k, v in TITLE.items()),
              {k: titles.get(k) for k in TITLE})

        # 회의실 멤버·멘션
        page.get_by_role("button", name="회의실").first.click()
        page.wait_for_timeout(1400)
        mbody = page.inner_text("body")
        check("회의실 · 쾌적뮤즈", "쾌적뮤즈" in mbody, "")
        check("회의실 · 최정예뮤즈", "최정예뮤즈" in mbody, "")
        shot(page, "04_meeting_room")

        # 작업실 담당자 드롭다운
        page.get_by_role("button", name="작업실").first.click()
        page.wait_for_timeout(1000)
        page.get_by_role("button", name="새 업무").first.click()
        page.wait_for_timeout(600)
        opts = page.eval_on_selector_all("select[aria-label='담당 비서'] option",
                                         "els => els.map(e => [e.value, e.textContent])")
        values = [o[0] for o in opts]
        check("작업실 담당자 드롭다운에 두 뮤즈",
              "hamamuse" in values and "cjymuse" in values, values)
        check("드롭다운 순서 (부서장 바로 뒤)", values[:6] == EXPECTED_ORDER[:6], values[:8])
        shot(page, "05_workroom_assignee")
        page.get_by_role("button", name="취소").first.click()
        page.wait_for_timeout(500)

        # 지휘실에서 지시하기 받는 사람
        page.get_by_role("button", name="오피스 맵").first.click()
        page.wait_for_timeout(900)
        page.get_by_role("button", name="지휘실에서 지시하기").first.click()
        page.wait_for_timeout(700)
        dlg = page.get_by_role("dialog")
        check("지시하기 받는 사람에 두 뮤즈",
              "쾌적뮤즈" in dlg.inner_text() and "최정예뮤즈" in dlg.inner_text(), "")
        shot(page, "06_dispatch_targets")
        page.get_by_role("button", name="닫기").first.click()
        page.wait_for_timeout(500)

        # 오피스 맵 부서 오피스 좌석
        page.locator('button[aria-label^="부서 오피스"]').first.click()
        page.wait_for_timeout(600)
        check("오피스 맵 부서 오피스에 두 뮤즈",
              "쾌적뮤즈 · UX 검수" in page.inner_text("body")
              and "최정예뮤즈 · 톤 검수" in page.inner_text("body"), "")
        shot(page, "07_map_dept")

        # AI한도
        page.get_by_role("button", name="AI한도").first.click()
        page.wait_for_timeout(800)
        abody = page.inner_text("body")
        check("AI한도 · 두 뮤즈", "쾌적뮤즈" in abody and "최정예뮤즈" in abody, "")
        shot(page, "08_ai_limits")

        # 서버(로컬 데모 저장소)가 새 멤버 id 를 아는지 — 라이브에서는 글이 남으므로 호출하지 않습니다.
        if LOCAL and not READONLY:
            for sid in ("hamamuse", "cjymuse"):
                ping = page.request.post(API_BASE + "/api/ping", data={"staff": sid})
                pj = ping.json()
                check("API /api/ping · " + sid,
                      bool(pj.get("ok")) and pj.get("staff") == sid,
                      {k: pj.get(k) for k in ("ok", "mode", "id", "staff")})
            unknown = page.request.post(API_BASE + "/api/ping", data={"staff": "no-such-staff"})
            check("API /api/ping · 모르는 id 거부", unknown.status == 400, unknown.status)
        else:
            report["notes"].append("READONLY: /api/ping 호출 생략(라이브 DB에 글을 남기지 않음)")

        check("콘솔 오류 없음", len(errors) == 0, errors[:3])
        ctx.close()

        if READONLY:
            report["notes"].append("READONLY: v6 저장본 마이그레이션 시험 생략(로컬 검증에서 38항목 통과)")
            browser.close()
            with open(os.path.join(OUT, "report.json"), "w") as f:
                json.dump(report, f, ensure_ascii=False, indent=2)
            failed = [c for c in report["checks"] if not c["ok"]]
            print("\n%d checks · %d failed (READONLY)" % (len(report["checks"]), len(failed)))
            sys.exit(1 if failed else 0)

        # ---------- 2) v6 저장본 마이그레이션 ----------
        ctx2 = browser.new_context(viewport={"width": 430, "height": 950}, locale="ko-KR")
        page2 = ctx2.new_page()
        state = {
            "state": {
                "staff": V6_STAFF,
                "messages": {},
                "tasks": V6_TASKS,
                "memos": [],
                "pings": {"jay": 2},
                "lastRoom": "nicehama",
                "pendingTaskDeletes": [],
            },
            "version": 6,
        }
        page2.add_init_script(
            "localStorage.setItem('pickle-office-v1', %s);" % json.dumps(json.dumps(state, ensure_ascii=False))
        )
        errs2 = []
        page2.on("pageerror", lambda e: errs2.append(str(e)))
        page2.goto(BASE, wait_until="networkidle")
        page2.wait_for_timeout(1600)
        page2.get_by_role("button", name="비서현황").first.click()
        page2.wait_for_timeout(1000)

        st2 = staff_from_storage(page2)
        ids2 = [s["id"] for s in st2["staff"]]
        check("v6 저장본 → 두 뮤즈 자동 합쳐짐", "hamamuse" in ids2 and "cjymuse" in ids2, ids2)
        check("v6 저장본 → 기본 9명 + custom 멤버 유지",
              ids2 == EXPECTED_ORDER + ["custom-abc123"], ids2)
        check("v6 저장본 → version 8 로 올라감", st2["version"] == 8, st2["version"])
        d2 = {s["id"]: s.get("duty") for s in st2["staff"]}
        check("v6 저장본 → 전문 분야 문구 갱신", all(d2.get(k) == v for k, v in DUTY.items()),
              {k: d2.get(k) for k in DUTY})
        t2 = {s["id"]: s.get("title") for s in st2["staff"]}
        check("v6 저장본 → 기본 멤버 직책 갱신(키링 리서치·자동화)",
              all(t2.get(k) == v for k, v in TITLE.items()), t2.get("keyring"))
        jay = next(s for s in st2["staff"] if s["id"] == "jay")
        seo = next(s for s in st2["staff"] if s["id"] == "seojay")
        check("v6 저장본 → 저장값(사용량) 유지",
              jay["quotaUsed"] == 77 and seo["quotaUsed"] == 44, (jay["quotaUsed"], seo["quotaUsed"]))
        check("v6 저장본 → 옛 업무 카드 유지", any(t["id"] == "t-old-1" for t in st2["tasks"]),
              len(st2["tasks"]))
        p2body = page2.inner_text("body")
        check("v6 저장본 화면에 두 뮤즈", "쾌적뮤즈" in p2body and "최정예뮤즈" in p2body, "")
        check("v6 저장본 화면에 전문 분야", "전문 분야 · 문자·캘린더·지도·PDF/엑셀·정책 리서치" in p2body, "")
        shot(page2, "09_legacy_mobile_org")

        # 새로고침 후에도 유지
        page2.reload(wait_until="networkidle")
        page2.wait_for_timeout(1300)
        st3 = staff_from_storage(page2)
        check("새로고침 후 두 뮤즈 유지",
              [s["id"] for s in st3["staff"]] == EXPECTED_ORDER + ["custom-abc123"],
              [s["id"] for s in st3["staff"]])
        check("v6 마이그레이션 콘솔 오류 없음", len(errs2) == 0, errs2[:3])
        ctx2.close()

        # ---------- 3) v7 저장본(키링 직책이 디자인·UX) → 직책만 새 정의로 ----------
        ctx3 = browser.new_context(viewport={"width": 1280, "height": 1000}, locale="ko-KR")
        page3 = ctx3.new_page()
        v7_staff = json.loads(json.dumps(V6_STAFF))
        v7_staff += [
            {"id": "hamamuse", "name": "쾌적뮤즈", "emoji": "🫧", "color": "#7FA7A0", "title": "UX 검수",
             "dept": "쾌적하마 사업부", "duty": "기사님/PC관제 UX 검수", "room": "쾌적하마 사업부",
             "presence": "online", "lastSeen": "5분 전", "todayDone": 2, "quotaUsed": 18,
             "quotaTotal": 120, "avgResp": "20초", "note": "옛 저장본 문구", "kind": "ai"},
            {"id": "cjymuse", "name": "최정예뮤즈", "emoji": "✏️", "color": "#C9A97C", "title": "톤 검수",
             "dept": "최정예아카데미 교육부", "duty": "그림 가이드/톤 검수", "room": "교육부",
             "presence": "online", "lastSeen": "6분 전", "todayDone": 1, "quotaUsed": 9,
             "quotaTotal": 120, "avgResp": "22초", "note": "옛 저장본 문구", "kind": "ai"},
        ]
        state7 = {
            "state": {"staff": v7_staff, "messages": {}, "tasks": V6_TASKS, "memos": [],
                      "pings": {}, "lastRoom": "all", "pendingTaskDeletes": []},
            "version": 7,
        }
        page3.add_init_script(
            "localStorage.setItem('pickle-office-v1', %s);" % json.dumps(json.dumps(state7, ensure_ascii=False))
        )
        errs3 = []
        page3.on("pageerror", lambda e: errs3.append(str(e)))
        page3.goto(BASE, wait_until="networkidle")
        page3.wait_for_timeout(1600)
        page3.get_by_role("button", name="비서현황").first.click()
        page3.wait_for_timeout(1000)

        st7 = staff_from_storage(page3)
        key7 = next(s for s in st7["staff"] if s["id"] == "keyring")
        check("v7 저장본 → version 8 로 올라감", st7["version"] == 8, st7["version"])
        check("v7 저장본 → 키링 직책 리서치·자동화", key7.get("title") == "리서치·자동화", key7.get("title"))
        check("v7 저장본 → 키링 부서·방·전문 분야 유지",
              key7.get("dept") == "개발실" and key7.get("room") == "개발실"
              and key7.get("duty") == "문자·캘린더·지도·PDF/엑셀·정책 리서치",
              (key7.get("dept"), key7.get("room"), key7.get("duty")))
        check("v7 저장본 → 키링 저장값(사용량) 유지", key7.get("quotaUsed") == 29, key7.get("quotaUsed"))
        p3body = page3.inner_text("body")
        check("v7 저장본 화면에 키링 · 리서치·자동화", "리서치·자동화 · 개발실" in p3body, "")
        check("v7 저장본 화면에 옛 직책 없음", "디자인·UX" not in p3body, "디자인·UX" in p3body)
        shot(page3, "10_legacy_v7_keyring")

        page3.reload(wait_until="networkidle")
        page3.wait_for_timeout(1300)
        st8 = staff_from_storage(page3)
        key8 = next(s for s in st8["staff"] if s["id"] == "keyring")
        check("v7 저장본 새로고침 후에도 리서치·자동화",
              st8["version"] == 8 and key8.get("title") == "리서치·자동화",
              (st8["version"], key8.get("title")))
        check("v7 마이그레이션 콘솔 오류 없음", len(errs3) == 0, errs3[:3])
        ctx3.close()
        browser.close()

    with open(os.path.join(OUT, "report.json"), "w") as f:
        json.dump(report, f, ensure_ascii=False, indent=2)
    failed = [c for c in report["checks"] if not c["ok"]]
    print("\n%d checks · %d failed" % (len(report["checks"]), len(failed)))
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
