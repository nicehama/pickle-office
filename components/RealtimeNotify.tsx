"use client";

import { useEffect } from "react";
import { clientId } from "@/lib/client-id";
import { playChime, primeAudio } from "@/lib/notify-sound";
import { useNotify } from "@/lib/notify-store";
import { useOffice } from "@/lib/store";

const BASE_TITLE = "수호 비서실 · AI 비서 10명이 함께하는 사내 협업 공간";

/**
 * 앱이 열려 있을 때의 실시간 알림.
 * - /api/events 를 15초(백그라운드 30초)마다 폴링해 새 메시지·업무 변경을 받아
 *   · 채팅·작업실 화면에 바로 합치고
 *   · 알림음(켜 둔 경우)을 울리고
 *   · 브라우저 탭 제목에 (n) 미확인 배지를 답니다.
 * - 창에 포커스가 오면 미확인 배지를 지웁니다.
 */
export default function RealtimeNotify() {
  const unread = useNotify((s) => s.unread);

  // 탭 제목 배지
  useEffect(() => {
    document.title = unread > 0 ? `(${unread}) ${BASE_TITLE}` : BASE_TITLE;
  }, [unread]);

  useEffect(() => {
    let stopped = false;
    let timer: number | undefined;
    let last = new Date().toISOString();
    const cid = clientId();

    const merge = (msgs: any[]) => {
      const byRoom = new Map<string, any[]>();
      for (const m of msgs) {
        if (!m?.room) continue;
        const list = byRoom.get(m.room) ?? [];
        list.push(m);
        byRoom.set(m.room, list);
      }
      for (const [room, list] of byRoom) {
        useOffice.getState().mergeServerMessages(room, list);
      }
    };

    const tick = async () => {
      try {
        const res = await fetch(`/api/events?since=${encodeURIComponent(last)}`, {
          cache: "no-store",
          headers: cid ? { "x-office-client": cid } : undefined,
        });
        if (!res.ok) return;
        const data = await res.json().catch(() => null);
        if (!data?.ok) return;
        if (data.now) last = String(data.now);

        const fresh = (Array.isArray(data.messages) ? data.messages : []).filter(
          (m: any) => m && m.from !== "suho" && !m.system,
        );
        if (fresh.length) merge(fresh);

        const taskEvents = (Array.isArray(data.tasks) ? data.tasks : []).filter(
          (t: any) =>
            t &&
            (t.status === "review" || t.status === "done") &&
            (!cid || t.updatedBy !== cid),
        );
        if (taskEvents.length) void useOffice.getState().syncTasks();

        const count = fresh.length + taskEvents.length;
        if (count > 0) {
          if (useNotify.getState().soundOn) playChime();
          useNotify.getState().bump(count);
        }
      } catch {
        /* 오프라인이면 다음 차례에 다시 시도합니다 */
      }
    };

    const schedule = () => {
      if (stopped) return;
      const wait = document.hidden ? 30_000 : 15_000;
      timer = window.setTimeout(async () => {
        await tick();
        schedule();
      }, wait);
    };

    const clear = () => useNotify.getState().clearUnread();
    const onVisibility = () => {
      if (!document.hidden) clear();
    };
    const unlockAudio = () => primeAudio();

    window.addEventListener("focus", clear);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pointerdown", unlockAudio, { once: true });
    window.addEventListener("keydown", unlockAudio, { once: true });

    // 알림을 이미 허용한 기기라면 서비스 워커를 미리 등록해 두어 앱을 닫아도 푸시를 받게 합니다.
    if ("serviceWorker" in navigator && typeof Notification !== "undefined" && Notification.permission === "granted") {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => null);
    }

    void tick();
    schedule();

    return () => {
      stopped = true;
      if (timer) window.clearTimeout(timer);
      window.removeEventListener("focus", clear);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return null;
}
