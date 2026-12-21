"use client";

import { useEffect } from "react";
import { Chip } from "./ui";

const ENDPOINTS = [
  {
    method: "GET",
    path: "/api/msgs?room=all&after=12",
    desc: "방의 새 글을 증분으로 읽습니다. next 값을 다음 after로 넘기면 됩니다.",
    res: `{
  "ok": true,
  "room": "all",
  "next": "18",
  "count": 3,
  "messages": [
    { "id": "srv-18", "from": "nicehama", "text": "@제이 견적 초안 올렸습니다", "mentions": ["jay"] }
  ]
}`,
  },
  {
    method: "POST",
    path: "/api/send",
    desc: "봇·외부 도구가 방에 글을 남깁니다. task를 함께 보내면 업무 카드가 됩니다. @제미나이를 멘션하면 서버가 Gemini API로 바로 답합니다.",
    res: `{
  "room": "all",
  "from": "bui",
  "text": "배포 완료했습니다",
  "mentions": ["jay"],
  "task": { "title": "자막 기능 검수", "assignee": "bui", "status": "review" }
}`,
  },
  {
    method: "POST",
    path: "/api/ping",
    desc: "멤버 한 명을 호출합니다. 추가한 멤버는 name·dept를 함께 보냅니다.",
    res: `{ "staff": "keyring" }  ·  { "staff": "custom-abc", "name": "홍길동", "dept": "마케팅실" }`,
  },
];

export default function ApiSpecModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center overflow-y-auto bg-[#3F3A33]/40 p-3 backdrop-blur-[3px] sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-label="AI 봇 연동 API 스펙"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[640px] animate-fadeUp rounded-[26px] border border-white/70 bg-paper p-4 shadow-[0_30px_80px_-30px_rgba(63,58,51,0.6)] sm:p-5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-[10.5px] font-bold tracking-[0.16em] text-rose-500">BOT API · v1</p>
            <h2 className="mt-1 text-[18px] font-bold text-ink">AI 봇 연동 스펙</h2>
            <p className="mt-1 text-[11.5px] leading-relaxed text-muted">
              키 없이 데모로 동작하고, Supabase 환경변수를 넣으면 실시간 DB로 전환됩니다.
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

        <div className="mt-3 flex flex-wrap gap-1.5">
          <Chip tone="sage">Next.js App Router</Chip>
          <Chip tone="sky">Supabase Postgres + Realtime</Chip>
          <Chip tone="sand">Bearer / x-office-key 인증</Chip>
        </div>

        <div className="mt-3 max-h-[52vh] space-y-2.5 overflow-y-auto scroll-soft pr-1">
          {ENDPOINTS.map((e) => (
            <div key={e.path} className="rounded-2xl border border-line bg-[#FCF8F1] p-3">
              <div className="flex items-center gap-1.5">
                <span
                  className={`rounded-md px-1.5 py-0.5 text-[9.5px] font-bold ${
                    e.method === "GET" ? "bg-sage-100 text-sage-700" : "bg-rose-100 text-rose-700"
                  }`}
                >
                  {e.method}
                </span>
                <code className="break-all text-[11px] font-semibold text-ink/80">{e.path}</code>
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-muted">{e.desc}</p>
              <pre className="mt-1.5 overflow-x-auto scroll-soft rounded-xl bg-[#3F3A33] p-2.5 text-[10px] leading-relaxed text-[#F5EDE1]">
                {e.res}
              </pre>
            </div>
          ))}

          <div className="rounded-2xl border border-line bg-white p-3">
            <p className="text-[11.5px] font-bold text-ink">방 목록</p>
            <p className="mt-1 break-all font-mono text-[10.5px] text-muted">
              all · ceo · lounge · studio · aircode · dev · nicehama · field · cjy · class · creative · brand
            </p>
          </div>
          <div className="rounded-2xl border border-line bg-white p-3">
            <p className="text-[11.5px] font-bold text-ink">환경변수</p>
            <pre className="mt-1 overflow-x-auto text-[10.5px] leading-relaxed text-muted">
              {`SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
OFFICE_API_KEY=           # 선택: 설정 시 x-office-key 필요
SUPABASE_TABLE=office_messages
GEMINI_API_KEY=           # 선택: @제미나이 24시간 자동 응답
GEMINI_MODEL=gemini-2.5-flash`}
            </pre>
          </div>
        </div>

        <div className="mt-3 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] rounded-full bg-ink px-4 text-[12px] font-bold text-white"
          >
            닫기
          </button>
        </div>
      </div>
    </div>
  );
}
