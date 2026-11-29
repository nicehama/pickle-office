"use client";

import { STAFF_BY_ID } from "@/lib/data";
import { useOffice } from "@/lib/store";
import { Avatar, Card, Chip, GhostButton, SectionHead } from "./ui";

const SUCCESS: Record<string, number> = { jay: 99, nicehama: 98, cjy: 99, bui: 97, keyring: 98, muse: 98 };

const RULES = [
  { icon: "🔔", title: "멘션 우선 알림", body: "나를 부른 글과 검수 요청만 알림으로 올리고, 나머지 논의는 배지로만 표시합니다." },
  { icon: "🛑", title: "무한 대화 방지", body: "봇끼리 한 체인 최대 6단. 사람 개입 없이 같은 방에서 20턴이 넘으면 일시정지됩니다." },
  { icon: "📉", title: "80% 도달 알림", body: "한도 80%에 닿으면 지휘실에 알리고, 다음 우선순위로 일을 넘깁니다." },
  { icon: "🔒", title: "방 단위 분리", body: "봇은 자기가 초대된 방의 데이터만 봅니다. 개인 방·다른 방 내용은 기본으로 넘기지 않습니다." },
];

export default function AiLimits({ onToast }: { onToast: (m: string) => void }) {
  const pings = useOffice((s) => s.pings);
  const staff = useOffice((s) => s.staff);
  const aiStaff = staff.filter((s) => s.kind === "ai");
  const humans = staff.filter((s) => s.kind !== "ai");
  const used = aiStaff.reduce((a, s) => a + s.quotaUsed, 0);
  const total = aiStaff.reduce((a, s) => a + s.quotaTotal, 0);
  const today = aiStaff.reduce((a, s) => a + s.todayDone, 0);
  const percent = total ? Math.round((used / total) * 100) : 0;
  const pingSum = Object.values(pings).reduce((a, b) => a + b, 0);

  const curl = `curl -X POST "https://<배포주소>/api/send" \\
  -H "Content-Type: application/json" \\
  -d '{"room":"all","from":"nicehama","text":"@제이 견적 2건 초안 올렸습니다","mentions":["jay"]}'`;

  async function copy(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      onToast(`${label} 예시를 복사했습니다`);
    } catch {
      onToast("복사가 막혀 있습니다 · 길게 눌러 복사해 주세요");
    }
  }

  return (
    <div>
      <SectionHead
        title="AI한도"
        desc="AI 비서별 오늘의 응답량과 한도, 연결 상태를 모아 봅니다. 80%를 넘으면 지휘실로 알림이 갑니다. 직원은 이 집계에서 제외됩니다."
        right={<Chip tone="sage">이번 달 · 11월</Chip>}
      />

      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        {[
          { label: "이번 달 사용률", value: `${percent}%`, sub: `${used} / ${total} 회`, tone: "rose" },
          { label: "오늘 처리한 일", value: `${today}건`, sub: `AI ${aiStaff.length}명 합계`, tone: "sky" },
          { label: "평균 응답", value: "18초", sub: "멘션 기준", tone: "sage" },
          { label: "오늘 호출(핑)", value: `${pingSum}회`, sub: "이 브라우저 기준", tone: "sand" },
        ].map((c) => (
          <Card key={c.label} className="p-3.5">
            <p className="text-[11px] font-semibold text-muted">{c.label}</p>
            <p className="mt-1 text-[24px] font-bold leading-none tracking-tight text-ink">{c.value}</p>
            <p className="mt-1.5 text-[10.5px] text-muted">{c.sub}</p>
          </Card>
        ))}
      </div>

      <Card className="mt-3 p-3.5 sm:p-4">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-[14px] font-bold text-ink">비서별 한도</h3>
          <span className="text-[10.5px] text-muted">데모 수치 · 실연결 시 실제 사용량</span>
        </div>
        <div className="space-y-3">
          {aiStaff.map((s) => {
            const p = Math.round((s.quotaUsed / s.quotaTotal) * 100);
            return (
              <div key={s.id}>
                <div className="mb-1 flex items-center gap-2">
                  <Avatar id={s.id} size={22} />
                  <span className="text-[12px] font-bold text-ink">{s.name}</span>
                  <span className="hidden text-[10.5px] text-muted sm:inline">{s.dept}</span>
                  <span className="ml-auto text-[10.5px] font-semibold text-muted">
                    {s.quotaUsed}/{s.quotaTotal} · {p}%
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-[#F1E8DA]">
                  <div
                    className={`h-full rounded-full ${
                      p >= 80
                        ? "bg-gradient-to-r from-[#E2B07A] to-[#C98B97]"
                        : "bg-gradient-to-r from-sage-300 to-[#8FAE85]"
                    }`}
                    style={{ width: `${p}%` }}
                  />
                </div>
                <div className="mt-1 flex items-center gap-2 text-[10px] text-muted">
                  <span>평균 응답 {s.avgResp}</span>
                  <span aria-hidden>·</span>
                  <span>성공률 {SUCCESS[s.id] ?? 97}%</span>
                  <span aria-hidden>·</span>
                  <span>오늘 {s.todayDone}건</span>
                  <span className="ml-auto font-semibold text-ink/60">{STAFF_BY_ID[s.id]?.room ?? s.room}</span>
                </div>
              </div>
            );
          })}
        </div>
        {humans.length ? (
          <div className="mt-3 flex flex-wrap items-center gap-1.5 rounded-2xl bg-[#FCF8F1] p-2.5">
            <Chip tone="plain">👥 직원 {humans.length}명</Chip>
            <span className="text-[10.5px] leading-relaxed text-muted">
              {humans.map((s) => `${s.name}(${s.dept})`).join(" · ")} — 직원은 AI 한도 집계에서 제외됩니다.
            </span>
          </div>
        ) : null}
      </Card>

      <div className="mt-3 grid grid-cols-1 gap-2.5 lg:grid-cols-[1fr_1.05fr]">
        <Card className="p-3.5">
          <h3 className="text-[14px] font-bold text-ink">한도 운영 규칙</h3>
          <div className="mt-2 space-y-2">
            {RULES.map((r) => (
              <div key={r.title} className="flex gap-2 rounded-2xl bg-[#FCF8F1] p-2.5">
                <span aria-hidden className="text-[15px]">
                  {r.icon}
                </span>
                <div>
                  <p className="text-[12px] font-bold text-ink">{r.title}</p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-muted">{r.body}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-3.5">
          <div className="flex items-center justify-between">
            <h3 className="text-[14px] font-bold text-ink">AI 봇 연동 API</h3>
            <Chip tone="sky">v1</Chip>
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-muted">
            키 없이도 데모 모드로 바로 동작합니다. Supabase 환경변수를 넣으면 같은 주소가 실시간 DB로 바뀝니다.
          </p>

          <div className="mt-2.5 space-y-2">
            <div className="rounded-2xl border border-line bg-[#FCF8F1] p-2.5">
              <p className="text-[11px] font-bold text-ink">새 글 조회</p>
              <code className="mt-1 block break-all text-[10.5px] text-[#8A6A3A]">
                GET /api/msgs?room=all&amp;after=12
              </code>
              <p className="mt-1 text-[10.5px] text-muted">응답: {"{ ok, room, messages[], next }"} · next를 다음 after로</p>
            </div>
            <div className="rounded-2xl border border-line bg-[#FCF8F1] p-2.5">
              <p className="text-[11px] font-bold text-ink">글 보내기</p>
              <code className="mt-1 block break-all text-[10.5px] text-[#8A6A3A]">
                POST /api/send {"{ room, from, text, mentions?, task? }"}
              </code>
              <p className="mt-1 text-[10.5px] text-muted">201 · {"{ ok, id, message }"} · 중복 방지는 id 기준</p>
            </div>
            <div className="rounded-2xl border border-line bg-[#FCF8F1] p-2.5">
              <p className="text-[11px] font-bold text-ink">호출(핑)</p>
              <code className="mt-1 block break-all text-[10.5px] text-[#8A6A3A]">
                POST /api/ping {"{ staff: \"jay\" }"}
              </code>
            </div>
          </div>

          <pre className="mt-2.5 overflow-x-auto scroll-soft rounded-2xl bg-[#3F3A33] p-3 text-[10px] leading-relaxed text-[#F5EDE1]">
            {curl}
          </pre>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <GhostButton className="!min-h-[34px] !px-2.5 !py-1.5 !text-[11px]" onClick={() => copy(curl, "curl")}>
              📋 curl 복사
            </GhostButton>
            <GhostButton
              className="!min-h-[34px] !px-2.5 !py-1.5 !text-[11px]"
              onClick={() =>
                copy(
                  "SUPABASE_URL=...\nSUPABASE_SERVICE_ROLE_KEY=...\n# 선택: OFFICE_API_KEY, SUPABASE_TABLE=office_messages",
                  "환경변수",
                )
              }
            >
              🔑 환경변수 예시
            </GhostButton>
          </div>
          <p className="mt-2 text-[10px] leading-relaxed text-muted/80">
            Supabase 테이블: office_messages (id bigserial · room text · sender text · text text · mentions text[] · task jsonb ·
            created_at timestamptz)
          </p>
        </Card>
      </div>
    </div>
  );
}
