"use client";

import { useState } from "react";
import { fmtTime } from "@/lib/format";
import { useOffice } from "@/lib/store";
import { Avatar, Card, Chip, GhostButton, PrimaryButton, SectionHead, inputClass, staffName } from "./ui";

const TAGS = ["지시", "주간", "규칙", "아이디어", "회의록"];

export default function MemoPad({ onToast }: { onToast: (m: string) => void }) {
  const memos = useOffice((s) => s.memos);
  const addMemo = useOffice((s) => s.addMemo);
  const togglePin = useOffice((s) => s.togglePin);
  const deleteMemo = useOffice((s) => s.deleteMemo);

  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [tag, setTag] = useState("메모");

  const pinned = memos.filter((m) => m.pinned);
  const rest = memos.filter((m) => !m.pinned);

  function submit() {
    if (!title.trim() && !body.trim()) {
      onToast("제목이나 내용을 적어 주세요");
      return;
    }
    addMemo({ title: title.trim() || "제목 없는 메모", body: body.trim(), tag });
    setTitle("");
    setBody("");
    setOpen(false);
    onToast("메모를 저장했습니다");
  }

  return (
    <div>
      <SectionHead
        title="메모"
        desc="대표님 지시사항과 공유 메모를 한곳에. 중요한 메모는 위에 고정해 두면 지휘실에서도 함께 봅니다."
        right={
          <PrimaryButton onClick={() => setOpen((v) => !v)} aria-expanded={open}>
            <span aria-hidden>✏️</span> 메모 쓰기
          </PrimaryButton>
        }
      />

      {open ? (
        <Card className="mb-3 animate-fadeUp p-3.5">
          <div className="grid gap-2">
            <input
              className={inputClass}
              placeholder="제목 (예: 이번 주 우선순위)"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <textarea
              rows={3}
              className={`${inputClass} resize-none`}
              placeholder="내용을 적어 주세요"
              value={body}
              onChange={(e) => setBody(e.target.value)}
            />
            <div className="flex flex-wrap items-center gap-1.5">
              {TAGS.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTag(t)}
                  aria-pressed={tag === t}
                  className={`min-h-[32px] rounded-full px-2.5 text-[11px] font-bold transition ${
                    tag === t ? "bg-rose-500 text-white" : "border border-line bg-white text-ink/65"
                  }`}
                >
                  {t}
                </button>
              ))}
              <div className="ml-auto flex gap-1.5">
                <GhostButton onClick={() => setOpen(false)}>취소</GhostButton>
                <PrimaryButton onClick={submit}>저장</PrimaryButton>
              </div>
            </div>
          </div>
        </Card>
      ) : null}

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <Card className="p-3.5">
          <div className="mb-2 flex items-center gap-1.5">
            <h3 className="text-[14px] font-bold text-ink">대표님 지시 · 고정 메모</h3>
            <Chip tone="rose">📌 {pinned.length}</Chip>
          </div>
          <div className="space-y-2">
            {pinned.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-line p-4 text-center text-[11.5px] text-muted">
                고정된 메모가 없습니다.
              </p>
            ) : (
              pinned.map((m) => (
                <article key={m.id} className="rounded-2xl border border-rose-100 bg-rose-50/60 p-3">
                  <div className="flex items-center gap-1.5">
                    <Chip tone="rose">{m.tag}</Chip>
                    <span className="ml-auto text-[10px] text-muted">{fmtTime(m.at)}</span>
                    <button
                      type="button"
                      onClick={() => togglePin(m.id)}
                      aria-label="고정 해제"
                      className="h-6 w-6 rounded-full text-[11px] text-rose-500 hover:bg-white"
                    >
                      📌
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        deleteMemo(m.id);
                        onToast("메모를 삭제했습니다");
                      }}
                      aria-label="메모 삭제"
                      className="h-6 w-6 rounded-full text-[11px] text-muted hover:bg-white hover:text-rose-600"
                    >
                      ✕
                    </button>
                  </div>
                  <h4 className="mt-1.5 text-[12.5px] font-bold text-ink">{m.title}</h4>
                  <p className="mt-1 whitespace-pre-wrap text-[12px] leading-relaxed text-ink/75">{m.body}</p>
                  <div className="mt-2 flex items-center gap-1.5">
                    <Avatar id={m.author} size={18} />
                    <span className="text-[10.5px] text-muted">{staffName(m.author)}</span>
                  </div>
                </article>
              ))
            )}
          </div>
        </Card>

        <Card className="p-3.5">
          <div className="mb-2 flex items-center gap-1.5">
            <h3 className="text-[14px] font-bold text-ink">공유 메모</h3>
            <Chip tone="plain">{rest.length}</Chip>
          </div>
          <div className="space-y-2">
            {rest.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-line p-4 text-center text-[11.5px] text-muted">
                아직 메모가 없습니다. ‘메모 쓰기’로 첫 메모를 남겨 보세요.
              </p>
            ) : (
              rest.map((m) => (
                <article key={m.id} className="rounded-2xl border border-line bg-[#FCF8F1] p-3">
                  <div className="flex items-center gap-1.5">
                    <Chip tone="plain">{m.tag}</Chip>
                    <span className="ml-auto text-[10px] text-muted">{fmtTime(m.at)}</span>
                    <button
                      type="button"
                      onClick={() => togglePin(m.id)}
                      aria-label="고정"
                      className="h-6 w-6 rounded-full text-[11px] text-muted hover:bg-white hover:text-rose-600"
                    >
                      ☆
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        deleteMemo(m.id);
                        onToast("메모를 삭제했습니다");
                      }}
                      aria-label="메모 삭제"
                      className="h-6 w-6 rounded-full text-[11px] text-muted hover:bg-white hover:text-rose-600"
                    >
                      ✕
                    </button>
                  </div>
                  <h4 className="mt-1.5 text-[12.5px] font-bold text-ink">{m.title}</h4>
                  <p className="mt-1 whitespace-pre-wrap text-[12px] leading-relaxed text-ink/75">{m.body}</p>
                  <div className="mt-2 flex items-center gap-1.5">
                    <Avatar id={m.author} size={18} />
                    <span className="text-[10.5px] text-muted">{staffName(m.author)}</span>
                  </div>
                </article>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
