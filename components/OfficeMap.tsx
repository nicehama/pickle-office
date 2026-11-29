"use client";

import { useState } from "react";
import { SPACES } from "@/lib/data";
import { useOffice } from "@/lib/store";
import { Avatar, BrandLogo, Card, Chip, GhostButton, PrimaryButton, SectionHead } from "./ui";
import type { TabId } from "./TabNav";

export default function OfficeMap({
  onTab,
  onOpenRoom,
  onDispatch,
}: {
  onTab: (t: TabId) => void;
  onOpenRoom: (room: string) => void;
  onDispatch: () => void;
}) {
  const [activeId, setActiveId] = useState<string>("command");
  const staff = useOffice((s) => s.staff);
  const active = SPACES.find((s) => s.id === activeId) ?? SPACES[0];

  // 부서 오피스에는 대표님이 추가한 멤버 좌석도 함께 표시합니다.
  const occupants =
    active.id === "dept"
      ? [
          ...active.occupants,
          ...staff
            .filter((s) => s.custom)
            .map((s) => ({ label: `${s.name} · ${s.title}`, staffId: s.id })),
        ]
      : active.occupants;

  return (
    <div>
      <SectionHead
        title="오피스 맵"
        desc={`대표실 · 지휘실 · 대회의실 · 부서 오피스 · 라운지, 다섯 공간에서 비서·직원 ${staff.length}명이 움직입니다.`}
        right={
          <PrimaryButton onClick={onDispatch} className="whitespace-nowrap !px-3.5 !text-[12.5px]">
            <BrandLogo size={17} /> 지휘실에서 지시하기
          </PrimaryButton>
        }
      />

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1fr)_318px] lg:items-start">
        <Card className="p-2.5 sm:p-3.5">
          <div className="relative overflow-hidden rounded-[22px] bg-[#F4EADB]">
            <picture>
              <source srcSet="/images/office-map.webp" type="image/webp" />
              <img
                src="/images/office-map.png"
                alt="클레이 3D 미니어처 사무실 — 대표실, 지휘실, 대회의실, 부서 오피스, 라운지와 비서·직원들"
                className="block w-full select-none"
                draggable={false}
              />
            </picture>

            {SPACES.map((space) => {
              const isActive = space.id === activeId;
              return (
                <button
                  key={space.id}
                  type="button"
                  aria-pressed={isActive}
                  aria-label={`${space.name} — ${space.desc}`}
                  onClick={() => setActiveId(space.id)}
                  className={`absolute z-10 flex min-h-[36px] -translate-x-1/2 -translate-y-1/2 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-[11.5px] font-bold shadow-pin ring-1 transition-all duration-200 sm:text-[12.5px] ${
                    isActive
                      ? "scale-105 bg-[#4B4038] text-white ring-white/40"
                      : "bg-white/95 text-ink/85 ring-white hover:scale-[1.03] hover:bg-white"
                  }`}
                  style={{ left: `${space.x}%`, top: `${space.y}%` }}
                >
                  <span
                    aria-hidden
                    className="inline-block h-2 w-2 rounded-full"
                    style={{ background: space.accent, boxShadow: "0 0 0 2px rgba(255,255,255,0.65)" }}
                  />
                  {space.name}
                </button>
              );
            })}

            <div className="pointer-events-none absolute left-3 top-3 rounded-full bg-white/85 px-2.5 py-1 text-[10px] font-bold tracking-[0.14em] text-ink/50 backdrop-blur">
              CLAY 3D OFFICE
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 px-1.5 pb-1 pt-3">
            <p className="text-[11.5px] text-muted">클레이 3D 오피스 · 공간을 눌러 부서를 바꿔 보세요</p>
            <div className="flex flex-wrap items-center gap-2.5">
              {SPACES.map((s) => (
                <span key={s.id} className="inline-flex items-center gap-1 text-[10.5px] font-medium text-muted">
                  <span className="h-1.5 w-1.5 rounded-full" style={{ background: s.accent }} />
                  {s.name}
                </span>
              ))}
            </div>
          </div>
        </Card>

        <div key={active.id} className="animate-fadeUp lg:sticky lg:top-4">
          <Card className="p-4 sm:p-5">
            <p className="text-[10.5px] font-bold tracking-[0.16em] text-rose-500">
              {active.en} · {active.name}
            </p>
            <h3 className="mt-1 flex items-center gap-2 text-[18px] font-bold text-ink">
              <span aria-hidden>{active.emoji}</span>
              {active.name}
            </h3>
            <p className="mt-1.5 break-keep text-[13px] leading-relaxed text-muted">{active.desc}</p>

            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              {occupants.map((o) => (
                <span
                  key={o.label}
                  className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-2 py-1 text-[11.5px] font-semibold text-ink/75"
                >
                  <Avatar id={o.staffId ?? (o.label.includes("대표") ? "suho" : "jay")} size={18} />
                  {o.label}
                </span>
              ))}
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line/70 pt-3.5">
              {active.actions.map((a, i) => {
                const run = () => {
                  onTab(a.tab);
                  if (a.dispatch) {
                    onDispatch();
                    return;
                  }
                  if (a.room) onOpenRoom(a.room);
                };
                return i === 0 ? (
                  <PrimaryButton key={a.label} onClick={run} className="!px-3.5 !text-[12.5px]">
                    {a.label} <span aria-hidden>→</span>
                  </PrimaryButton>
                ) : (
                  <GhostButton key={a.label} onClick={run} className="!px-3 !text-[12.5px]">
                    {a.label}
                  </GhostButton>
                );
              })}
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-line/70 pt-3">
              <Chip tone="plain">🕘 {active.id === "lounge" ? "언제든" : "평일 09:00–18:00"}</Chip>
              <Chip tone="plain">👥 {occupants.length}명</Chip>
              <span className="ml-auto text-[10px] text-muted/80">핀을 눌러 공간을 바꿔 보세요</span>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
