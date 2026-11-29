"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  CATEGORIES,
  MENTION_ALL,
  Msg,
  MsgFile,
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

const MAX_FILES = 6;
const MAX_FILE_BYTES = 8 * 1024 * 1024; // 원본 기준
// 브라우저 저장(localStorage)과 서버 전송을 같이 쓰므로 메시지 한 건의 첨부 용량을 제한합니다.
const MAX_ATTACH_CHARS = 2_400_000; // data URL 문자수 합계(약 1.8MB)

function escapeRegExp(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function fmtBytes(n: number) {
  if (!n) return "";
  if (n < 1024) return `${n}B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)}KB`;
  return `${(n / (1024 * 1024)).toFixed(1)}MB`;
}

function renderText(text: string, staff: Staff[]) {
  if (!text) return null;
  const names = staff.map((s) => escapeRegExp(s.name)).join("|");
  const parts = text.split(new RegExp(`(@(?:${escapeRegExp(MENTION_ALL)}|${names}))`, "g"));
  return parts.map((part, i) =>
    part.startsWith("@") ? (
      <span
        key={i}
        className={`rounded-md px-1 font-semibold ${
          part === `@${MENTION_ALL}` ? "bg-rose-500 text-white" : "bg-rose-50 text-rose-700"
        }`}
      >
        {part}
      </span>
    ) : (
      <span key={i}>{part}</span>
    ),
  );
}

/** 이미지는 브라우저에서 줄여서 저장합니다(iOS HEIC 포함, 실패하면 원본 그대로). */
function readAsDataUrl(file: File | Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(reader.error ?? new Error("read_failed"));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("image_decode_failed"));
    img.src = src;
  });
}

async function fileToAttachment(file: File): Promise<MsgFile> {
  const raw = await readAsDataUrl(file);
  const isImage = file.type.startsWith("image/");
  if (!isImage) {
    return { name: file.name, type: file.type || "application/octet-stream", size: file.size, dataUrl: raw };
  }
  try {
    const img = await loadImage(raw);
    if (raw.length < 500_000) {
      return { name: file.name, type: file.type, size: file.size, dataUrl: raw };
    }
    // 큰 사진은 저장 공간을 아끼기 위해 단계적으로 줄입니다.
    const steps: Array<[number, number]> = [
      [1400, 0.72],
      [1200, 0.62],
      [1000, 0.5],
    ];
    let out = raw;
    for (const [edge, quality] of steps) {
      const scale = Math.min(1, edge / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("no_canvas");
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      out = canvas.toDataURL("image/jpeg", quality);
      if (out.length < 500_000) break;
    }
    return {
      name: file.name.replace(/\.(png|webp|heic|heif|gif)$/i, ".jpg"),
      type: "image/jpeg",
      size: Math.round(out.length * 0.75),
      dataUrl: out,
    };
  } catch {
    return { name: file.name, type: file.type, size: file.size, dataUrl: raw };
  }
}

function MessageRow({ msg, staff }: { msg: Msg; staff: Staff[] }) {
  const mine = msg.from === "suho";
  const everyone = Boolean(staff.length > 1 && msg.mentions && msg.mentions.length >= staff.length);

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
          {everyone ? (
            <span className="rounded-full bg-rose-500 px-1.5 py-[1px] text-[9.5px] font-bold text-white">
              전체 호출
            </span>
          ) : null}
        </div>
        <div
          className={`rounded-2xl px-3.5 py-2.5 text-left text-[13px] leading-relaxed ${
            mine
              ? "rounded-tr-md bg-gradient-to-b from-rose-100 to-rose-50 text-ink"
              : "rounded-tl-md border border-line/80 bg-white text-ink/90"
          }`}
        >
          {msg.text ? <p className="whitespace-pre-wrap break-words">{renderText(msg.text, staff)}</p> : null}

          {msg.files?.length ? (
            <div className={`space-y-1.5 ${msg.text ? "mt-2" : ""}`}>
              {msg.files.map((f, i) =>
                f.type.startsWith("image/") ? (
                  <a key={i} href={f.dataUrl} download={f.name} className="block" aria-label={`${f.name} 내려받기`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={f.dataUrl}
                      alt={f.name}
                      className="max-h-[240px] w-auto max-w-full rounded-xl border border-line/80 object-contain"
                    />
                  </a>
                ) : (
                  <a
                    key={i}
                    href={f.dataUrl}
                    download={f.name}
                    className="flex items-center gap-2 rounded-xl border border-line bg-white px-2.5 py-2 text-[11.5px] font-semibold text-ink/80"
                  >
                    <span aria-hidden>📄</span>
                    <span className="min-w-0 flex-1 truncate">{f.name}</span>
                    <span className="shrink-0 text-[10px] font-medium text-muted">{fmtBytes(f.size)}</span>
                  </a>
                ),
              )}
            </div>
          ) : null}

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
  const [attachments, setAttachments] = useState<MsgFile[]>([]);
  const [reading, setReading] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const sendingRef = useRef(false);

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
  const allMentioned = value.includes(`@${MENTION_ALL}`);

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

  async function handleFiles(list: FileList | null) {
    if (!list || list.length === 0) return;
    const picked = Array.from(list);
    if (attachments.length + picked.length > MAX_FILES) {
      onToast(`첨부는 한 번에 ${MAX_FILES}개까지 올릴 수 있습니다`);
      return;
    }
    const tooBig = picked.find((f) => f.size > MAX_FILE_BYTES);
    if (tooBig) {
      onToast(`${tooBig.name} 은(는) 8MB를 넘습니다 · 더 작은 파일을 골라 주세요`);
      return;
    }
    setReading(true);
    try {
      const next: MsgFile[] = [];
      let total = attachments.reduce((n, f) => n + f.dataUrl.length, 0);
      for (const file of picked) {
        const att = await fileToAttachment(file);
        total += att.dataUrl.length;
        if (total > MAX_ATTACH_CHARS) {
          onToast("첨부 용량이 너무 큽니다 · 사진 수를 줄이거나 작은 파일로 다시 시도해 주세요");
          break;
        }
        next.push(att);
      }
      if (next.length) setAttachments((prev) => [...prev, ...next]);
    } catch {
      onToast("첨부를 읽지 못했습니다 · 다시 시도해 주세요");
    } finally {
      setReading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  function removeAttachment(index: number) {
    setAttachments((prev) => prev.filter((_, i) => i !== index));
  }

  function handleSend() {
    if (sendingRef.current) return;
    const text = value.trim();
    const files = attachments;
    const task =
      taskOpen && taskTitle.trim()
        ? {
            title: taskTitle.trim(),
            assignee: taskAssignee,
            status: "backlog" as TaskStatus,
            due: taskDue.trim() || "기한 미정",
          }
        : undefined;
    if (!text && !task && files.length === 0) return;

    sendingRef.current = true;
    setSending(true);

    // @전체 는 모든 비서를 한 번에 부릅니다.
    const mentions = allMentioned
      ? staff.map((s) => s.id)
      : staff.filter((s) => text.includes(`@${s.name}`)).map((s) => s.id);

    sendMessage({ room: room.id, from: "suho", text, mentions, task, files });

    setValue("");
    setAttachments([]);
    setTaskTitle("");
    setTaskDue("");
    setTaskOpen(false);
    if (allMentioned) onToast(`전체 비서·직원 ${staff.length}명을 한 번에 호출했습니다`);

    window.setTimeout(() => {
      sendingRef.current = false;
      setSending(false);
    }, 350);
  }

  const canSend = Boolean(value.trim() || attachments.length || (taskOpen && taskTitle.trim()));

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
              <button
                type="button"
                onClick={() => insertMention(MENTION_ALL)}
                aria-pressed={allMentioned}
                aria-label="전체 비서 호출"
                className={`inline-flex min-h-[26px] items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-bold transition ${
                  allMentioned
                    ? "bg-rose-500 text-white"
                    : "border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
                }`}
              >
                <span aria-hidden>👥</span>@{MENTION_ALL}
              </button>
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
                  className={`${inputClass} !py-2 !text-[16px] sm:!text-[12.5px]`}
                  placeholder="업무 카드 제목"
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                />
                <select
                  className={`${inputClass} !py-2 !text-[16px] sm:!text-[12.5px]`}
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
                  className={`${inputClass} !py-2 !text-[16px] sm:!text-[12.5px]`}
                  placeholder="기한"
                  value={taskDue}
                  onChange={(e) => setTaskDue(e.target.value)}
                />
              </div>
            ) : null}

            {attachments.length ? (
              <ul className="mb-2 flex flex-wrap items-end gap-2" aria-label="첨부 미리보기">
                {attachments.map((f, i) => (
                  <li key={`${f.name}-${i}`} className="relative">
                    {f.type.startsWith("image/") ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={f.dataUrl}
                        alt={f.name}
                        className="h-16 w-16 rounded-xl border border-line object-cover"
                      />
                    ) : (
                      <span className="flex h-16 max-w-[180px] flex-col justify-center gap-0.5 rounded-xl border border-line bg-white px-2 text-[10.5px] font-semibold text-ink/75">
                        <span aria-hidden>📄</span>
                        <span className="truncate">{f.name}</span>
                        <span className="text-[9.5px] font-medium text-muted">{fmtBytes(f.size)}</span>
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => removeAttachment(i)}
                      aria-label={`${f.name} 첨부 취소`}
                      className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full border border-white bg-ink text-[10px] font-bold text-white"
                    >
                      ✕
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}

            <div className="flex items-end gap-2">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={reading}
                aria-label="사진·파일 첨부"
                title="사진·파일 첨부"
                className="flex h-[48px] w-[48px] shrink-0 items-center justify-center rounded-2xl border border-line bg-white text-[18px] text-ink/70 transition hover:border-rose-200 hover:text-rose-700 disabled:opacity-60"
              >
                <span aria-hidden>{reading ? "⏳" : "📎"}</span>
              </button>
              <input
                ref={fileRef}
                type="file"
                multiple
                accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.hwp,.hwpx,.zip,.txt,.csv"
                className="hidden"
                aria-label="사진·파일 선택"
                onChange={(e) => void handleFiles(e.target.files)}
              />
              <textarea
                rows={2}
                value={value}
                onChange={(e) => setValue(e.target.value)}
                onKeyDown={(e) => {
                  // 한글 조합 중(IME) 엔터는 전송하지 않습니다 — 두 번 전송되는 버그 방지
                  const composing =
                    (e.nativeEvent as KeyboardEvent & { isComposing?: boolean }).isComposing ||
                    e.keyCode === 229;
                  if (e.key === "Enter" && !e.shiftKey && !composing) {
                    e.preventDefault();
                    handleSend();
                  }
                }}
                placeholder={`${room.name}에 남길 메시지 · @로 비서를 부르세요`}
                className="min-h-[48px] flex-1 resize-none rounded-2xl border border-line bg-white px-3.5 py-2.5 text-[16px] leading-relaxed text-ink outline-none transition placeholder:text-muted/60 focus:border-rose-300 focus:ring-4 focus:ring-rose-100 sm:text-[13px]"
              />
              <button
                type="button"
                onClick={handleSend}
                disabled={sending || !canSend}
                className="flex h-[48px] shrink-0 items-center gap-1.5 rounded-2xl bg-gradient-to-b from-rose-400 to-rose-500 px-4 text-[13px] font-bold text-white shadow-tab transition active:scale-[0.98] disabled:opacity-50"
              >
                <span aria-hidden>➤</span> 보내기
              </button>
            </div>
            <p className="mt-1.5 text-[10px] text-muted/80">
              대표님 이름으로 남습니다 · 입력·첨부한 내용은 이 브라우저와 서버 채팅 DB에 함께 저장됩니다.
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}
