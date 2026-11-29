"use client";

import { useEffect, useState } from "react";
import { PushState, useNotify } from "@/lib/notify-store";

const PUSH_LABEL: Record<PushState, string> = {
  unknown: "확인 중…",
  on: "켜짐 · 이 기기로 받습니다",
  off: "꺼짐",
  unsupported: "이 브라우저는 웹 푸시를 지원하지 않습니다",
  "ios-install": "아이폰은 홈 화면에 추가한 앱에서만 됩니다",
  blocked: "브라우저에서 알림이 차단되어 있습니다",
  "no-key": "서버에 VAPID 키가 아직 없습니다",
  error: "알림을 켜지 못했습니다",
};

const DOT: Record<PushState, string> = {
  unknown: "bg-[#C9A97C]",
  on: "bg-[#6FA96B]",
  off: "bg-[#C7BFB2]",
  unsupported: "bg-[#C7BFB2]",
  "ios-install": "bg-[#D9A24B]",
  blocked: "bg-[#C9636F]",
  "no-key": "bg-[#D9A24B]",
  error: "bg-[#C9636F]",
};

export default function NotifyCenter() {
  const push = useNotify((s) => s.push);
  const soundOn = useNotify((s) => s.soundOn);
  const unread = useNotify((s) => s.unread);
  const busy = useNotify((s) => s.busy);
  const message = useNotify((s) => s.message);
  const refreshPush = useNotify((s) => s.refreshPush);
  const enablePush = useNotify((s) => s.enablePush);
  const disablePush = useNotify((s) => s.disablePush);
  const testPush = useNotify((s) => s.testPush);
  const toggleSound = useNotify((s) => s.toggleSound);

  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setMounted(true);
    void refreshPush();
  }, [refreshPush]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const pushOn = push === "on";
  const chip =
    "relative inline-flex min-h-[32px] items-center gap-1 rounded-full bg-white px-2.5 py-1.5 text-[11.5px] font-bold text-ink/70 shadow-office transition hover:text-ink";

  return (
    <div className="relative">
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-label={unread > 0 ? `알림 설정 · 안 읽은 소식 ${unread}건` : "알림 설정"}
          className={chip}
        >
          <span aria-hidden className={pushOn ? "" : "opacity-60"}>
            {pushOn ? "🔔" : "🔕"}
          </span>
          <span className="hidden sm:inline">알림</span>
          {mounted && unread > 0 ? (
            <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
              {unread > 99 ? "99+" : unread}
            </span>
          ) : null}
        </button>
        <button
          type="button"
          onClick={toggleSound}
          role="switch"
          aria-checked={mounted ? soundOn : true}
          aria-label={soundOn ? "알림음 끄기" : "알림음 켜기"}
          title={soundOn ? "알림음 켜짐" : "알림음 꺼짐"}
          className={chip}
        >
          <span aria-hidden className={soundOn ? "" : "opacity-60"}>
            {soundOn ? "🔊" : "🔇"}
          </span>
          <span className="hidden lg:inline">소리</span>
        </button>
      </div>

      {open ? (
        <>
          <div className="fixed inset-0 z-40" aria-hidden onClick={() => setOpen(false)} />
          <div
            role="dialog"
            aria-label="알림 설정"
            className="scroll-soft fixed left-3 right-3 top-[76px] z-50 max-h-[calc(100vh-96px)] animate-fadeIn overflow-y-auto rounded-[22px] border border-white/80 bg-paper p-4 shadow-[0_24px_60px_-24px_rgba(63,58,51,0.55)] sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mt-2 sm:max-h-none sm:w-[308px] sm:overflow-visible"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[14px] font-bold text-ink">알림 설정</p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-muted">
                  새 메시지·업무 소식을 이 기기로 받습니다.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="닫기"
                className="-mr-1 -mt-1 rounded-full px-1.5 py-0.5 text-[13px] text-muted hover:text-ink"
              >
                ✕
              </button>
            </div>

            <div className="mt-3 rounded-[16px] border border-line/80 bg-white/80 p-3">
              <div className="flex items-center gap-1.5">
                <span className={`inline-block h-2 w-2 rounded-full ${DOT[push]}`} aria-hidden />
                <span className="text-[11.5px] font-bold text-ink/80">웹 푸시</span>
                <span className="ml-auto rounded-full bg-paper px-2 py-0.5 text-[10.5px] font-semibold text-muted">
                  {pushOn ? "ON" : "OFF"}
                </span>
              </div>
              <p className="mt-1.5 text-[11.5px] leading-relaxed text-ink/70">{PUSH_LABEL[push]}</p>

              <button
                type="button"
                disabled={busy || push === "unsupported"}
                onClick={() => (pushOn ? void disablePush() : void enablePush())}
                className={`mt-2.5 w-full rounded-full px-3 py-2 text-[12px] font-bold transition disabled:opacity-50 ${
                  pushOn
                    ? "border border-line bg-white text-ink/70 hover:text-ink"
                    : "bg-gradient-to-b from-rose-300 to-rose-500 text-white shadow-tab"
                }`}
              >
                {busy ? "처리 중…" : pushOn ? "이 기기 알림 끄기" : "알림 켜기"}
              </button>

              {pushOn ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void testPush()}
                  className="mt-1.5 w-full rounded-full px-3 py-1.5 text-[11.5px] font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                >
                  테스트 알림 보내기
                </button>
              ) : null}

              {message ? (
                <p className="mt-2 rounded-xl bg-[#FCF8F1] px-2.5 py-2 text-[11px] leading-relaxed text-ink/70">
                  {message}
                </p>
              ) : null}
            </div>

            <div className="mt-2.5 flex items-center justify-between gap-2 rounded-[16px] border border-line/80 bg-white/80 px-3 py-2.5">
              <div className="min-w-0">
                <p className="text-[11.5px] font-bold text-ink/80">알림음</p>
                <p className="mt-0.5 text-[10.5px] text-muted">화면이 열려 있을 때 짧은 소리로 알립니다</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={soundOn}
                aria-label="알림음"
                onClick={toggleSound}
                className={`relative h-6 w-10 shrink-0 rounded-full transition ${
                  soundOn ? "bg-[#8FAE85]" : "bg-line"
                }`}
              >
                <span
                  className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${
                    soundOn ? "left-[18px]" : "left-0.5"
                  }`}
                />
              </button>
            </div>

            <p className="mt-2.5 rounded-[14px] bg-[#FCF8F1] px-3 py-2 text-[10.5px] leading-relaxed text-muted">
              아이폰은 <b className="text-ink/70">Safari → 공유 → 홈 화면에 추가</b> 후, 홈 화면의{" "}
              <b className="text-ink/70">수호 비서실</b> 앱에서 알림을 켜야 합니다(iOS 16.4 이상). 탭 제목의{" "}
              <b className="text-ink/70">(숫자)</b>는 안 읽은 소식 수입니다.
            </p>
          </div>
        </>
      ) : null}
    </div>
  );
}
