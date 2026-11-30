"use client";

import React, { useEffect, useRef, useState } from "react";
import { Business, Owner } from "@/lib/biz";

/* ────────────────────────── 범위(대표자·사업체) 필터 ────────────────────────── */

export type ScopeMode = "all" | "owner" | "business";

export interface Scope {
  mode: ScopeMode;
  ownerId?: string;
  businessId?: string;
}

export function scopeBusinessIds(scope: Scope, businesses: Business[]): string[] {
  if (scope.mode === "business" && scope.businessId) {
    return businesses.filter((b) => b.id === scope.businessId).map((b) => b.id);
  }
  if (scope.mode === "owner" && scope.ownerId) {
    return businesses.filter((b) => b.ownerId === scope.ownerId).map((b) => b.id);
  }
  return businesses.map((b) => b.id);
}

export function scopeLabel(scope: Scope, businesses: Business[], owners: Owner[]): string {
  if (scope.mode === "business" && scope.businessId) {
    return businesses.find((b) => b.id === scope.businessId)?.name ?? "사업체";
  }
  if (scope.mode === "owner" && scope.ownerId) {
    const owner = owners.find((o) => o.id === scope.ownerId);
    const count = businesses.filter((b) => b.ownerId === scope.ownerId).length;
    return `${owner?.name ?? "대표자"} 명의 ${count}개 사업체`;
  }
  return "전체 통합";
}

/** 체크리스트의 대상(사업체 id · 대표자 id · "all")이 현재 범위에 들어오는지 */
export function targetInScope(target: string, ids: string[], businesses: Business[], owners: Owner[]): boolean {
  if (target === "all") return true;
  if (ids.includes(target)) return true;
  if (owners.some((o) => o.id === target)) {
    return businesses.some((b) => b.ownerId === target && ids.includes(b.id));
  }
  return false;
}

export function ScopeBar({
  scope,
  onChange,
  owners,
  businesses,
  onManage,
}: {
  scope: Scope;
  onChange: (s: Scope) => void;
  owners: Owner[];
  businesses: Business[];
  onManage: () => void;
}) {
  const modes: { id: ScopeMode; label: string; icon: string }[] = [
    { id: "all", label: "전체 통합", icon: "🔗" },
    { id: "owner", label: "대표자별", icon: "🧑‍💼" },
    { id: "business", label: "사업체별", icon: "🏷" },
  ];

  const activeOwnerId = scope.mode === "owner" ? scope.ownerId ?? owners[0]?.id : undefined;
  const activeBizId = scope.mode === "business" ? scope.businessId ?? businesses[0]?.id : undefined;

  return (
    <div className="rounded-[26px] border border-white/80 bg-paper/95 p-2.5 shadow-office sm:p-3">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="px-1 text-[10.5px] font-bold tracking-[0.14em] text-rose-500">범위</span>
        <div className="flex min-w-0 flex-1 flex-wrap gap-1">
          {modes.map((m) => {
            const on = scope.mode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                aria-pressed={on}
                onClick={() => {
                  if (m.id === "all") onChange({ mode: "all" });
                  else if (m.id === "owner") onChange({ mode: "owner", ownerId: activeOwnerId ?? owners[0]?.id });
                  else onChange({ mode: "business", businessId: activeBizId ?? businesses[0]?.id });
                }}
                className={`min-h-[34px] rounded-full px-3 text-[11.5px] font-bold transition ${
                  on ? "bg-ink text-white shadow-pin" : "border border-line bg-white text-ink/65 hover:border-rose-200 hover:text-rose-700"
                }`}
              >
                <span aria-hidden className="mr-1">
                  {m.icon}
                </span>
                {m.label}
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={onManage}
          className="mt-0.5 inline-flex min-h-[34px] w-full items-center justify-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-3 text-[11.5px] font-bold text-rose-700 transition hover:bg-rose-100 sm:ml-auto sm:mt-0 sm:w-auto sm:shrink-0"
        >
          <span aria-hidden>＋</span> 사업체 추가 / 편집
        </button>
      </div>

      {scope.mode === "owner" ? (
        <div className="mt-2 flex flex-wrap gap-1.5 border-t border-line/70 pt-2">
          {owners.map((o) => {
            const on = activeOwnerId === o.id;
            const count = businesses.filter((b) => b.ownerId === o.id).length;
            return (
              <button
                key={o.id}
                type="button"
                aria-pressed={on}
                onClick={() => onChange({ mode: "owner", ownerId: o.id })}
                className={`min-h-[32px] max-w-full rounded-full px-2.5 text-[11px] font-semibold transition ${
                  on ? "bg-sand-500/90 text-white" : "border border-line bg-white text-ink/70 hover:border-sand-300"
                }`}
              >
                <span className="truncate">
                  {o.name}
                  <span className={on ? "opacity-80" : "text-muted"}> · {count}곳</span>
                </span>
              </button>
            );
          })}
        </div>
      ) : null}

      {scope.mode === "business" ? (
        <div className="mt-2 flex flex-wrap gap-1.5 border-t border-line/70 pt-2">
          {businesses.map((b) => {
            const on = activeBizId === b.id;
            const owner = owners.find((o) => o.id === b.ownerId);
            return (
              <button
                key={b.id}
                type="button"
                aria-pressed={on}
                onClick={() => onChange({ mode: "business", businessId: b.id })}
                className={`flex min-h-[32px] max-w-full items-center gap-1.5 rounded-full px-2.5 text-[11px] font-semibold transition ${
                  on ? "text-white" : "border border-line bg-white text-ink/70 hover:border-rose-200"
                }`}
                style={on ? { background: b.color } : undefined}
              >
                <span aria-hidden className="h-2 w-2 shrink-0 rounded-full" style={{ background: on ? "#fff" : b.color }} />
                <span className="truncate">{b.name}</span>
                <span className={`hidden shrink-0 sm:inline ${on ? "opacity-80" : "text-muted"}`}>{owner?.name}</span>
              </button>
            );
          })}
          {businesses.length === 0 ? <span className="text-[11px] text-muted">등록된 사업체가 없습니다.</span> : null}
        </div>
      ) : null}
    </div>
  );
}

/* ────────────────────────── 금액 입력 ────────────────────────── */

export function MoneyInput({
  value,
  onChange,
  className = "",
  placeholder = "0",
  label,
  max,
}: {
  value: number;
  onChange: (n: number) => void;
  className?: string;
  placeholder?: string;
  label: string;
  max?: number;
}) {
  const shown = value ? value.toLocaleString("ko-KR") : "";
  return (
    <input
      type="text"
      inputMode="numeric"
      aria-label={label}
      className={`w-full min-w-0 rounded-xl border border-line bg-white px-2.5 py-2 text-right text-[13px] font-semibold text-ink outline-none transition placeholder:font-normal placeholder:text-muted/60 focus:border-rose-300 focus:ring-4 focus:ring-rose-100 ${className}`}
      placeholder={placeholder}
      value={shown}
      onChange={(e) => {
        const digits = e.target.value.replace(/[^0-9]/g, "").slice(0, 13);
        const n = digits ? Number(digits) : 0;
        onChange(max !== undefined ? Math.min(n, max) : n);
      }}
    />
  );
}

/* ────────────────────────── 모달 ────────────────────────── */

export function Modal({
  open,
  onClose,
  title,
  eyebrow,
  desc,
  children,
  footer,
  wide = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  eyebrow?: string;
  desc?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  wide?: boolean;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#3F3A33]/40 p-3 backdrop-blur-[3px] sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`max-h-[92vh] w-full animate-fadeUp overflow-y-auto scroll-soft rounded-[26px] border border-white/70 bg-paper p-4 shadow-[0_30px_80px_-30px_rgba(63,58,51,0.6)] sm:p-5 ${
          wide ? "max-w-[720px]" : "max-w-[520px]"
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            {eyebrow ? <p className="text-[10.5px] font-bold tracking-[0.16em] text-rose-500">{eyebrow}</p> : null}
            <h2 className="mt-1 text-[18px] font-bold text-ink">{title}</h2>
            {desc ? <p className="mt-1 text-[11.5px] leading-relaxed text-muted">{desc}</p> : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line bg-white text-[13px] text-muted hover:text-rose-700"
          >
            ✕
          </button>
        </div>
        <div className="mt-3">{children}</div>
        {footer ? (
          <div className="sticky bottom-0 -mx-4 mt-4 flex items-center gap-2 border-t border-line/70 bg-paper/95 px-4 pb-1 pt-3 backdrop-blur sm:-mx-5 sm:px-5">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}

/* ────────────────────────── 두 단계 삭제 버튼 ────────────────────────── */

export function DeleteButton({
  onDelete,
  label = "삭제",
  className = "",
}: {
  onDelete: () => void;
  label?: string;
  className?: string;
}) {
  const [armed, setArmed] = useState(false);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    if (!armed) return;
    timer.current = window.setTimeout(() => setArmed(false), 4000);
    return () => {
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, [armed]);

  return (
    <button
      type="button"
      onClick={() => {
        if (!armed) {
          setArmed(true);
          return;
        }
        setArmed(false);
        onDelete();
      }}
      className={`min-h-[30px] shrink-0 rounded-full border px-2.5 text-[10.5px] font-bold transition ${
        armed
          ? "border-rose-500 bg-rose-500 text-white"
          : "border-line bg-white text-muted hover:border-rose-300 hover:text-rose-700"
      } ${className}`}
    >
      {armed ? "정말 삭제?" : label}
    </button>
  );
}

/* ────────────────────────── 작은 통계 타일 ────────────────────────── */

export function StatTile({
  label,
  value,
  hint,
  tone = "plain",
}: {
  label: string;
  value: React.ReactNode;
  hint?: string;
  tone?: "plain" | "rose" | "sage" | "sand";
}) {
  const bg: Record<string, string> = {
    plain: "bg-[#FCF8F1]",
    rose: "bg-rose-50",
    sage: "bg-sage-100/70",
    sand: "bg-sand-100/70",
  };
  return (
    <div className={`min-w-0 rounded-2xl ${bg[tone]} p-2.5`}>
      <p className="truncate text-[10.5px] font-semibold text-muted">{label}</p>
      <p className="mt-0.5 truncate text-[15px] font-bold text-ink">{value}</p>
      {hint ? <p className="mt-0.5 truncate text-[10px] text-muted/80">{hint}</p> : null}
    </div>
  );
}

/* ────────────────────────── 상태 칩 ────────────────────────── */

export function SampleBadge({ children = "[샘플]" }: { children?: React.ReactNode }) {
  return (
    <span className="inline-flex shrink-0 items-center rounded-full bg-[#F3EDE2] px-1.5 py-[1px] text-[9.5px] font-bold text-[#8A6A3A]">
      {children}
    </span>
  );
}
