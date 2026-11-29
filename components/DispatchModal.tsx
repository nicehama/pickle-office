"use client";

import { useEffect, useRef, useState } from "react";
import { StaffId } from "@/lib/data";
import { useOffice } from "@/lib/store";
import { Avatar, BrandMark, Chip, GhostButton, PrimaryButton, inputClass } from "./ui";

const TEMPLATES = [
  "오늘 우선순위 세 건만 정리해서 보고해 주세요.",
  "이번 건 검수 준비되면 대표실로 올려 주세요.",
  "모바일 화면 먼저 점검하고 결과 알려 주세요.",
];

export default function DispatchModal({
  open,
  onClose,
  onSend,
}: {
  open: boolean;
  onClose: () => void;
  onSend: (text: string, target: StaffId | "all") => void;
}) {
  const [text, setText] = useState("");
  const [target, setTarget] = useState<StaffId | "all">("all");
  const staff = useOffice((s) => s.staff);
  const areaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(() => areaRef.current?.focus(), 60);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open) return null;

  const canSend = text.trim().length > 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#3F3A33]/40 p-3 backdrop-blur-[3px] sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-label="지휘실에서 지시하기"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[540px] animate-fadeUp rounded-[26px] border border-white/70 bg-paper p-4 shadow-[0_30px_80px_-30px_rgba(63,58,51,0.6)] sm:p-5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-[10.5px] font-bold tracking-[0.16em] text-rose-500">COMMAND ROOM</p>
            <h2 className="mt-1 text-[18px] font-bold text-ink">지휘실에서 지시하기</h2>
            <p className="mt-1 text-[11.5px] leading-relaxed text-muted">
              대표님 이름으로 전체 지휘실에 남기고, 고른 비서에게 바로 멘션이 갑니다.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-white text-[13px] text-muted hover:text-rose-700"
          >
            ✕
          </button>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <span className="text-[10.5px] font-semibold text-muted">받는 사람</span>
          <button
            type="button"
            onClick={() => setTarget("all")}
            aria-pressed={target === "all"}
            className={`inline-flex min-h-[30px] items-center gap-1 rounded-full px-2.5 text-[11px] font-bold transition ${
              target === "all" ? "bg-ink text-white" : "border border-line bg-white text-ink/65"
            }`}
          >
            👥 전체
          </button>
          {staff.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setTarget(s.id)}
              aria-pressed={target === s.id}
              className={`inline-flex min-h-[30px] items-center gap-1 rounded-full px-2 text-[11px] font-bold transition ${
                target === s.id ? "bg-rose-500 text-white" : "border border-line bg-white text-ink/65"
              }`}
            >
              <span className="flex h-[14px] w-[14px] items-center justify-center" aria-hidden>
                <BrandMark id={s.id} size={13} fallback={s.emoji} />
              </span>
              {s.name}
            </button>
          ))}
        </div>

        <textarea
          ref={areaRef}
          rows={4}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            // 한글 조합 중에는 전송하지 않습니다(중복 전송 방지).
            const composing =
              (e.nativeEvent as KeyboardEvent & { isComposing?: boolean }).isComposing ||
              e.keyCode === 229;
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey) && !composing) {
              e.preventDefault();
              if (canSend) onSend(text.trim(), target);
            }
          }}
          placeholder="예: 이번 주 우선순위 세 건만 정리해서 대표실로 보고해 주세요."
          className={`mt-3 min-h-[112px] resize-none ${inputClass}`}
        />

        <div className="mt-2 flex flex-wrap gap-1.5">
          {TEMPLATES.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setText(t)}
              className="rounded-full border border-line bg-white px-2.5 py-1 text-[10.5px] font-semibold text-muted transition hover:border-rose-200 hover:text-rose-700"
            >
              {t.slice(0, 18)}…
            </button>
          ))}
        </div>

        <div className="mt-4 flex items-center gap-2 border-t border-line/70 pt-3">
          <Chip tone="plain">⌘/Ctrl + Enter</Chip>
          <span className="hidden text-[10.5px] text-muted sm:inline">로 바로 보낼 수 있어요</span>
          <div className="ml-auto flex gap-1.5">
            <GhostButton onClick={onClose}>취소</GhostButton>
            <PrimaryButton disabled={!canSend} onClick={() => onSend(text.trim(), target)}>
              <span aria-hidden>➤</span> 지시 보내기
            </PrimaryButton>
          </div>
        </div>

        {target !== "all" ? (
          <div className="mt-2 flex items-center gap-1.5 rounded-2xl bg-rose-50 px-2.5 py-2">
            <Avatar id={target} size={20} />
            <span className="text-[10.5px] text-rose-700">
              {staff.find((s) => s.id === target)?.name} 님이 이 지시를 바로 확인합니다.
            </span>
          </div>
        ) : null}
      </div>
    </div>
  );
}
