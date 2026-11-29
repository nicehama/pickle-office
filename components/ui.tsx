"use client";

import React from "react";
import { PRESENCE_META, Presence, STAFF_BY_ID, Staff, brandLogo } from "@/lib/data";
import { useOffice } from "@/lib/store";

export function Card({
  children,
  className = "",
  as: Tag = "section",
}: {
  children: React.ReactNode;
  className?: string;
  as?: any;
}) {
  return (
    <Tag
      className={`rounded-[26px] border border-white/80 bg-paper/95 shadow-office ${className}`}
    >
      {children}
    </Tag>
  );
}

export function SectionHead({
  title,
  desc,
  right,
}: {
  title: string;
  desc?: string;
  right?: React.ReactNode;
}) {
  return (
    <div className="mb-3 flex flex-col gap-2 px-1 sm:flex-row sm:items-end sm:justify-between sm:gap-3">
      <div className="min-w-0">
        <h2 className="text-[20px] font-bold tracking-tight text-ink sm:text-[22px]">{title}</h2>
        {desc ? <p className="mt-1 text-[12.5px] leading-relaxed text-muted sm:text-[13px]">{desc}</p> : null}
      </div>
      {right ? <div className="shrink-0 self-start sm:self-auto">{right}</div> : null}
    </div>
  );
}

export function Avatar({
  id,
  size = 36,
  ring = false,
  className = "",
}: {
  id: string;
  size?: number;
  ring?: boolean;
  className?: string;
}) {
  const staff = useOffice((s) => s.staff);
  const person = staff.find((p) => p.id === id) ?? STAFF_BY_ID[id as string];
  const isSuho = id === "suho";
  const emoji = isSuho ? "👤" : person?.emoji ?? "🤖";
  const bg = isSuho ? "#F0E2C9" : person?.color ?? "#D9D1C4";
  const logo = isSuho ? undefined : person?.logo ?? brandLogo(id);
  return (
    <span
      aria-hidden
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full ${
        ring ? "ring-2 ring-white" : ""
      } ${className}`}
      style={{
        width: size,
        height: size,
        background: `linear-gradient(150deg, ${bg}33, ${bg} 160%)`,
        fontSize: Math.round(size * 0.52),
        lineHeight: 1,
      }}
    >
      {logo ? (
        <img
          src={logo}
          alt=""
          width={size}
          height={size}
          decoding="async"
          draggable={false}
          className="h-full w-full select-none object-contain"
        />
      ) : (
        emoji
      )}
    </span>
  );
}

/** 브랜드 로고가 있으면 로고를, 없으면 이모지를 그립니다(회의실·부서 묶음 제목 등). */
export function BrandMark({
  id,
  size = 16,
  fallback,
  className = "",
}: {
  id: string;
  size?: number;
  fallback?: string;
  className?: string;
}) {
  const staff = useOffice((s) => s.staff);
  const logo = (staff.find((p) => p.id === id) ?? STAFF_BY_ID[id])?.logo ?? brandLogo(id);
  if (logo) {
    return (
      <img
        src={logo}
        alt=""
        width={size}
        height={size}
        decoding="async"
        draggable={false}
        className={`inline-block shrink-0 select-none rounded-full object-contain ${className}`}
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <span aria-hidden className={`shrink-0 ${className}`}>
      {fallback ?? "•"}
    </span>
  );
}

/** 브랜드 로고 그림(헤더·버튼 등). 로고 파일은 public/brand 아래 공식 로고를 씁니다. */
export function BrandLogo({
  src = "/brand/hama-face-sm.png",
  size = 18,
  className = "",
}: {
  src?: string;
  size?: number;
  className?: string;
}) {
  return (
    <img
      src={src}
      alt=""
      width={size}
      height={size}
      decoding="async"
      draggable={false}
      className={`inline-block shrink-0 select-none object-contain ${className}`}
      style={{ width: size, height: size }}
    />
  );
}

export function staffName(id: string, staff?: Staff[]): string {
  if (id === "suho") return "수호";
  return staff?.find((s) => s.id === id)?.name ?? STAFF_BY_ID[id]?.name ?? id;
}

export function staffTitle(id: string, staff?: Staff[]): string {
  if (id === "suho") return "대표";
  const s = staff?.find((p) => p.id === id) ?? STAFF_BY_ID[id];
  return s ? `${s.title} · ${s.dept}` : "멤버";
}

export function PresenceBadge({ presence, size = "sm" }: { presence: Presence; size?: "sm" | "md" }) {
  const meta = PRESENCE_META[presence];
  const pad = size === "sm" ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-[12px]";
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full font-semibold ${meta.chip} ${pad}`}>
      <span
        className={`inline-block h-1.5 w-1.5 rounded-full ${presence === "online" ? "animate-pulseSoft" : ""}`}
        style={{ background: meta.dot }}
      />
      <span aria-hidden className="text-[9px] opacity-70">
        {meta.icon}
      </span>
      {meta.label}
    </span>
  );
}

export function Chip({
  children,
  tone = "sand",
  className = "",
}: {
  children: React.ReactNode;
  tone?: "sand" | "rose" | "sage" | "sky" | "plain";
  className?: string;
}) {
  const tones: Record<string, string> = {
    sand: "bg-sand-100 text-[#8A6A3A]",
    rose: "bg-rose-50 text-rose-700",
    sage: "bg-sage-100 text-sage-700",
    sky: "bg-sky-100 text-sky-600",
    plain: "bg-[#F3EDE2] text-muted",
  };
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-[3px] text-[11px] font-semibold ${tones[tone]} ${className}`}>
      {children}
    </span>
  );
}

export function PrimaryButton({
  children,
  onClick,
  className = "",
  type = "button",
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type={type}
      onClick={onClick}
      className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-gradient-to-b from-rose-400 to-rose-500 px-4 py-2.5 text-[13px] font-bold text-white shadow-tab transition active:scale-[0.98] hover:from-rose-500 hover:to-rose-600 ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

export function GhostButton({
  children,
  onClick,
  className = "",
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-line bg-white px-4 py-2.5 text-[13px] font-semibold text-ink/80 transition hover:border-rose-200 hover:text-rose-700 active:scale-[0.98] ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

export function Field({
  label,
  children,
  hint,
}: {
  label: string;
  children: React.ReactNode;
  hint?: string;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-[12px] font-semibold text-muted">{label}</span>
      {children}
      {hint ? <span className="mt-1 block text-[11px] text-muted/80">{hint}</span> : null}
    </label>
  );
}

export const inputClass =
  "w-full rounded-2xl border border-line bg-white px-3.5 py-2.5 text-[16px] text-ink outline-none transition placeholder:text-muted/60 focus:border-rose-300 focus:ring-4 focus:ring-rose-100 sm:text-[13.5px]";
