"use client";

import { useMemo, useState } from "react";
import { Staff, roomIdForStaff } from "@/lib/data";
import { buildAiInvitePrompt, staffInviteInput } from "@/lib/invite";
import { copyText } from "@/lib/clipboard";
import { useOffice } from "@/lib/store";
import AddStaffModal from "./AddStaffModal";
import { Avatar, Card, Chip, PrimaryButton, SectionHead, PresenceBadge } from "./ui";

export default function StaffStatus({
  onToast,
  onGoRoom,
}: {
  onToast: (m: string) => void;
  onGoRoom: (room: string) => void;
}) {
  const staff = useOffice((s) => s.staff);
  const pings = useOffice((s) => s.pings);
  const ping = useOffice((s) => s.ping);
  const [addOpen, setAddOpen] = useState(false);

  const leader = staff.find((s) => s.id === "jay") ?? staff[0];
  // 팀장 바로 아래 부팀장(서제이)을 따로 그립니다.
  const deputy = staff.find((s) => s.deputy && s.id !== leader?.id) ?? null;
  const aiCount = staff.filter((s) => s.kind === "ai").length;
  const humanCount = staff.length - aiCount;

  // 팀장·부팀장을 뺀 나머지를 부서별로 묶어 조직도에 한 칸씩 그립니다.
  const deptGroups = useMemo(() => {
    const map = new Map<string, Staff[]>();
    staff
      .filter((s) => s.id !== leader?.id && s.id !== deputy?.id)
      .forEach((s) => {
        const key = s.dept || "지휘실";
        map.set(key, [...(map.get(key) ?? []), s]);
      });
    return Array.from(map.entries()).map(([dept, members]) => ({
      dept,
      members,
      lead: members[0],
      count: members.length,
    }));
  }, [staff, leader?.id, deputy?.id]);

  return (
    <div>
      <SectionHead
        title="비서현황"
        desc={`대표님 아래 팀장${deputy ? "·부팀장" : ""}, 그 아래 ${deptGroups.length}개 부서. 직책과 상태, 마지막으로 읽은 시각까지 한 화면에 정리했습니다.`}
        right={
          <PrimaryButton onClick={() => setAddOpen(true)} className="whitespace-nowrap !px-3.5 !text-[12.5px]">
            <span aria-hidden>＋</span> 비서 / 직원 추가
          </PrimaryButton>
        }
      />

      {/* 조직도 */}
      <Card className="mb-3 p-3.5">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <Chip tone="rose">조직도</Chip>
          <span className="text-[11px] text-muted">
            수호 대표님 → {leader?.name ?? "팀장"} 팀장{deputy ? ` → ${deputy.name} ${deputy.title}` : ""} → 부서
          </span>
          <span className="ml-auto text-[10.5px] text-muted">
            AI {aiCount}명{humanCount ? ` · 직원 ${humanCount}명` : ""}
          </span>
        </div>

        <div className="flex flex-col items-center">
          <button
            type="button"
            onClick={() => onGoRoom("ceo")}
            className="flex min-h-[56px] w-full max-w-[320px] items-center gap-2.5 rounded-2xl border border-sand-300/60 bg-sand-100/70 px-3 py-2 text-left transition hover:border-sand-500"
          >
            <Avatar id="suho" size={34} ring />
            <span className="min-w-0">
              <span className="block text-[13px] font-bold text-ink">이수호 대표</span>
              <span className="block text-[10.5px] text-muted">대표실 · 최종 승인</span>
            </span>
            <span className="ml-auto text-[10px] font-bold text-[#8A6A3A]">CEO</span>
          </button>

          <span className="my-1 h-4 w-px bg-line" aria-hidden />

          {leader ? (
            <button
              type="button"
              onClick={() => onGoRoom("all")}
              className="flex min-h-[56px] w-full max-w-[320px] items-center gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 px-3 py-2 text-left transition hover:border-rose-300"
            >
              <Avatar id={leader.id} size={34} ring />
              <span className="min-w-0">
                <span className="block text-[13px] font-bold text-ink">
                  {leader.name} · {leader.title} 👑
                </span>
                <span className="block truncate text-[10.5px] text-muted">
                  {leader.dept} · 총괄 지휘
                </span>
              </span>
              <PresenceBadge presence={leader.presence} />
            </button>
          ) : null}

          {deputy ? (
            <>
              <span className="my-1 h-4 w-px bg-line" aria-hidden />
              <button
                type="button"
                onClick={() => onGoRoom("all")}
                className="flex min-h-[52px] w-full max-w-[296px] items-center gap-2.5 rounded-2xl border border-sage-300/70 bg-sage-100/60 px-3 py-2 text-left transition hover:border-sage-500"
              >
                <Avatar id={deputy.id} size={30} ring />
                <span className="min-w-0">
                  <span className="block text-[12.5px] font-bold text-ink">
                    {deputy.name} · {deputy.title}
                  </span>
                  <span className="block truncate text-[10.5px] text-muted">{deputy.duty}</span>
                </span>
                <PresenceBadge presence={deputy.presence} />
              </button>
            </>
          ) : null}

          <span className="my-1 h-4 w-px bg-line" aria-hidden />

          <div className="grid w-full max-w-[860px] grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
            {deptGroups.map((d) => (
              <button
                key={d.dept}
                type="button"
                onClick={() => onGoRoom(roomIdForStaff(d.lead))}
                className="flex items-center gap-2 rounded-2xl border border-line bg-[#FCF8F1] px-2.5 py-2 text-left transition hover:border-rose-200"
              >
                <Avatar id={d.lead.id} size={26} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[11.5px] font-bold text-ink">{d.dept}</span>
                  <span className="block truncate text-[10px] text-muted">
                    {d.members.map((m) => m.name).join("  ")}
                  </span>
                </span>
                {d.count > 2 ? (
                  <span className="text-[9.5px] font-bold text-muted/70">+{d.count - 2}</span>
                ) : null}
              </button>
            ))}
          </div>
        </div>
      </Card>

      {staff.some((s) => s.taxLead) ? (
        <Card className="mb-2.5 border-sky-300/70 bg-sky-100/40 p-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-white px-2 py-[3px] text-[10.5px] font-bold text-sky-600">🧾 세무 전담 AI 지정</span>
            {staff
              .filter((s) => s.taxLead)
              .map((s) => (
                <span key={s.id} className="flex items-center gap-1.5">
                  <Avatar id={s.id} size={24} />
                  <span className="text-[12px] font-bold text-ink">{s.name}</span>
                  <span className="text-[10px] text-muted">{s.title}</span>
                </span>
              ))}
            <span className="ml-auto text-[10px] leading-relaxed text-muted">
              경영·세무 탭의 세무 일정·절세 체크·매입매출 보고를 팀장이 직접 점검합니다
            </span>
          </div>
        </Card>
      ) : null}

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
        {staff.map((s) => {
          const percent = s.quotaTotal ? Math.round((s.quotaUsed / s.quotaTotal) * 100) : 0;
          return (
            <Card key={s.id} className="flex flex-col p-3.5">
              <div className="flex items-start gap-2.5">
                <Avatar id={s.id} size={42} ring />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1">
                    <h3 className="truncate text-[14px] font-bold text-ink">{s.name}</h3>
                    {s.id === "jay" ? <span aria-hidden>👑</span> : null}
                    {s.taxLead ? (
                      <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-sky-100 px-1.5 py-[1px] text-[9.5px] font-bold text-sky-600">
                        🧾 세무 전담 AI
                      </span>
                    ) : null}
                    <span className="ml-auto shrink-0">
                      <PresenceBadge presence={s.presence} />
                    </span>
                  </div>
                  <p className="mt-0.5 flex flex-wrap items-center gap-1 text-[11.5px] font-semibold text-rose-700">
                    <span className="truncate">
                      {s.title} · {s.dept}
                    </span>
                    <Chip tone={s.kind === "ai" ? "sage" : "sky"}>{s.kind === "ai" ? "AI" : "직원"}</Chip>
                    {s.autoReply ? (
                      <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-[#EEF0FF] px-1.5 py-[1px] text-[9.5px] font-bold text-[#5563C1]">
                        ⚡ 24시간 자동 응답
                      </span>
                    ) : null}
                  </p>
                  <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-muted">{s.note}</p>
                  <p className="mt-1 text-[11px] font-semibold leading-snug text-ink/75" title={s.duty}>
                    <span className="text-muted">전문 분야</span> · {s.duty}
                  </p>
                </div>
              </div>

              <dl className="mt-2.5 grid grid-cols-2 gap-1.5 rounded-xl bg-[#FCF8F1] p-2 text-[10.5px]">
                <div>
                  <dt className="text-muted">지금 있는 곳</dt>
                  <dd className="truncate font-semibold text-ink/80" title={s.room}>
                    {s.room}
                  </dd>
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

              {s.kind === "ai" ? (
                <div className="mt-2.5 flex items-center gap-1.5">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#F1E8DA]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-rose-200 to-rose-400"
                      style={{ width: `${Math.min(100, percent)}%` }}
                    />
                  </div>
                  <span className="text-[9.5px] font-semibold text-muted">한도 {percent}%</span>
                </div>
              ) : (
                <p className="mt-2.5 text-[9.5px] font-semibold text-muted">직원 계정 · AI 한도 집계 제외</p>
              )}

              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                <PrimaryButton
                  className="!min-h-[38px] min-w-[104px] flex-1 !px-2 !py-1.5 !text-[11.5px]"
                  onClick={() => {
                    ping(s.id, s.name);
                    onToast(`${s.name} 님을 호출했습니다 · 전체 지휘실에 남겼어요`);
                  }}
                >
                  <span aria-hidden>🔔</span> 호출하기
                </PrimaryButton>
                <button
                  type="button"
                  onClick={() => onGoRoom(roomIdForStaff(s))}
                  className="min-h-[38px] rounded-full border border-line bg-white px-2.5 text-[11px] font-semibold text-ink/70 transition hover:border-rose-200 hover:text-rose-700"
                >
                  방 열기
                </button>
                {s.kind === "ai" ? (
                  <button
                    type="button"
                    aria-label={`${s.name} AI 초대 지시문 복사`}
                    onClick={async () => {
                      const ok = await copyText(buildAiInvitePrompt(staffInviteInput(s)));
                      onToast(
                        ok
                          ? `${s.name} 님의 AI 초대 지시문을 복사했습니다 · 새 AI에게 붙여넣으세요`
                          : "복사하지 못했습니다 · 브라우저 클립보드 권한을 확인해 주세요",
                      );
                    }}
                    className="min-h-[38px] rounded-full border border-line bg-white px-2.5 text-[11px] font-semibold text-ink/70 transition hover:border-rose-200 hover:text-rose-700"
                  >
                    <span aria-hidden>📋</span> 지시문
                  </button>
                ) : null}
              </div>
            </Card>
          );
        })}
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

      <AddStaffModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onAdded={(name, kind) =>
          onToast(`${name} 님을 ${kind === "ai" ? "AI 비서" : "직원"}로 추가했습니다 · 조직도·회의실·작업실에 반영됐어요`)
        }
      />
    </div>
  );
}
