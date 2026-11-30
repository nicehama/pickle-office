"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Header from "@/components/Header";
import TabNav, { TabId } from "@/components/TabNav";
import OfficeMap from "@/components/OfficeMap";
import MeetingRooms from "@/components/MeetingRooms";
import WorkRoom from "@/components/WorkRoom";
import BizCenter from "@/components/BizCenter";
import StaffStatus from "@/components/StaffStatus";
import AiLimits from "@/components/AiLimits";
import MemoPad from "@/components/MemoPad";
import DispatchModal from "@/components/DispatchModal";
import ApiSpecModal from "@/components/ApiSpecModal";
import RealtimeNotify from "@/components/RealtimeNotify";
import { ROOMS, ROOM_BY_ID, StaffId } from "@/lib/data";
import { useOffice } from "@/lib/store";
import { TABS } from "@/components/TabNav";

export default function Home() {
  const [tab, setTab] = useState<TabId>("map");
  const [room, setRoom] = useState("all");
  const [dispatchOpen, setDispatchOpen] = useState(false);
  const [apiOpen, setApiOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const tasks = useOffice((s) => s.tasks);
  const staff = useOffice((s) => s.staff);
  const sendMessage = useOffice((s) => s.sendMessage);
  const syncTasks = useOffice((s) => s.syncTasks);

  useEffect(() => {
    void useOffice.persist.rehydrate();
  }, []);

  // 푸시 알림을 누르면 `/?room=nicehama` · `/?tab=work` 로 열립니다.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const roomParam = params.get("room");
    const tabParam = params.get("tab");
    if (roomParam && ROOM_BY_ID[roomParam]) {
      setRoom(roomParam);
      setTab("meeting");
    } else if (tabParam && TABS.some((t) => t.id === tabParam)) {
      setTab(tabParam as TabId);
    }
  }, []);

  // 작업실 업무는 서버 DB에서도 불러옵니다(다른 기기·새로고침에서도 같은 카드).
  const hydrated = useOffice((s) => s.hydrated);
  useEffect(() => {
    if (!hydrated) return;
    void syncTasks();
  }, [hydrated, syncTasks]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(t);
  }, [toast]);

  const urgentRooms = useMemo(() => ROOMS.reduce((a, r) => a + (r.urgent ?? 0), 0), []);
  const openTasks = useMemo(() => tasks.filter((t) => t.status !== "done").length, [tasks]);

  const go = useCallback((next: TabId) => {
    setTab(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const openRoom = useCallback(
    (id: string) => {
      setRoom(id);
      setTab("meeting");
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    [],
  );

  const handleDispatch = useCallback(
    (text: string, target: StaffId | "all") => {
      const name = target === "all" ? null : staff.find((s) => s.id === target)?.name;
      const body = name ? `@${name} ${text}` : text;
      const mentions: StaffId[] = target === "all" ? [] : [target];
      // sendMessage가 브라우저 저장과 서버(채팅 DB) 전송을 함께 처리합니다.
      sendMessage({ room: "all", from: "suho", text: body, mentions });

      setDispatchOpen(false);
      setRoom("all");
      setTab("meeting");
      setToast(name ? `${name} 님에게 지시를 남겼습니다` : "전체 지휘실에 지시를 남겼습니다");
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    [sendMessage, staff],
  );

  return (
    <main className="mx-auto min-h-screen w-full max-w-[1120px] px-3 pb-16 sm:px-5 lg:px-8">
      <RealtimeNotify />
      <Header onDispatch={() => setDispatchOpen(true)} />
      <TabNav active={tab} onChange={go} urgentRooms={urgentRooms} openTasks={openTasks} />

      <div key={tab} className="mt-5 animate-fadeIn sm:mt-6">
        {tab === "map" ? <OfficeMap onTab={go} onOpenRoom={openRoom} onDispatch={() => setDispatchOpen(true)} /> : null}
        {tab === "meeting" ? (
          <MeetingRooms roomId={room} setRoomId={setRoom} onToast={setToast} onOpenApi={() => setApiOpen(true)} />
        ) : null}
        {tab === "work" ? <WorkRoom onToast={setToast} /> : null}
        {tab === "biz" ? <BizCenter onToast={setToast} /> : null}
        {tab === "staff" ? <StaffStatus onToast={setToast} onGoRoom={openRoom} /> : null}
        {tab === "ai" ? <AiLimits onToast={setToast} /> : null}
        {tab === "memo" ? <MemoPad onToast={setToast} /> : null}
      </div>

      <footer className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-line/70 px-1 pt-4 text-[10.5px] text-muted">
        <span>수호 비서실 · 대표실 · 지휘실 · 대회의실 · 부서 오피스 · 라운지</span>
        <span>클레이 3D 오피스 · AI 비서·직원 {staff.length}명 가동 중</span>
      </footer>

      <DispatchModal open={dispatchOpen} onClose={() => setDispatchOpen(false)} onSend={handleDispatch} />
      <ApiSpecModal open={apiOpen} onClose={() => setApiOpen(false)} />

      {toast ? (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 z-[60] max-w-[92vw] -translate-x-1/2 animate-pop rounded-full bg-[#3F3A33] px-4 py-2.5 text-[12px] font-semibold text-white shadow-[0_18px_40px_-18px_rgba(63,58,51,0.8)]"
        >
          {toast}
        </div>
      ) : null}
    </main>
  );
}
