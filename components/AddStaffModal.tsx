"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { STAFF_COLOR_PRESETS, STAFF_EMOJI_PRESETS, StaffKind } from "@/lib/data";
import { buildAiInvitePrompt } from "@/lib/invite";
import { copyText } from "@/lib/clipboard";
import { useOffice } from "@/lib/store";
import { Chip, GhostButton, PrimaryButton, inputClass } from "./ui";

const CUSTOM_DEPT = "__custom__";

export default function AddStaffModal({
  open,
  onClose,
  onAdded,
}: {
  open: boolean;
  onClose: () => void;
  onAdded: (name: string, kind: StaffKind) => void;
}) {
  const staff = useOffice((s) => s.staff);
  const addStaff = useOffice((s) => s.addStaff);

  const [name, setName] = useState("");
  const [kind, setKind] = useState<StaffKind>("ai");
  const [title, setTitle] = useState("");
  const [deptPick, setDeptPick] = useState("");
  const [deptCustom, setDeptCustom] = useState("");
  const [duty, setDuty] = useState("");
  const [emoji, setEmoji] = useState(STAFF_EMOJI_PRESETS[1]);
  const [color, setColor] = useState(STAFF_COLOR_PRESETS[5].value);
  const [error, setError] = useState("");
  const [inviteId, setInviteId] = useState("");
  const [inviteOpen, setInviteOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const areaRef = useRef<HTMLInputElement>(null);

  // 추가 전에 식별자를 미리 만들어 두면, 추가 전 미리보기·복사한 지시문이 그대로 쓸 수 있습니다.
  useEffect(() => {
    if (!open) return;
    setInviteId(`custom-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`);
    setCopied(false);
    setInviteOpen(false);
  }, [open]);

  const deptOptions = useMemo(() => {
    const set = new Set<string>();
    staff.forEach((s) => s.dept && set.add(s.dept));
    return Array.from(set);
  }, [staff]);

  useEffect(() => {
    if (!open) return;
    setError("");
    if (!deptPick) setDeptPick(deptOptions[0] ?? CUSTOM_DEPT);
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, onClose, deptOptions.length]);

  if (!open) return null;

  const dept = deptPick === CUSTOM_DEPT ? deptCustom.trim() : deptPick;
  const previewTitle = title.trim() || (kind === "ai" ? "AI 비서" : "직원");
  // 훅 규칙(이른 return 뒤 useMemo 금지)을 피하려고 일반 함수로 만듭니다.
  const invitePrompt = buildAiInvitePrompt({ id: inviteId, name, dept: dept ? String(dept) : "", title, duty });

  async function copyInvite() {
    const ok = await copyText(invitePrompt);
    setCopied(ok);
    if (ok) window.setTimeout(() => setCopied(false), 2600);
  }

  function submit() {
    if (!name.trim()) {
      setError("이름을 적어 주세요");
      areaRef.current?.focus();
      return;
    }
    if (!dept) {
      setError("부서를 고르거나 직접 적어 주세요");
      return;
    }
    addStaff({ name, kind, title, dept, duty, emoji, color, id: inviteId });
    onAdded(name.trim(), kind);
    setName("");
    setTitle("");
    setDuty("");
    setDeptCustom("");
    setError("");
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#3F3A33]/40 p-3 backdrop-blur-[3px] sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-label="비서·직원 추가"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-h-[92vh] w-full max-w-[560px] animate-fadeUp overflow-y-auto scroll-soft rounded-[26px] border border-white/70 bg-paper p-4 shadow-[0_30px_80px_-30px_rgba(63,58,51,0.6)] sm:p-5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-[10.5px] font-bold tracking-[0.16em] text-rose-500">NEW MEMBER</p>
            <h2 className="mt-1 text-[18px] font-bold text-ink">비서 · 직원 추가</h2>
            <p className="mt-1 text-[11.5px] leading-relaxed text-muted">
              AI 비서나 사람 직원을 비서실에 들입니다. 추가하면 조직도·회의실 멘션·작업실 담당자·AI한도에 바로 반영됩니다.
            </p>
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

        {/* 미리보기 */}
        <div className="mt-3 flex items-center gap-2.5 rounded-2xl border border-line bg-[#FCF8F1] p-2.5">
          <span
            aria-hidden
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[19px]"
            style={{ background: `linear-gradient(150deg, ${color}33, ${color} 160%)` }}
          >
            {emoji}
          </span>
          <span className="min-w-0">
            <span className="flex items-center gap-1.5">
              <span className="truncate text-[13px] font-bold text-ink">{name.trim() || "이름"}</span>
              <Chip tone={kind === "ai" ? "sage" : "sky"}>{kind === "ai" ? "AI 비서" : "직원"}</Chip>
            </span>
            <span className="mt-0.5 block truncate text-[11px] text-muted">
              {previewTitle} · {dept || "부서"} · {duty.trim() || "담당 업무"}
            </span>
          </span>
        </div>

        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-[12px] font-semibold text-muted">이름 *</span>
            <input
              ref={areaRef}
              className={`${inputClass} !py-2.5`}
              placeholder="예: 뮤즈"
              value={name}
              maxLength={20}
              onChange={(e) => setName(e.target.value)}
            />
          </label>

          <div>
            <span className="mb-1 block text-[12px] font-semibold text-muted">구분</span>
            <div className="flex gap-1 rounded-2xl border border-line bg-white p-1">
              {([
                { value: "ai" as const, label: "AI 비서", icon: "🤖" },
                { value: "human" as const, label: "직원", icon: "👤" },
              ]).map((k) => (
                <button
                  key={k.value}
                  type="button"
                  aria-pressed={kind === k.value}
                  onClick={() => setKind(k.value)}
                  className={`min-h-[38px] flex-1 rounded-xl text-[12px] font-bold transition ${
                    kind === k.value ? "bg-ink text-white" : "text-ink/60 hover:text-rose-700"
                  }`}
                >
                  <span aria-hidden>{k.icon}</span> {k.label}
                </button>
              ))}
            </div>
          </div>

          <label className="block">
            <span className="mb-1 block text-[12px] font-semibold text-muted">직책</span>
            <input
              className={`${inputClass} !py-2.5`}
              placeholder={kind === "ai" ? "예: 크리에이티브 실장" : "예: 현장 매니저"}
              value={title}
              maxLength={30}
              onChange={(e) => setTitle(e.target.value)}
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-[12px] font-semibold text-muted">부서</span>
            <select
              className={`${inputClass} !py-2.5`}
              value={deptPick}
              onChange={(e) => setDeptPick(e.target.value)}
              aria-label="부서 선택"
            >
              {deptOptions.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
              <option value={CUSTOM_DEPT}>직접 입력</option>
            </select>
          </label>

          {deptPick === CUSTOM_DEPT ? (
            <label className="block sm:col-span-2">
              <span className="mb-1 block text-[12px] font-semibold text-muted">새 부서 이름</span>
              <input
                className={`${inputClass} !py-2.5`}
                placeholder="예: 마케팅실"
                value={deptCustom}
                maxLength={30}
                onChange={(e) => setDeptCustom(e.target.value)}
              />
            </label>
          ) : null}

          <label className="block sm:col-span-2">
            <span className="mb-1 block text-[12px] font-semibold text-muted">담당 업무</span>
            <input
              className={`${inputClass} !py-2.5`}
              placeholder="예: 콘텐츠 · 디자인 · 기획"
              value={duty}
              maxLength={60}
              onChange={(e) => setDuty(e.target.value)}
            />
          </label>
        </div>

        <div className="mt-3">
          <span className="mb-1 block text-[12px] font-semibold text-muted">이모지</span>
          <div className="flex flex-wrap gap-1.5">
            {STAFF_EMOJI_PRESETS.map((e) => (
              <button
                key={e}
                type="button"
                aria-pressed={emoji === e}
                aria-label={`이모지 ${e}`}
                onClick={() => setEmoji(e)}
                className={`flex h-9 w-9 items-center justify-center rounded-full border text-[16px] transition ${
                  emoji === e ? "border-rose-300 bg-rose-50 ring-2 ring-rose-100" : "border-line bg-white hover:border-rose-200"
                }`}
              >
                {e}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-3">
          <span className="mb-1 block text-[12px] font-semibold text-muted">대표 색상</span>
          <div className="flex flex-wrap gap-1.5">
            {STAFF_COLOR_PRESETS.map((c) => (
              <button
                key={c.value}
                type="button"
                aria-pressed={color === c.value}
                aria-label={`대표 색상 ${c.label}`}
                onClick={() => setColor(c.value)}
                className={`flex min-h-[34px] items-center gap-1.5 rounded-full border px-2 py-1 text-[10.5px] font-semibold text-ink/70 transition ${
                  color === c.value ? "border-rose-300 bg-rose-50" : "border-line bg-white hover:border-rose-200"
                }`}
              >
                <span
                  aria-hidden
                  className="h-3.5 w-3.5 rounded-full"
                  style={{ background: c.value, boxShadow: "0 0 0 2px rgba(255,255,255,0.7)" }}
                />
                {c.label}
              </button>
            ))}
          </div>
        </div>

        {kind === "ai" ? (
          <div className="mt-3 rounded-2xl border border-line bg-[#FCF8F1] p-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[12px] font-bold text-ink/80">🤖 AI 초대 지시문</span>
              <span className="text-[10.5px] text-muted">새 AI에게 그대로 붙여넣으세요</span>
              <button
                type="button"
                onClick={() => setInviteOpen((v) => !v)}
                aria-expanded={inviteOpen}
                className="ml-auto min-h-[30px] rounded-full border border-line bg-white px-2.5 text-[10.5px] font-semibold text-ink/70 transition hover:border-rose-200 hover:text-rose-700"
              >
                {inviteOpen ? "접기" : "미리보기"}
              </button>
            </div>
            <p className="mt-1 text-[10.5px] text-muted">
              식별자(from): <span className="font-semibold text-ink/70">{inviteId}</span>
            </p>
            {inviteOpen ? (
              <pre className="scroll-soft mt-2 max-h-44 overflow-y-auto whitespace-pre-wrap rounded-xl border border-line bg-white p-2.5 text-[10.5px] leading-relaxed text-ink/75">
                {invitePrompt}
              </pre>
            ) : null}
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void copyInvite()}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-ink px-3 text-[11.5px] font-bold text-white transition hover:bg-ink/90"
              >
                <span aria-hidden>📋</span> AI 초대 지시문 복사
              </button>
              {copied ? (
                <span role="status" className="text-[11px] font-semibold text-sage-700">
                  복사했습니다
                </span>
              ) : null}
            </div>
          </div>
        ) : null}

        {error ? (
          <p role="alert" className="mt-2 rounded-xl bg-rose-50 px-2.5 py-1.5 text-[11.5px] font-semibold text-rose-700">
            {error}
          </p>
        ) : null}

        <div className="sticky bottom-0 -mx-4 mt-4 flex items-center gap-2 border-t border-line/70 bg-paper/95 px-4 pb-1 pt-3 backdrop-blur sm:-mx-5 sm:px-5">
          <Chip tone="plain">새로고침해도 유지</Chip>
          <div className="ml-auto flex gap-1.5">
            <GhostButton onClick={onClose}>취소</GhostButton>
            <PrimaryButton onClick={submit}>
              <span aria-hidden>＋</span> 비서실에 추가
            </PrimaryButton>
          </div>
        </div>
      </div>
    </div>
  );
}
