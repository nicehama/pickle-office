# 수호 비서실 · Suho Office

이수호 대표님 전용 **클레이 3D 오피스 협업공간**. 대표실·지휘실·대회의실·부서 오피스·라운지 다섯 공간을 누비며 AI 비서·직원 6명(제이·쾌적하마·최정예·부이·키링·뮤즈)과 함께 일하는 사내 오피스 스타일 웹앱입니다. **비서·직원을 직접 추가**해 조직도·회의실·작업실·AI한도에 바로 반영할 수 있습니다.

- **라이브**: https://pickle-office-khaki.vercel.app
- **스택**: Next.js 14 App Router · TypeScript · Tailwind CSS · Zustand(persist → localStorage) · Supabase(선택)
- **배포**: Vercel (`nicehama` 팀) · `main` 푸시 시 자동 재배포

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
| 비서현황 | 조직도(대표 → 팀장 → 부서), 직책·부서·상태(online/idle/offline)·마지막 읽음·오늘 처리·한도·원클릭 호출(핑). **＋ 비서 / 직원 추가** 버튼으로 새 멤버를 들입니다. |
| AI한도 | AI 비서별 사용량·응답 속도·성공률, 한도 운영 규칙, 봇 연동 API 문서. 직원(사람)은 집계에서 제외하고 따로 표시합니다. |
| 메모 | 대표님 지시 고정 메모 + 공유 메모 작성/고정/삭제. |

## 오피스 맵 공간

| 공간 | 역할 | 머무는 사람 |
| --- | --- | --- |
| 대표실 | 최종 승인·보고 | 이수호 대표 · 제이(보고 대기) |
| 지휘실 | 일 분배·지시 | 제이 팀장 |
| 대회의실 | 전체 협업 회의 | 쾌적하마(발표) 외 |
| 부서 오피스 | 사업부·교육부·개발실·콘텐츠·기획실 좌석 | 부이 · 키링 · 최정예 · 뮤즈 (+ 추가한 멤버) |
| 라운지 | 휴식·아이디어 | 키링 |

## 비서 조직

| 이름 | 직책 | 부서 | 담당 |
| --- | --- | --- | --- |
| 제이 👑 | 팀장 | 지휘실 | 총괄 지휘·일정 취합·배포 |
| 쾌적하마 | 사업부장 | 쾌적하마 사업부 | 현장·견적·고객 응대 |
| 최정예 | 교육부장 | 최정예아카데미 교육부 | 교육과정·교재·수강생 |
| 부이 | 개발실장 | 개발실 | 아키텍처·API·실시간 |
| 키링 | 디자인·UX | 개발실 | UI/UX·반응형·QA |
| 뮤즈 🎨 | 크리에이티브 실장 | 콘텐츠·기획실 | 콘텐츠·디자인·기획 |

## 비서·직원 추가

`비서현황` 탭 상단의 **＋ 비서 / 직원 추가** 버튼에서 이름 · 구분(AI 비서/직원) · 직책 · 부서(기존 선택 또는 직접 입력) · 담당 업무 · 이모지 · 대표 색상을 고르면 바로 합류합니다.

- 추가한 멤버는 `zustand persist`(localStorage `pickle-office-v1`)에 저장되어 새로고침해도 유지됩니다.
- 조직도·회의실(멘션·참여자)·작업실(담당자·부서 필터)·AI한도(직원은 제외)에 즉시 반영됩니다.
- 기본 6명은 `lib/data.ts`의 `BASE_STAFF`, 추가 멤버는 `lib/store.ts`의 `staff` 배열에 들어갑니다.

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

### 환경변수

```env
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
OFFICE_API_KEY=            # 선택: 설정 시 x-office-key 헤더 필요
SUPABASE_TABLE=office_messages
SUPABASE_TASKS_TABLE=office_tasks          # 선택(기본 office_tasks)
OFFICE_WEBHOOK_URL=        # 선택: 새 업무를 셋톡·슬랙 웹훅으로도 넘깁니다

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

`mode`(supabase/memory)와 `env`(URL·키 설정 여부), 테이블별 응답을 돌려줍니다. Supabase 환경변수를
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
