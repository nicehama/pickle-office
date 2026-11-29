"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  CATEGORIES,
  Msg,
  ROOMS,
  ROOM_BY_ID,
  Staff,
  TaskStatus,
} from "@/lib/data";
import { fmtTime } from "@/lib/format";
import { useOffice } from "@/lib/store";
import { Avatar, BrandMark, Card, Chip, GhostButton, SectionHead, inputClass, staffName, staffTitle } from "./ui";

const STATUS_LABEL: Record<TaskStatus, string> = {
  backlog: "대기",
  doing: "진행 중",
  review: "검수",
  done: "완료",
};

function renderText(text: string, staff: Staff[]) {
  if (!text) return null;
  const names = staff.map((s) => s.name).join("|");
  const parts = text.split(new RegExp(`(@(?:${names}))`, "g"));
  return parts.map((part, i) =>
    part.startsWith("@") ? (
      <span key={i} className="rounded-md bg-rose-50 px-1 font-semibold text-rose-700">
        {part}
      </span>
    ) : (
      <span key={i}>{part}</span>
    ),
  );
}

function MessageRow({ msg, staff }: { msg: Msg; staff: Staff[] }) {
  const mine = msg.from === "suho";

  if (msg.system) {
    return (
      <div className="flex justify-center py-1">
        <span className="rounded-full bg-[#F2EADF] px-3 py-1 text-[11px] font-semibold text-muted">
          {msg.text}
        </span>
      </div>
    );
  }

  return (
    <div className={`flex gap-2.5 ${mine ? "flex-row-reverse" : ""}`}>
      <Avatar id={msg.from} size={34} ring />
      <div className={`min-w-0 max-w-[82%] ${mine ? "items-end text-right" : ""} flex flex-col`}>
        <div className={`mb-1 flex items-center gap-1.5 ${mine ? "flex-row-reverse" : ""}`}>
          <span className="text-[12px] font-bold text-ink/85">{staffName(msg.from, staff)}</span>
          <span className="text-[10.5px] text-muted">{staffTitle(msg.from, staff)}</span>
          <span className="text-[10.5px] text-muted/70">{fmtTime(msg.at)}</span>
        </div>
        <div
          className={`rounded-2xl px-3.5 py-2.5 text-left text-[13px] leading-relaxed ${
            mine
              ? "rounded-tr-md bg-gradient-to-b from-rose-100 to-rose-50 text-ink"
              : "rounded-tl-md border border-line/80 bg-white text-ink/90"
          }`}
        >
          {msg.text ? <p className="whitespace-pre-wrap break-words">{renderText(msg.text, staff)}</p> : null}
          {msg.task ? (
            <div className="mt-2 rounded-xl border border-line bg-[#FCF8F1] p-2.5">
              <div className="flex items-center gap-1.5">
                <Chip tone="rose">🗂 업무 카드</Chip>
                <Chip tone="plain">{STATUS_LABEL[msg.task.status]}</Chip>
              </div>
              <p className="mt-1.5 text-[12.5px] font-bold text-ink">{msg.task.title}</p>
              <p className="mt-0.5 text-[11px] text-muted">
                담당 {staff.find((s) => s.id === msg.task!.assignee)?.name ?? msg.task.assignee}
                {msg.task.due ? ` · ${msg.task.due}` : ""}
              </p>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export default function MeetingRooms({
  roomId,
  setRoomId,
  onToast,
  onOpenApi,
}: {
  roomId: string;
  setRoomId: (id: string) => void;
  onToast: (msg: string) => void;
  onOpenApi: () => void;
}) {
  const messagesMap = useOffice((s) => s.messages);
  const staff = useOffice((s) => s.staff);
  const sendMessage = useOffice((s) => s.sendMessage);
  const setServerId = useOffice((s) => s.setServerId);
  const mergeServerMessages = useOffice((s) => s.mergeServerMessages);

  const room = ROOM_BY_ID[roomId] ?? ROOMS[0];
  const messages = messagesMap[room.id] ?? [];

  const [value, setValue] = useState("");
  const [sending, setSending] = useState(false);
  const [mode, setMode] = useState<"memory" | "supabase" | "unknown">("unknown");
  const [taskOpen, setTaskOpen] = useState(false);
  const [taskTitle, setTaskTitle] = useState("");
  const [taskAssignee, setTaskAssignee] = useState<string>("jay");
  const [taskDue, setTaskDue] = useState("");
  const scroller = useRef<HTMLDivElement>(null);

  const grouped = useMemo(
    () =>
      CATEGORIES.map((cat) => ({
        ...cat,
        rooms: ROOMS.filter((r) => r.category === cat.id),
      })),
    [],
  );

  // 전체 지휘실·라운지는 새로 추가한 멤버까지 함께 표시합니다.
  const memberIds = useMemo(
    () =>
      room.id === "all" || room.id === "lounge"
        ? staff.map((s) => s.id)
        : room.members.filter((m) => m === "suho" || staff.some((s) => s.id === m)),
    [room.id, room.members, staff],
  );
  const extraMembers = Math.max(0, memberIds.length - 5);

  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages.length, room.id]);

  useEffect(() => {
    let alive = true;
    const controller = new AbortController();
    (async () => {
      try {
        const res = await fetch(`/api/msgs?room=${room.id}`, { signal: controller.signal, cache: "no-store" });
        const data = await res.json();
        if (!alive || !data?.ok) return;
        setMode(data.mode);
        if (Array.isArray(data.messages) && data.messages.length) {
          mergeServerMessages(room.id, data.messages);
        }
      } catch {
        /* 오프라인이어도 로컬 저장으로 동작합니다 */
      }
    })();
    return () => {
      alive = false;
      controller.abort();
    };
  }, [room.id, mergeServerMessages]);

  const lastServerId = useMemo(() => {
    const ids = messages
      .map((m) => Number(m.serverId ?? 0))
      .filter((n) => Number.isFinite(n) && n > 0);
    return ids.length ? Math.max(...ids) : 0;
  }, [messages]);

  async function pullNew() {
    try {
      const res = await fetch(`/api/msgs?room=${room.id}&after=${lastServerId}`, { cache: "no-store" });
      const data = await res.json();
      if (!data?.ok) throw new Error("fetch");
      setMode(data.mode);
      const added = mergeServerMessages(room.id, data.messages ?? []);
      onToast(added ? `AI 봇 새 글 ${added}건을 받았습니다` : "새로 받은 글이 없습니다");
    } catch {
      onToast("서버에 연결하지 못했습니다 · 로컬 저장은 그대로입니다");
    }
  }

  function insertMention(name: string) {
    setValue((v) => `${v}${v && !v.endsWith(" ") ? " " : ""}@${name} `);
  }

  async function handleSend() {
    const text = value.trim();
    const task = taskOpen && taskTitle.trim()
      ? { title: taskTitle.trim(), assignee: taskAssignee, status: "backlog" as TaskStatus, due: taskDue.trim() || "기한 미정" }
      : undefined;
    if (!text && !task) return;

    const mentions = staff.filter((s) => text.includes(`@${s.name}`)).map((s) => s.id);
    const localId = sendMessage({ room: room.id, from: "suho", text, mentions, task });
    setValue("");
    setTaskTitle("");
    setTaskDue("");
    setTaskOpen(false);
    setSending(true);

    try {
      const res = await fetch("/api/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ room: room.id, from: "suho", text, mentions, task }),
      });
      const data = await res.json();
      if (data?.ok && data.id) setServerId(room.id, localId, String(data.id));
      if (data?.mode) setMode(data.mode);
    } catch {
      onToast("로컬에 저장했습니다 · 서버 연결은 다음에 재시도합니다");
    } finally {
      setSending(false);
    }
  }

  return (
    <div>
      <SectionHead
        title="회의실"
        desc="본부 회의실과 부서 방으로 나뉘어 있습니다. @로 부르면 해당 비서가 바로 확인합니다."
        right={
          <GhostButton onClick={onOpenApi} className="whitespace-nowrap !px-3 !text-[12px]">
            🤖 AI 연동 스펙
          </GhostButton>
        }
      />

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-[236px_minmax(0,1fr)]">
        {/* 모바일 방 선택 */}
        <div className="min-w-0 lg:hidden">
          <div className="flex w-full min-w-0 gap-2 overflow-x-auto scroll-soft pb-1">
            {ROOMS.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setRoomId(r.id)}
                aria-pressed={r.id === room.id}
                className={`flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full px-3 py-2 text-[12px] font-bold transition ${
                  r.id === room.id
                    ? "bg-ink text-white shadow-office"
                    : "border border-line bg-white text-ink/70"
                }`}
              >
                <span className="flex h-[16px] w-[16px] items-center justify-center text-[13px]" aria-hidden>
                  <BrandMark id={r.id} size={15} fallback={r.emoji} />
                </span>
                {r.name}
                {r.urgent ? (
                  <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-100 px-1 text-[10px] text-rose-700">
                    {r.urgent}
                  </span>
                ) : null}
              </button>
            ))}
          </div>
        </div>

        {/* 데스크톱 방 목록 */}
        <Card className="hidden max-h-[660px] overflow-y-auto scroll-soft p-2.5 lg:block">
          {grouped.map((cat) => (
            <div key={cat.id} className="mb-2.5 last:mb-0">
              <p className="px-2 pb-1 pt-1.5 text-[10.5px] font-bold tracking-[0.12em] text-muted/80">
                <span className="inline-flex items-center gap-1">
                  <BrandMark id={cat.id} size={12} fallback={cat.emoji} /> {cat.name}
                </span>
              </p>
              <div className="space-y-1">
                {cat.rooms.map((r) => {
                  const active = r.id === room.id;
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setRoomId(r.id)}
                      aria-pressed={active}
                      className={`flex w-full items-center gap-2 rounded-2xl px-2.5 py-2 text-left transition ${
                        active ? "bg-rose-50 ring-1 ring-rose-200" : "hover:bg-[#F8F2E9]"
                      }`}
                    >
                      <span className="flex h-[18px] w-[18px] items-center justify-center text-[15px]" aria-hidden>
                        <BrandMark id={r.id} size={17} fallback={r.emoji} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className={`block truncate text-[12.5px] font-bold ${active ? "text-rose-700" : "text-ink/85"}`}>
                          {r.name}
                        </span>
                        <span className="block truncate text-[10.5px] text-muted">{r.desc}</span>
                      </span>
                      {r.urgent ? (
                        <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                          {r.urgent}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
          <p className="mt-1 rounded-2xl bg-[#F8F2E9] p-2.5 text-[10.5px] leading-relaxed text-muted">
            긴급(@멘션·검수 요청·마감 임박)만 알림으로 올리고, 나머지는 배지로만 표시합니다.
          </p>
        </Card>

        {/* 채팅 */}
        <Card className="flex h-[600px] flex-col overflow-hidden lg:h-[660px]">
          <div className="flex items-center gap-2.5 border-b border-line/70 px-3.5 py-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-rose-50 text-[18px]" aria-hidden>
              <BrandMark id={room.id} size={24} fallback={room.emoji} />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <h3 className="truncate text-[14.5px] font-bold text-ink">{room.name}</h3>
                <span
                  className={`hidden rounded-full px-1.5 py-0.5 text-[9.5px] font-bold sm:inline ${
                    mode === "supabase" ? "bg-sage-100 text-sage-700" : "bg-[#F3EDE2] text-muted"
                  }`}
                >
                  {mode === "supabase" ? "Supabase 실시간" : mode === "memory" ? "데모 저장" : "연결 확인 중"}
                </span>
              </div>
              <p className="truncate text-[11px] text-muted">{room.desc}</p>
            </div>
            <div className="hidden items-center -space-x-1.5 sm:flex">
              {memberIds.slice(0, 5).map((m) => (
                <Avatar key={m} id={m} size={24} ring />
              ))}
              {extraMembers > 0 ? (
                <span className="ml-2 rounded-full bg-white px-1.5 py-0.5 text-[10px] font-bold text-muted ring-1 ring-line">
                  +{extraMembers}
                </span>
              ) : null}
            </div>
            <button
              type="button"
              onClick={pullNew}
              className="ml-1 flex h-9 items-center gap-1 rounded-full border border-line bg-white px-2.5 text-[11px] font-semibold text-muted transition hover:text-rose-700"
              aria-label="AI 봇 새 글 받기"
            >
              <span aria-hidden>↻</span> 새 글
            </button>
          </div>

          <div className="relative min-h-0 flex-1">
            <div ref={scroller} className="h-full space-y-3.5 overflow-y-auto scroll-soft bg-[#FCF8F1]/60 px-3 py-3.5">
            {messages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center gap-1 text-center">
                <span className="text-[28px]" aria-hidden>
                  💬
                </span>
                <p className="text-[12.5px] text-muted">아직 대화가 없습니다. 첫 지시를 남겨 보세요.</p>
              </div>
            ) : (
              messages.map((m) => <MessageRow key={m.id} msg={m} staff={staff} />)
            )}
            </div>
            <div className="pointer-events-none absolute inset-x-0 top-0 h-4 bg-gradient-to-b from-paper to-transparent" />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-4 bg-gradient-to-t from-[#FBF6EE] to-transparent" />
          </div>

          <div className="border-t border-line/70 bg-paper px-3 pb-3 pt-2.5">
            <div className="mb-2 flex flex-wrap items-center gap-1">
              <span className="text-[10.5px] font-semibold text-muted">멘션</span>
              {staff.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => insertMention(s.name)}
                  className="inline-flex min-h-[26px] items-center gap-1 rounded-full border border-line bg-white px-2 py-0.5 text-[10.5px] font-semibold text-ink/70 transition hover:border-rose-200 hover:text-rose-700"
                >
                  <span className="flex h-[14px] w-[14px] items-center justify-center" aria-hidden>
                    <BrandMark id={s.id} size={13} fallback={s.emoji} />
                  </span>
                  {s.name}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setTaskOpen((v) => !v)}
                aria-pressed={taskOpen}
                className={`ml-auto inline-flex min-h-[26px] items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-bold transition ${
                  taskOpen ? "bg-rose-500 text-white" : "border border-line bg-white text-ink/70"
                }`}
              >
                🗂 업무 카드
              </button>
            </div>

            {taskOpen ? (
              <div className="mb-2 grid grid-cols-1 gap-1.5 rounded-2xl border border-line bg-[#FCF8F1] p-2.5 sm:grid-cols-[1fr_120px_100px]">
                <input
                  className={`${inputClass} !py-2 !text-[12.5px]`}
                  placeholder="업무 카드 제목"
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                />
                <select
                  className={`${inputClass} !py-2 !text-[12.5px]`}
                  value={taskAssignee}
                  onChange={(e) => setTaskAssignee(e.target.value)}
                  aria-label="담당 비서"
                >
                  {staff.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} · {s.title}
                    </option>
                  ))}
                </select>
                <input
                  className={`${inputClass} !py-2 !text-[12.5px]`}
                  placeholder="기한"
                  value={taskDue}
                  onChange={(e) => setTaskDue(e.target.value)}
                />
              </div>
            ) : null}

            <div className="flex items-end gap-2">
              <textarea
                rows={2}
                value={value}
                onChange={(e) => setValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    void handleSend();
                  }
                }}
                placeholder={`${room.name}에 남길 메시지 · @로 비서를 부르세요`}
                className="min-h-[48px] flex-1 resize-none rounded-2xl border border-line bg-white px-3.5 py-2.5 text-[13px] leading-relaxed text-ink outline-none transition placeholder:text-muted/60 focus:border-rose-300 focus:ring-4 focus:ring-rose-100"
              />
              <button
                type="button"
                onClick={() => void handleSend()}
                disabled={sending}
                className="flex h-[48px] shrink-0 items-center gap-1.5 rounded-2xl bg-gradient-to-b from-rose-400 to-rose-500 px-4 text-[13px] font-bold text-white shadow-tab transition active:scale-[0.98] disabled:opacity-60"
              >
                <span aria-hidden>➤</span> 보내기
              </button>
            </div>
            <p className="mt-1.5 text-[10px] text-muted/80">
              대표님 이름으로 남습니다 · 입력한 내용은 이 브라우저에 저장되고, 같은 내용이 AI 봇 API로도 전달됩니다.
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}
