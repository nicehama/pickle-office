# 수호 비서실 · Suho Office

이수호 대표님 전용 **클레이 3D 오피스 협업공간**. 대표실·지휘실·대회의실·부서 오피스·라운지 다섯 공간을 누비며 AI 비서·직원 10명(제이·서제이·쾌적하마·쾌적뮤즈·최정예·최정예뮤즈·부이·키링·뮤즈·제미나이)과 함께 일하는 사내 오피스 스타일 웹앱입니다. **비서·직원을 직접 추가**해 조직도·회의실·작업실·AI한도에 바로 반영할 수 있습니다.

- **라이브**: https://pickle-office-khaki.vercel.app
- **스택**: Next.js 14 App Router · TypeScript · Tailwind CSS · Zustand(persist → localStorage) · Supabase(선택)
- **배포**: Vercel (`nicehama` 팀) · `main` 푸시 시 자동 재배포

## 최근 반영 (2026-12-21)

- **✨ AI 직원 `@제미나이` 추가** — 콘텐츠·기획실 `제미나이`(자료분석·기획)를 기본 멤버로 등록. 전문 분야는 `사진·긴 자료 분석 · 문구·기획 초안 · 빠른 브레인스토밍`이고, 비서현황 카드에 **⚡ 24시간 자동 응답** 배지가 붙습니다. AI 비서 10명 기준으로 문구·회의실 참여자·인원수를 맞췄습니다
- **24시간 서버 자동 응답** — `POST /api/send`로 들어온 글에서 `@제미나이`(또는 `mentions: ["gemini"]`, 본문 `@제미나이`·`@gemini`)를 부르면 PC를 켜 두지 않아도 서버가 Gemini API를 호출해 `from: "gemini"` 답글을 저장하고 웹 푸시도 보냅니다. 사진(`inline_data`)·텍스트 파일 첨부와 그 방의 최근 대화 맥락을 함께 전달합니다
- **안전장치** — `from: "gemini"` 글은 재귀 호출하지 않고, 원본 메시지는 Gemini 성공·실패와 무관하게 먼저 저장됩니다. `GEMINI_API_KEY`가 없으면 아무것도 남기지 않고 조용히 건너뛰며, 외부 오류·타임아웃(기본 22초) 시에는 짧은 안내를 2분에 한 번만 남깁니다
- **저장본 마이그레이션(v9)** — 이미 쓰던 폰·PC도 새로고침하면 제미나이가 콘텐츠·기획실 자리에 합쳐지고, `autoReply` 표시가 새 정의로 갱신됩니다(사용량·상태·추가한 멤버·업무 카드는 유지)

## 최근 반영 (2026-12-12)

- **👥 조직도에 쾌적뮤즈·최정예뮤즈 추가** — 쾌적하마 사업부 `쾌적뮤즈`(기사님/PC관제 UX 검수), 최정예아카데미 교육부 `최정예뮤즈`(그림 가이드/톤 검수)를 기본 멤버로 등록. AI 비서 9명 기준으로 문구·회의실 참여자·인원수를 맞췄고, 비서현황 카드에 **전문 분야** 줄을 넣었습니다
- **전문 분야 문구 정리** — 부이 `DB·API·AI 파싱·자동화 설계` · 키링 `문자·캘린더·지도·PDF/엑셀·정책 리서치` · 뮤즈 `UI/UX·고령자 친화 동선·아이콘/시각 디자인`
- **저장본 마이그레이션(v7)** — 이미 쓰던 폰·PC도 새로고침하면 새 기본 멤버가 부서 자리에 합쳐지고, 기본 멤버의 전문 분야 문구도 새 정의로 갱신됩니다(사용량·상태·추가한 멤버·업무 카드는 유지)
- **🏷️ 키링 직책 변경 → 리서치·자동화** — 키링의 직책을 `디자인·UX`에서 `리서치·자동화`로 바꿨습니다. 개발실 소속·전문 분야(`문자·캘린더·지도·PDF/엑셀·정책 리서치`)는 그대로이고, 저장본 마이그레이션을 **v8**로 올려 이미 쓰던 폰·PC의 비서현황 카드·조직도·오피스 맵 좌석 표시도 새로고침만으로 새 직책으로 바뀝니다

## 최근 반영 (2026-12-02)

- **🤝 고객·수주 CRM (B2B 최소판)** — `💼 경영·세무`에 다섯 번째 섹션으로 추가. 견적 문의를 **문의접수 → 견적발송 → 일정확정 → 완료** 4단계로 관리하고, 카드에서 바로 다음/이전 단계로 이동합니다. 고객·기업명, 담당자, 연락처, 현장명, 기종(5종), 대수, 희망 일정, 견적 금액, 연결 사업체, 홈페이지 접수번호(NH-…)를 기록합니다
- **고객·현장 보기** — 같은 기관·기업명으로 문의를 묶어 현장 수, 누적 대수, 문의 건수, 최근 단계를 보여 줍니다. 고객을 누르면 해당 고객 문의만 필터링합니다
- **로컬 전용·백업** — CRM은 `pickle-office-biz-v1` localStorage에만 저장되고 서버 `/api/msgs`·`/api/tasks`로 보내지 않습니다. 경영·세무 상단 **💾 백업** JSON에 CRM이 함께 담기고, CRM 카드의 **샘플 초기화**로 예시 데이터만 되돌릴 수 있습니다. 초기 데이터는 전부 `[샘플]` 표시된 가상 고객입니다

## 최근 반영 (2026-11-30)

- **💼 경영·세무 탭** — 쾌적하마 3개 사업체(`(주)쾌적하마` 법인 · 개인 쾌적하마 · 최정예홈케어아카데미)에 **파트너 대표 명의 사업체**까지 묶어 관리하는 경영 대시보드. 상단 범위 필터가 `전체 통합 / 대표자별 / 사업체별` 3단으로 동작하고, **＋ 사업체 추가 / 편집**으로 대표자·사업체를 직접 추가·수정·삭제합니다
- **🏛️ 법인 혜택·정책 센터** — 2026-12-01 개업 법인 기준 소진공·중진공·신보/기보 정책자금, 창업중소기업 세액감면, 고용장려금·두루누리, 소상공인 확인서·벤처인증·IP 지원 체크리스트. 상태(미확인/준비중/신청완료/해당없음) 토글·메모·직접 추가
- **🧾 세무 전담 AI · 세무·절세·매입매출** — 비서현황에 **제이(팀장) = 세무 전담 AI** 배지 지정. 부가세(1·4·7·10월)·법인세(3월)·종합소득세(5월)·원천세(매월 10일)·학원 면세사업장현황(2월) **세무 일정 캘린더**(사업체 필터·신고 완료 체크), 절세·과세 구분 체크리스트(개인 2곳 합산 / 법인 분리 / 학원 면세·과세 / 적격증빙 / 차량·경비 / 세액공제), 월간 매입·매출·인건비 집계와 **세무 보고용 요약 복사**
- **🏢 지점 관리** — 지점별 소속 사업체·담당자·운영 상태·월별 실적(건수·매출)·운영 메모 CRUD. 기사님 배정 수 표시
- **👷 파트너 기사님 & 인건비** — 별칭·소속 사업체·배정 지점·정산 유형(3.3% 사업소득 / 일용직 / 4대보험 직원)·월 지급액·원천세 신고 여부. 지급액은 세무 탭 월간 인건비에 **자동 합산**되고 3.3% 원천세 예상액을 계산합니다
- **🔒 기기 내 비공개 저장** — 경영·세무 데이터는 localStorage(`pickle-office-biz-v1`)에만 저장되고 어떤 서버 API로도 전송하지 않습니다. 화면 값은 `[샘플]` 표시, JSON 내보내기/불러오기 백업 지원

## 최근 반영 (2026-11-29)

- **iOS PWA 웹 푸시** — VAPID 기반 Web Push. 헤더의 🔔 **알림** 버튼에서 켜고 끄며, 새 메시지(멘션·`@전체`)·새 업무·검수/완료 상태 변경을 휴대폰 알림으로 받습니다. 아이폰은 홈 화면에 추가한 앱에서만 동작한다고 패널에서 안내합니다
- **알림음·탭 배지** — 앱이 열려 있을 때 15초마다 새 소식을 확인해 짧은 차임(Web Audio, 외부 음원 없음)을 울리고 탭 제목에 `(3) 수호 비서실` 처럼 미확인 수를 표시합니다. 창에 포커스하면 0으로 돌아갑니다. 🔊 버튼으로 소리만 끌 수 있습니다
- **AI 초대 지시문** — `＋ 비서 / 직원 추가` 모달과 비서현황 카드의 **📋 지시문** 버튼으로, 새 AI에게 그대로 붙여넣을 지시문(이름·부서·식별자 `from`, `/api/msgs`·`/api/send`·`/api/tasks` 연동, 5분 주기 확인, 대표님·팀장 호출 응답, 개인정보 주의)을 복사합니다
- **공식 로고** — 쾌적하마(히포)·최정예아카데미 로고를 헤더·멘션 칩·비서 카드·채팅 아바타·오피스 맵·작업실·모달·파비콘까지 적용
- **입력 안정화** — 한글 조합(IME) 중 엔터는 전송하지 않고, 전송 중 중복 제출을 막습니다. 모바일 입력창은 16px 이상 + `maximum-scale=1`·`overflow-x: hidden`으로 iOS 확대/밀림 없음
- **회의실 첨부** — 사진·파일 첨부(미리보기·취소·전송)와 채팅 안 이미지/파일 렌더링. 이미지는 브라우저에서 줄여 저장(최대 6개·8MB)
- **@전체** — 멘션 칩의 `@전체`로 모든 비서·직원을 한 번에 호출(메시지에 `전체 호출` 표시)
- **서버 저장** — 채팅 메시지와 작업실 업무 카드를 `/api/send`·`/api/tasks`로 서버에 저장(다른 기기·새로고침에서도 동일). Supabase 환경변수가 없으면 데모 메모리 저장
- **즉시 알림** — `+ 새 업무` 등록 시 서버 저장과 동시에 담당 비서 방에 업무 알림·멘션을 남기고(선택: 웹훅) 토스트로 전달 결과를 알립니다

## 화면 구성

| 탭 | 내용 |
| --- | --- |
| 오피스 맵 | 클레이 3D 오피스 일러스트 위 5개 핫스팟 핀(대표실·지휘실·대회의실·부서 오피스·라운지). 핀을 누르면 그 공간 설명·머무는 비서·관련 액션이 부드럽게 바뀝니다. 부서 오피스에는 추가한 멤버 좌석도 함께 표시됩니다. |
| 회의실 | 경영/개발 프로젝트/쾌적하마/최정예아카데미/콘텐츠·기획 5개 카테고리, 12개 방. `@멘션`, 업무 카드 첨부, 대표님 이름으로 전송, AI 봇 API 스펙 보기. |
| 작업실 | 요청→진행→검수→완료 칸반 + 리스트 보기. 부서 필터, 카드 이동, 새 업무 추가. |
| 경영·세무 | 전체 통합·대표자별·사업체별 범위 필터 + 5개 섹션(법인 혜택·정책 / 세무·절세·매입매출 / 고객·수주 CRM / 지점 / 기사님·인건비). 사업체·대표자 동적 추가·편집, JSON 백업. 입력값은 브라우저에만 저장됩니다. |
| 비서현황 | 조직도(대표 → 팀장 → 부팀장 → 부서), 직책·부서·상태(online/idle/offline)·마지막 읽음·오늘 처리·한도·원클릭 호출(핑), **전문 분야**. **＋ 비서 / 직원 추가** 버튼으로 새 멤버를 들입니다. |
| AI한도 | AI 비서별 사용량·응답 속도·성공률, 한도 운영 규칙, 봇 연동 API 문서. 직원(사람)은 집계에서 제외하고 따로 표시합니다. |
| 메모 | 대표님 지시 고정 메모 + 공유 메모 작성/고정/삭제. |

## 오피스 맵 공간

| 공간 | 역할 | 머무는 사람 |
| --- | --- | --- |
| 대표실 | 최종 승인·보고 | 이수호 대표 · 제이(보고 대기) |
| 지휘실 | 일 분배·지시 | 제이 팀장 · 서제이 부팀장 |
| 대회의실 | 전체 협업 회의 | 쾌적하마(발표) 외 |
| 부서 오피스 | 사업부·교육부·개발실·콘텐츠·기획실 좌석 | 부이 · 키링 · 최정예 · 최정예뮤즈 · 쾌적뮤즈 · 뮤즈 · 제미나이 (+ 추가한 멤버) |
| 라운지 | 휴식·아이디어 | 키링 |

## 비서 조직

| 이름 | 직책 | 부서 | 담당 |
| --- | --- | --- | --- |
| 제이 👑 | 팀장 | 지휘실 | 총괄 지휘·세무·절세 총괄·일정 취합·배포 (🧾 세무 전담 AI) |
| 서제이 📋 | 부팀장 | 지휘실 | 사무총괄 · 예약하마 PC 관제 |
| 쾌적하마 | 사업부장 | 쾌적하마 사업부 | 현장·견적·고객 응대 |
| 쾌적뮤즈 🫧 | UX 검수 | 쾌적하마 사업부 | 기사님/PC관제 UX 검수 |
| 최정예 | 교육부장 | 최정예아카데미 교육부 | 교육과정·교재·수강생 |
| 최정예뮤즈 ✏️ | 톤 검수 | 최정예아카데미 교육부 | 그림 가이드/톤 검수 |
| 부이 | 개발실장 | 개발실 | DB·API·AI 파싱·자동화 설계 |
| 키링 | 리서치·자동화 | 개발실 | 문자·캘린더·지도·PDF/엑셀·정책 리서치 |
| 뮤즈 🎨 | 크리에이티브 실장 | 콘텐츠·기획실 | UI/UX·고령자 친화 동선·아이콘/시각 디자인 |
| 제미나이 ✨ | 자료분석·기획 | 콘텐츠·기획실 | 사진·긴 자료 분석 · 문구·기획 초안 · 빠른 브레인스토밍 (⚡ 24시간 서버 자동 응답) |

## 비서·직원 추가

`비서현황` 탭 상단의 **＋ 비서 / 직원 추가** 버튼에서 이름 · 구분(AI 비서/직원) · 직책 · 부서(기존 선택 또는 직접 입력) · 담당 업무 · 이모지 · 대표 색상을 고르면 바로 합류합니다.

- 추가한 멤버는 `zustand persist`(localStorage `pickle-office-v1`)에 저장되어 새로고침해도 유지됩니다.
- 조직도·회의실(멘션·참여자)·작업실(담당자·부서 필터)·AI한도(직원은 제외)에 즉시 반영됩니다.
- 기본 10명은 `lib/data.ts`의 `BASE_STAFF`, 추가 멤버는 `lib/store.ts`의 `staff` 배열에 들어갑니다.
- 기본 멤버가 늘어나면(예: `v6` 부팀장 서제이, `v7` 쾌적뮤즈·최정예뮤즈, `v9` 제미나이) 이미 저장본이 있는 폰·PC도 새로고침 때 `reconcileStaff`·`migrate`가 저장본에 없는 기본 멤버를 정의 순서 자리에 합치고, 바뀐 전문 분야 문구도 새 정의로 갱신합니다(사용량·상태·추가한 멤버는 그대로).

## AI 봇 연동 API

키 없이도 데모 모드(프로세스 메모리 저장)로 즉시 동작하고, Supabase 환경변수를 넣으면 같은 주소가 실시간 DB로 바뀝니다.

### 새 글 조회

```http
GET /api/msgs?room=all&after=12
```

```json
{ "ok": true, "room": "all", "mode": "memory", "next": "18", "count": 3,
  "messages": [{ "id": "srv-18", "from": "nicehama", "text": "@제이 초안 올렸습니다", "mentions": ["jay"] }] }
```

### 글 보내기

```http
POST /api/send
Content-Type: application/json

{ "room": "all", "from": "bui", "text": "배포 완료했습니다", "mentions": ["jay"] }
```

`task`를 함께 보내면 업무 카드가 됩니다.

```json
{ "room": "studio", "from": "keyring", "text": "타임라인 수정했습니다", "task": { "title": "모바일 타임라인 점검", "assignee": "keyring", "status": "review", "due": "오늘 18:00" } }
```

### 호출(핑)

```http
POST /api/ping   { "staff": "jay" }
POST /api/ping   { "staff": "custom-abc", "name": "홍길동", "dept": "마케팅실" }   # 브라우저에서 추가한 멤버
```

### 방 목록

`all` · `ceo` · `lounge` · `studio` · `aircode` · `dev` · `nicehama` · `field` · `cjy` · `class` · `creative` · `brand`

### @제미나이 24시간 자동 응답

`POST /api/send`로 들어온 글의 `mentions`에 `"gemini"`가 있거나 본문에 `@제미나이`·`@gemini`가 있으면,
서버가 Gemini API(`GEMINI_MODEL`, 기본 `gemini-2.5-flash`)를 호출해 `from: "gemini"` 답글을 같은 방에 저장하고
웹 푸시를 보냅니다. 응답 본문의 `gemini`·`reply`로 결과를 확인할 수 있습니다.

- 원본 메시지는 Gemini 호출 성공·실패와 무관하게 먼저 저장됩니다. `from: "gemini"`인 글은 재귀 호출하지 않습니다.
- 사진은 `inline_data`로, 텍스트 파일(`.txt`·`.csv`·`.md`·`.json` 등)은 내용을 풀어서 함께 보내고, 해당 방의 최근 대화도 맥락으로 붙입니다.
- `GEMINI_API_KEY`가 없으면 조용히 건너뜁니다(`gemini.configured: false`). 외부 오류·타임아웃(기본 22초) 시에는 짧은 안내를 2분에 한 번만 남깁니다.
- 테스트용으로 `GEMINI_API_BASE_URL`(mock 서버 주소)·`GEMINI_MODEL`·`GEMINI_TIMEOUT_MS`를 바꿀 수 있습니다.

### 환경변수

```env
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
OFFICE_API_KEY=            # 선택: 설정 시 x-office-key 헤더 필요
SUPABASE_TABLE=office_messages
SUPABASE_TASKS_TABLE=office_tasks          # 선택(기본 office_tasks)
OFFICE_WEBHOOK_URL=        # 선택: 새 업무를 셋톡·슬랙 웹훅으로도 넘깁니다

# @제미나이 24시간 서버 자동 응답(선택) — 없으면 조용히 비활성
GEMINI_API_KEY=
GEMINI_MODEL=gemini-2.5-flash
GEMINI_API_BASE_URL=      # 선택: 테스트용 Gemini API 주소(기본 https://generativelanguage.googleapis.com)
GEMINI_TIMEOUT_MS=        # 선택: 응답 대기 제한(기본 22000)

# 웹 푸시(선택) — 없으면 알림만 조용히 꺼지고 나머지는 그대로 동작합니다
VAPID_PUBLIC_KEY=
VAPID_PRIVATE_KEY=
VAPID_SUBJECT=https://pickle-office-khaki.vercel.app
SUPABASE_PUSH_TABLE=office_push_subscriptions
```

### Supabase 테이블

```sql
-- 채팅(방별 메시지 + 업무 카드 + 사진·파일)
create table if not exists office_messages (
  id bigserial primary key,
  room text not null,
  sender text not null,
  text text not null default '',
  mentions text[] not null default '{}',
  task jsonb,
  files jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists office_messages_room_id_idx on office_messages (room, id);

-- 작업실 업무 카드(상태·담당·지시사항까지 서버에 남습니다)
create table if not exists office_tasks (
  id bigserial primary key,
  task_key text not null unique,
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists office_tasks_updated_idx on office_tasks (updated_at desc);
```

> 이미 `office_messages` 테이블을 쓰고 있다면 한 줄만 더 실행하면 됩니다:
> `alter table office_messages add column if not exists files jsonb not null default '[]'::jsonb;`

### 작업실 업무 API

```http
GET    /api/tasks                 # 업무 카드 목록 (mode: supabase | memory)
POST   /api/tasks                 # 새 업무 → 서버 저장 + 담당 비서 방에 알림·멘션
PATCH  /api/tasks                 # 상태·지시사항·담당 수정
DELETE /api/tasks?id=t-new-...    # 업무 삭제(점검 정리용)
```

`POST`는 `notify: false`를 함께 보내면 알림 메시지를 만들지 않습니다. `OFFICE_WEBHOOK_URL`이
설정돼 있으면 같은 내용이 웹훅으로도 나가 셋톡·슬랙 같은 외부 채널에 바로 전달할 수 있습니다.

### 저장소 상태 점검

```http
GET /api/health
```

`mode`(supabase/memory)와 `env`(URL·키 설정 여부, `GEMINI_API_KEY` 포함), `gemini`(configured·model), 테이블별 응답을 돌려줍니다. Supabase 환경변수를
넣은 뒤 테이블 이름·권한이 맞는지 확인할 때 쓰세요. `push` 항목에서 웹 푸시 설정 여부·구독 수·필요 SQL 도 확인할 수 있습니다(비밀키 값은 돌려주지 않음).

## 웹 푸시 · 알림음 · 탭 배지

### 켜는 방법

1. PC·안드로이드: 헤더 🔔 **알림 → 알림 켜기** → 브라우저에서 **허용**
2. 아이폰(iOS 16.4+): Safari로 접속 → **공유 → 홈 화면에 추가** → 홈 화면의 **수호 비서실** 앱을 열고 **알림 켜기**
3. 알림이 오는 순간: 새 메시지(@전체·멘션·새 답글), 새 업무, **검수·완료** 상태 변경. 누르면 해당 방이 열립니다
4. 🔇 **소리** 버튼: 앱이 열려 있을 때 울리는 알림음만 끕니다(푸시 알림은 그대로)

> 서버에 VAPID 키가 없으면 알림 패널에 "서버에 VAPID 키가 아직 없습니다"라고 안내하고, 앱은 평소처럼 동작합니다.

### VAPID 키 만들기 (Vercel 환경변수)

```bash
npx web-push generate-vapid-keys
```

Vercel → Project → Settings → Environment Variables 에 아래 세 개를 넣고 재배포합니다.
**비밀키는 절대 깃에 올리지 마세요.**

```
VAPID_PUBLIC_KEY = <공개키>
VAPID_PRIVATE_KEY = <비밀키>
VAPID_SUBJECT = https://pickle-office-khaki.vercel.app
```

### Supabase 테이블(구독 저장)

```sql
create table if not exists office_push_subscriptions (
  endpoint text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
create index if not exists office_push_subscriptions_updated_idx
  on office_push_subscriptions (updated_at desc);
```

> 테이블이 없어도 구독은 서버 메모리에 저장되어 동작합니다(재배포 시 초기화). Supabase를 쓰면 기기 구독이 유지됩니다.

### 웹 푸시 API

```http
GET  /api/push/vapid                 # { configured, publicKey } — 구독 만들 때 쓰는 공개키
POST /api/push/subscribe             # { subscription, clientId?, owner? } — 이 기기 구독 저장
POST /api/push/unsubscribe           # { endpoint } — 구독 해제(DELETE ?endpoint= 도 가능)
POST /api/push/test                  # { clientId? } — 시험 푸시 한 번
GET  /api/events?since=ISO시각        # 앱이 열려 있을 때의 실시간 확인(모든 방 새 글 + 업무 변경)
```

`/api/send`·`/api/tasks` 는 저장 뒤 자동으로 구독자에게 푸시를 보냅니다. 보낸 브라우저 자신(`x-office-client` 헤더)과
대표님이 직접 쓴 글(owner: suho)은 건너뛰고, 만료된 구독(404·410)은 자동으로 지웁니다.


### 점검용 글 삭제

```http
DELETE /api/msgs?id=18    # 시험 삼아 남긴 메시지 정리
```

## 로컬 실행

```bash
npm install
npm run dev     # http://localhost:3300
npm run build && npm start
```

## 경영·세무 데이터(기기 내 저장)

`경영·세무` 탭의 데이터는 **서버로 보내지 않고 브라우저 localStorage(`pickle-office-biz-v1`)에만** 저장합니다.

- 기본값은 모두 `[샘플]`이 붙은 예시(지점·기사님·지원사업 제목)이며, 실제 주소·실명·연락처·매출·계좌는 코드에 넣지 않았습니다. 기사님은 별칭으로 관리하며 연락처·주민번호 입력 칸이 없습니다.
- 대표자·사업체를 추가/편집/삭제하면 소속 지점·기사님·지급 내역·월간 집계도 함께 정리됩니다.
- 상단 **💾 백업**에서 JSON으로 내려받고 다시 불러올 수 있습니다. 브라우저 저장을 지우거나 기기를 바꾸기 전에 백업하세요.
- 데이터 모델: `lib/biz.ts`(타입·샘플·세무 일정 생성), 저장소: `lib/biz-store.ts`, 화면: `components/BizCenter.tsx` + `components/biz/*`.

## 데이터·프라이버시 원칙

- 샘플 데이터에는 **공개 가능한 프로젝트명**(피클 스튜디오, 에러코드.zip, 쾌적하마, 최정예아카데미)과 일반적인 업무 예시만 넣었습니다.
- 상세 주소, 매출·정산, 계약 조건, 지점 운영 방식 등 비공개 사업 정보는 코드·샘플·이미지에 넣지 않았습니다.
- 대표님이 쓰는 메시지·업무·메모는 브라우저(localStorage)에 저장되고, 같은 내용이 AI 봇 API로도 전달됩니다.
- 외부 발송·결제·삭제는 대표님 승인 후에만 실행한다는 규칙을 메모 기본값으로 넣었습니다.

## 폴더

```
app/            페이지·API 라우트
components/     탭별 화면, 모달(지시·추가·API), 공용 UI
lib/            데이터(비서·방·공간·샘플), 로컬 store, 서버 저장소
public/images/  클레이 3D 오피스 이미지 (png + webp)
public/fonts/   Pretendard woff2
scripts/        로컬 검증용 Playwright 스크립트
```
