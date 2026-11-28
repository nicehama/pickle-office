"use client";

import { STAFF, STAFF_BY_ID } from "@/lib/data";
import { useOffice } from "@/lib/store";
import { Avatar, Card, Chip, PrimaryButton, SectionHead, PresenceBadge } from "./ui";

const DEPT_LINE = [
  { name: "쾌적하마 사업부", lead: "nicehama", role: "사업부장 · 현장/견적" },
  { name: "최정예아카데미 교육부", lead: "cjy", role: "교육부장 · 과정/교재" },
  { name: "개발실", lead: "bui", role: "개발실장 · 아키텍처/API" },
] as const;

export default function StaffStatus({
  onToast,
  onGoRoom,
}: {
  onToast: (m: string) => void;
  onGoRoom: (room: string) => void;
}) {
  const pings = useOffice((s) => s.pings);
  const ping = useOffice((s) => s.ping);

  return (
    <div>
      <SectionHead
        title="비서현황"
        desc="대표님 아래 팀장, 그 아래 세 부서. 직책과 상태, 마지막으로 읽은 시각까지 한 화면에 정리했습니다."
      />

      {/* 조직도 */}
      <Card className="mb-3 p-3.5">
        <div className="mb-3 flex items-center gap-2">
          <Chip tone="rose">조직도</Chip>
          <span className="text-[11px] text-muted">수호 대표님 → 제이 팀장 → 부서</span>
        </div>

        <div className="flex flex-col items-center">
          <button
            type="button"
            onClick={() => onGoRoom("ceo")}
            className="flex min-h-[56px] w-full max-w-[300px] items-center gap-2.5 rounded-2xl border border-sand-300/60 bg-sand-100/70 px-3 py-2 text-left transition hover:border-sand-500"
          >
            <Avatar id="suho" size={34} ring />
            <span className="min-w-0">
              <span className="block text-[13px] font-bold text-ink">이수호 대표</span>
              <span className="block text-[10.5px] text-muted">대표실 · 최종 승인</span>
            </span>
            <span className="ml-auto text-[10px] font-bold text-[#8A6A3A]">CEO</span>
          </button>

          <span className="my-1 h-4 w-px bg-line" aria-hidden />

          <button
            type="button"
            onClick={() => onGoRoom("all")}
            className="flex min-h-[56px] w-full max-w-[300px] items-center gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 px-3 py-2 text-left transition hover:border-rose-300"
          >
            <Avatar id="jay" size={34} ring />
            <span className="min-w-0">
              <span className="block text-[13px] font-bold text-ink">제이 · 팀장 👑</span>
              <span className="block text-[10.5px] text-muted">지휘실 · 총괄 지휘</span>
            </span>
            <PresenceBadge presence={STAFF_BY_ID.jay.presence} />
          </button>

          <span className="my-1 h-4 w-px bg-line" aria-hidden />

          <div className="grid w-full grid-cols-1 gap-2 sm:grid-cols-3">
            {DEPT_LINE.map((d) => {
              const s = STAFF_BY_ID[d.lead as keyof typeof STAFF_BY_ID];
              return (
                <button
                  key={d.name}
                  type="button"
                  onClick={() => onGoRoom(d.lead === "nicehama" ? "nicehama" : d.lead === "cjy" ? "cjy" : "dev")}
                  className="flex items-center gap-2 rounded-2xl border border-line bg-[#FCF8F1] px-2.5 py-2 text-left transition hover:border-rose-200"
                >
                  <Avatar id={s.id} size={26} />
                  <span className="min-w-0">
                    <span className="block truncate text-[11.5px] font-bold text-ink">{d.name}</span>
                    <span className="block truncate text-[10px] text-muted">{d.role}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
        {STAFF.map((s) => (
          <Card key={s.id} className="flex flex-col p-3.5">
            <div className="flex items-start gap-2.5">
              <Avatar id={s.id} size={42} ring />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1">
                  <h3 className="truncate text-[14px] font-bold text-ink">{s.name}</h3>
                  {s.id === "jay" ? <span aria-hidden>👑</span> : null}
                  <span className="ml-auto">
                    <PresenceBadge presence={s.presence} />
                  </span>
                </div>
                <p className="mt-0.5 text-[11.5px] font-semibold text-rose-700">
                  {s.title} · {s.dept}
                </p>
                <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-muted">{s.note}</p>
              </div>
            </div>

            <dl className="mt-2.5 grid grid-cols-2 gap-1.5 rounded-xl bg-[#FCF8F1] p-2 text-[10.5px]">
              <div>
                <dt className="text-muted">지금 있는 곳</dt>
                <dd className="font-semibold text-ink/80">{s.room}</dd>
              </div>
              <div>
                <dt className="text-muted">마지막 읽음</dt>
                <dd className="font-semibold text-ink/80">{s.lastSeen}</dd>
              </div>
              <div>
                <dt className="text-muted">오늘 처리</dt>
                <dd className="font-semibold text-ink/80">{s.todayDone}건</dd>
              </div>
              <div>
                <dt className="text-muted">호출</dt>
                <dd className="font-semibold text-ink/80">{pings[s.id] ?? 0}회</dd>
              </div>
            </dl>

            <div className="mt-2.5 flex items-center gap-1.5">
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#F1E8DA]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-rose-200 to-rose-400"
                  style={{ width: `${Math.min(100, Math.round((s.quotaUsed / s.quotaTotal) * 100))}%` }}
                />
              </div>
              <span className="text-[9.5px] font-semibold text-muted">
                한도 {Math.round((s.quotaUsed / s.quotaTotal) * 100)}%
              </span>
            </div>

            <div className="mt-2.5 flex items-center gap-1.5">
              <PrimaryButton
                className="!min-h-[38px] flex-1 !px-2 !py-1.5 !text-[11.5px]"
                onClick={() => {
                  ping(s.id, s.name);
                  onToast(`${s.name} 님을 호출했습니다 · 전체 지휘실에 남겼어요`);
                  fetch("/api/ping", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ staff: s.id }),
                  }).catch(() => {});
                }}
              >
                <span aria-hidden>🔔</span> 호출하기
              </PrimaryButton>
              <button
                type="button"
                onClick={() => onGoRoom(s.id === "nicehama" ? "nicehama" : s.id === "cjy" ? "cjy" : s.id === "jay" ? "all" : "dev")}
                className="min-h-[38px] rounded-full border border-line bg-white px-2.5 text-[11px] font-semibold text-ink/70 transition hover:border-rose-200 hover:text-rose-700"
              >
                방 열기
              </button>
            </div>
          </Card>
        ))}
      </div>

      <Card className="mt-3 p-3">
        <p className="mb-2 px-1 text-[11px] font-bold text-ink/70">상태 표기 기준</p>
        <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-3">
          {[
            { presence: "online" as const, text: "최근 푸시·폴링에 성공한 상태" },
            { presence: "idle" as const, text: "구조상 다음 확인을 기다리는 중" },
            { presence: "offline" as const, text: "연결이 끊긴 상태 · 색만이 아니라 글자로도 구분" },
          ].map((row) => (
            <div key={row.presence} className="flex items-start gap-2 rounded-2xl bg-[#FCF8F1] p-2.5">
              <PresenceBadge presence={row.presence} />
              <p className="min-w-0 flex-1 text-[10.5px] leading-relaxed text-muted">{row.text}</p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
