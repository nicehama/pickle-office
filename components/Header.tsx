"use client";

import { useEffect, useState } from "react";
import { fmtClock, fmtDateLong } from "@/lib/format";
import { useOffice } from "@/lib/store";
import { BrandLogo, GhostButton } from "./ui";
import NotifyCenter from "./NotifyCenter";

export function LiveClock({ className = "" }: { className?: string }) {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const t = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(t);
  }, []);

  if (!now) {
    return (
      <span className={`inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[12px] font-semibold text-ink/70 shadow-office ${className}`}>
        <span aria-hidden>🕘</span>
        <span className="tabular-nums">--월 --일 (-) --:--</span>
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[12px] font-semibold text-ink/75 shadow-office ${className}`}
      aria-label="현재 시각"
    >
      <span aria-hidden>🕘</span>
      <span className="tabular-nums">
        {fmtDateLong(now)} {fmtClock(now).slice(0, 5)}
      </span>
      <span className="sr-only">{fmtClock(now)}</span>
    </span>
  );
}

export default function Header({ onDispatch }: { onDispatch: () => void }) {
  const staff = useOffice((s) => s.staff);
  return (
    <header className="pt-6 sm:pt-9">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div
            aria-hidden
            className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white shadow-[0_10px_24px_-14px_rgba(143,88,99,0.9)] ring-1 ring-white sm:h-14 sm:w-14"
          >
            <BrandLogo size={56} className="h-full w-full rounded-full" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-[25px] font-bold leading-tight tracking-tight text-ink sm:text-[32px]">
                수호 비서실
              </h1>
              <span className="hidden shrink-0 rounded-full bg-white/80 px-2 py-0.5 text-[10.5px] font-bold tracking-wide text-rose-600 sm:inline">
                OFFICE
              </span>
            </div>
            <p className="mt-0.5 truncate text-[12px] text-muted sm:text-[13.5px]">
              이수호 대표님 전용 · AI 비서·직원 {staff.length}명이 함께하는 사내 협업 공간
            </p>
          </div>
        </div>

        <div className="hidden shrink-0 flex-col items-end gap-2 sm:flex">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[12px] font-bold text-sage-700 shadow-office">
              <span className="inline-block h-2 w-2 animate-pulseSoft rounded-full bg-[#6FA96B]" />
              AI 비서·직원 {staff.length}명 가동 중
            </span>
            <LiveClock />
            <NotifyCenter />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[11.5px] text-muted">대표실 · 지휘실 · 대회의실 · 부서 오피스 · 라운지</span>
            <GhostButton onClick={onDispatch} className="!min-h-0 !px-3 !py-1.5 !text-[12px]">
              <BrandLogo size={16} /> 지시하기
            </GhostButton>
          </div>
        </div>
      </div>

      {/* 모바일 배지 줄 */}
      <div className="mt-3 flex flex-wrap items-center gap-2 sm:hidden">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[11.5px] font-bold text-sage-700 shadow-office">
          <span className="inline-block h-2 w-2 animate-pulseSoft rounded-full bg-[#6FA96B]" />
          AI 비서·직원 {staff.length}명 가동 중
        </span>
        <LiveClock />
        <NotifyCenter />
        <GhostButton onClick={onDispatch} className="ml-auto !min-h-[36px] !px-3 !py-1.5 !text-[11.5px]">
          <BrandLogo size={15} /> 지시하기
        </GhostButton>
      </div>
    </header>
  );
}
