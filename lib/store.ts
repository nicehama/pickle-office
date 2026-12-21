"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { clientId } from "./client-id";
import {
  BASE_STAFF,
  ChatTask,
  Memo,
  Msg,
  MsgFile,
  SEED_MEMOS,
  SEED_MESSAGES,
  SEED_TASKS,
  Staff,
  StaffId,
  StaffKind,
  Task,
  TaskStatus,
} from "./data";

export interface AddMessageInput {
  room: string;
  from: string;
  text: string;
  mentions?: StaffId[];
  task?: ChatTask;
  files?: MsgFile[];
  system?: boolean;
  /** false 면 서버로 보내지 않고 브라우저에만 남깁니다(시스템 알림 등). */
  persist?: boolean;
}

export interface AddStaffInput {
  name: string;
  kind: StaffKind;
  title: string;
  dept: string;
  duty: string;
  emoji: string;
  color: string;
  /** 추가 전에 미리 만들어 둔 식별자(초대 지시문의 from). 비어 있으면 자동 생성합니다. */
  id?: string;
}

type SyncMode = "unknown" | "supabase" | "memory" | "offline";

interface OfficeState {
  hydrated: boolean;
  staff: Staff[];
  messages: Record<string, Msg[]>;
  tasks: Task[];
  memos: Memo[];
  pings: Record<string, number>;
  lastRoom: string;
  taskSyncMode: SyncMode;
  pendingTaskDeletes: string[];
  setHydrated: (v: boolean) => void;
  /** 저장본에 없는 기본 멤버를 코드 정의 순서로 합칩니다(부팀장 추가 등). */
  reconcileBaseStaff: () => void;
  addStaff: (input: AddStaffInput) => string;
  sendMessage: (input: AddMessageInput) => string;
  setServerId: (room: string, id: string, serverId: string) => void;
  mergeServerMessages: (room: string, msgs: Msg[]) => number;
  syncTasks: () => Promise<{ mode: SyncMode; fromServer: number; pushed: number }>;
  moveTask: (id: string, status: TaskStatus) => void;
  addTask: (input: {
    title: string;
    dept: string;
    assignee: StaffId;
    due: string;
    priority: Task["priority"];
    brief?: string;
  }) => Task;
  updateTask: (id: string, patch: Partial<Omit<Task, "id">>) => void;
  deleteTask: (id: string) => void;
  addMemo: (input: { title: string; body: string; tag: string }) => void;
  togglePin: (id: string) => void;
  deleteMemo: (id: string) => void;
  ping: (staffId: StaffId, name: string) => void;
  resetDemo: () => void;
}

const nextStep: Record<TaskStatus, TaskStatus> = {
  backlog: "doing",
  doing: "review",
  review: "done",
  done: "backlog",
};

/**
 * 저장본(localStorage) 비서 목록을 새 기본 정의와 맞춥니다.
 * · 기본 멤버의 직책·부서·담당·안내 문구·세무 전담·부팀장 표시는 코드 정의를 따르고,
 *   사용량·상태처럼 브라우저에만 있는 값은 그대로 남깁니다.
 * · 기본 멤버가 늘어나도(예: 부팀장 서제이, 쾌적뮤즈·최정예뮤즈, 제미나이) 저장본에 없으면 정의 순서(팀장 → 부팀장 → 부서) 자리에 끼워 넣습니다.
 * · 대표님이 직접 추가한 멤버(custom)는 뒤에 그대로 둡니다.
 */
export function reconcileStaff(saved: any[] | undefined): Staff[] {
  const baseById = new Map(BASE_STAFF.map((s) => [s.id, s]));
  const list: Staff[] = (saved?.length ? saved : BASE_STAFF).map((s: any) => {
    const base = baseById.get(s.id);
    if (!base) return s as Staff;
    return {
      ...s,
      logo: base.logo ?? s.logo,
      emoji: base.emoji ?? s.emoji,
      title: base.title,
      dept: base.dept,
      duty: base.duty,
      room: base.room,
      note: base.note,
      taxLead: base.taxLead,
      deputy: base.deputy,
      autoReply: base.autoReply,
    };
  });
  const byId = new Map(list.map((s) => [s.id, s]));
  // 저장본에 없는 기본 멤버는 코드 정의를 그대로 씁니다.
  const ordered = BASE_STAFF.map((b) => byId.get(b.id) ?? b);
  const extras = list.filter((s) => !baseById.has(s.id));
  return [...ordered, ...extras];
}

/** 업무 카드를 서버(작업실 DB)에 저장합니다. 실패해도 브라우저 저장은 그대로 유지됩니다. */
async function pushTask(task: Task, notify: boolean): Promise<boolean> {
  if (typeof window === "undefined") return false;
  try {
    const res = await fetch("/api/tasks", {
      method: notify ? "POST" : "PATCH",
      headers: { "Content-Type": "application/json", "x-office-client": clientId() },
      body: JSON.stringify({ task: { ...task, updatedBy: clientId() }, notify }),
      cache: "no-store",
    });
    const data = await res.json().catch(() => null);
    return Boolean(data?.ok);
  } catch {
    return false;
  }
}

async function removeTaskRemote(id: string): Promise<void> {
  if (typeof window === "undefined") return;
  try {
    await fetch(`/api/tasks?id=${encodeURIComponent(id)}`, { method: "DELETE", cache: "no-store" });
  } catch {
    /* 다음 동기화 때 다시 시도합니다 */
  }
}

export const useOffice = create<OfficeState>()(
  persist(
    (set, get) => ({
      hydrated: false,
      staff: BASE_STAFF,
      messages: SEED_MESSAGES,
      tasks: SEED_TASKS.map((t) => ({ ...t, pendingSync: true })),
      memos: SEED_MEMOS,
      pings: {},
      lastRoom: "all",
      taskSyncMode: "unknown",
      pendingTaskDeletes: [],
      setHydrated: (v) => set({ hydrated: v }),
      reconcileBaseStaff: () => {
        const current = get().staff;
        const next = reconcileStaff(current);
        // 멤버 구성뿐 아니라 직책·부서·담당(전문 분야)·안내 문구가 바뀌어도 저장본을 새 정의로 맞춥니다.
        const signature = (list: Staff[]) =>
          list
            .map(
              (s) =>
                `${s.id}|${s.title}|${s.dept}|${s.duty}|${s.note}|${s.emoji}|${s.logo ?? ""}|${
                  s.taxLead ? 1 : 0
                }|${s.deputy ? 1 : 0}|${s.autoReply ? 1 : 0}`,
            )
            .join("~");
        if (signature(current) !== signature(next)) set({ staff: next });
      },
      addStaff: (input) => {
        const proposed = (input.id ?? "").trim();
        const usable =
          /^custom-[a-z0-9-]{4,40}$/.test(proposed) && !get().staff.some((s) => s.id === proposed);
        const id = usable
          ? proposed
          : `custom-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
        const name = input.name.trim().slice(0, 20);
        const kind: StaffKind = input.kind === "human" ? "human" : "ai";
        const dept = input.dept.trim().slice(0, 30) || "지휘실";
        const title = input.title.trim().slice(0, 30) || (kind === "ai" ? "AI 비서" : "직원");
        const person: Staff = {
          id,
          name: name || "새 멤버",
          emoji: input.emoji || "🧩",
          color: input.color || "#C9A97C",
          title,
          dept,
          duty: input.duty.trim().slice(0, 60) || "담당 업무 미정",
          room: dept,
          presence: "online",
          lastSeen: "방금 전",
          todayDone: 0,
          quotaUsed: 0,
          quotaTotal: kind === "ai" ? 120 : 0,
          avgResp: "—",
          note:
            kind === "ai"
              ? `${dept}의 AI 비서로 새로 합류했습니다. 멘션으로 부르면 바로 확인합니다.`
              : `${dept} 직원으로 새로 합류했습니다. 멘션과 업무 카드로 일을 나눕니다.`,
          kind,
          custom: true,
        };
        set((s) => ({ staff: [...s.staff, person] }));
        get().sendMessage({
          room: "all",
          from: "jay",
          system: true,
          persist: false,
          text: `✨ ${person.name} 님이 ${person.dept} · ${person.title}(으)로 합류했습니다.`,
          mentions: [person.id],
        });
        return id;
      },
      sendMessage: (input) => {
        const id = `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        const msg: Msg = {
          id,
          room: input.room,
          from: input.from,
          at: new Date().toISOString(),
          text: input.text,
          mentions: input.mentions,
          task: input.task,
          files: input.files,
          system: input.system,
        };
        set((s) => ({
          messages: { ...s.messages, [input.room]: [...(s.messages[input.room] ?? []), msg] },
          lastRoom: input.room,
        }));

        // 시스템 알림이 아니면 서버(채팅 DB)에도 같은 글이 남습니다.
        // 서버 id를 받아 붙여 두므로 다른 기기에서 받아온 사본과 겹쳐 보이지 않습니다.
        const shouldPersist = input.persist !== false && !input.system;
        if (shouldPersist && typeof window !== "undefined") {
          void fetch("/api/send", {
            method: "POST",
            headers: { "Content-Type": "application/json", "x-office-client": clientId() },
            cache: "no-store",
            body: JSON.stringify({
              room: input.room,
              from: input.from,
              text: input.text,
              mentions: input.mentions ?? [],
              task: input.task,
              files: input.files ?? [],
            }),
          })
            .then((r) => r.json())
            .then((d) => {
              if (d?.ok && d.id) get().setServerId(input.room, id, String(d.id));
              // @제미나이처럼 서버가 바로 답한 글이 응답에 함께 오면 지연 없이 채팅에 붙입니다.
              if (d?.reply?.serverId) get().mergeServerMessages(input.room, [d.reply]);
            })
            .catch(() => {
              /* 오프라인이어도 브라우저 저장은 유지됩니다 */
            });
        }
        return id;
      },
      setServerId: (room, id, serverId) =>
        set((s) => ({
          messages: {
            ...s.messages,
            [room]: (s.messages[room] ?? []).map((m) => (m.id === id ? { ...m, serverId } : m)),
          },
        })),
      mergeServerMessages: (room, incoming) => {
        const existing = get().messages[room] ?? [];
        const known = new Set(existing.map((m) => m.serverId).filter(Boolean));
        const fresh = incoming.filter((m) => m.serverId && !known.has(m.serverId));
        if (fresh.length) {
          set((s) => ({ messages: { ...s.messages, [room]: [...(s.messages[room] ?? []), ...fresh] } }));
        }
        return fresh.length;
      },
      syncTasks: async () => {
        if (typeof window === "undefined") return { mode: "offline" as SyncMode, fromServer: 0, pushed: 0 };
        // 브라우저 저장(localStorage)을 먼저 읽은 뒤에 서버와 맞춥니다.
        if (!get().hydrated) return { mode: "unknown" as SyncMode, fromServer: 0, pushed: 0 };
        try {
          const res = await fetch("/api/tasks", { cache: "no-store" });
          const data = await res.json();
          if (!data?.ok) throw new Error("bad_response");
          const mode: SyncMode = data.mode === "supabase" ? "supabase" : "memory";
          const server: Task[] = Array.isArray(data.tasks) ? data.tasks : [];
          const local = get().tasks;
          const deleted = new Set(get().pendingTaskDeletes);
          const serverList = server.filter((t) => !deleted.has(t.id));
          const serverIds = new Set(serverList.map((t) => t.id));
          const pending = local.filter((t) => t.pendingSync && !serverIds.has(t.id));

          // 서버 카드가 기준이고, 아직 못 올린 로컬 카드는 위에 남겨 이어서 올립니다.
          set({ tasks: [...pending, ...serverList], taskSyncMode: mode });

          let pushed = 0;
          for (const task of pending) {
            const ok = await pushTask(task, false);
            if (ok) {
              pushed += 1;
              set((s) => ({
                tasks: s.tasks.map((t) => (t.id === task.id ? { ...t, pendingSync: false } : t)),
              }));
            }
          }
          return { mode, fromServer: serverList.length, pushed };
        } catch {
          set({ taskSyncMode: "offline" });
          return { mode: "offline" as SyncMode, fromServer: 0, pushed: 0 };
        }
      },
      moveTask: (id, status) => {
        set((s) => ({
          tasks: s.tasks.map((t) => (t.id === id ? { ...t, status, updatedAt: new Date().toISOString() } : t)),
        }));
        const task = get().tasks.find((t) => t.id === id);
        if (task) void pushTask(task, false);
      },
      addTask: (input) => {
        const task: Task = {
          id: `t-new-${Date.now()}`,
          title: input.title,
          dept: input.dept,
          assignee: input.assignee,
          status: "backlog",
          due: input.due || "기한 미정",
          priority: input.priority,
          brief: input.brief?.trim() || undefined,
          updatedAt: new Date().toISOString(),
          pendingSync: true,
        };
        set((s) => ({ tasks: [task, ...s.tasks] }));
        // 서버 저장 + 담당 비서 방에 업무 알림·멘션을 바로 남깁니다(notify).
        void pushTask(task, true).then((ok) => {
          if (ok) set((s) => ({ tasks: s.tasks.map((t) => (t.id === task.id ? { ...t, pendingSync: false } : t)) }));
        });
        return task;
      },
      updateTask: (id, patch) => {
        set((s) => ({
          tasks: s.tasks.map((t) =>
            t.id === id ? { ...t, ...patch, updatedAt: new Date().toISOString() } : t,
          ),
        }));
        const task = get().tasks.find((t) => t.id === id);
        if (task) void pushTask(task, false);
      },
      deleteTask: (id) => {
        set((s) => ({
          tasks: s.tasks.filter((t) => t.id !== id),
          pendingTaskDeletes: [...s.pendingTaskDeletes.slice(-199), id],
        }));
        void removeTaskRemote(id);
      },
      addMemo: (input) =>
        set((s) => ({
          memos: [
            {
              id: `memo-${Date.now()}`,
              title: input.title,
              body: input.body,
              tag: input.tag || "메모",
              author: "수호",
              at: new Date().toISOString(),
              pinned: false,
            },
            ...s.memos,
          ],
        })),
      togglePin: (id) =>
        set((s) => ({ memos: s.memos.map((m) => (m.id === id ? { ...m, pinned: !m.pinned } : m)) })),
      deleteMemo: (id) => set((s) => ({ memos: s.memos.filter((m) => m.id !== id) })),
      ping: (staffId, name) => {
        const id = get().sendMessage({
          room: "all",
          from: "jay",
          text: `📣 ${name} 님 호출 — 지휘실에서 확인 부탁합니다. (원클릭 핑)`,
          mentions: [staffId],
        });
        set((s) => ({ pings: { ...s.pings, [staffId]: (s.pings[staffId] ?? 0) + 1 } }));
        return id;
      },
      resetDemo: () =>
        set({
          staff: BASE_STAFF,
          messages: SEED_MESSAGES,
          tasks: SEED_TASKS.map((t) => ({ ...t, pendingSync: true })),
          memos: SEED_MEMOS,
          pings: {},
          lastRoom: "all",
        }),
    }),
    {
      name: "pickle-office-v1",
      version: 9,
      skipHydration: true,
      migrate: (persisted: any) => {
        // v1(비서 5명)에는 staff가 없고, v2 이전 저장본에는 공식 로고·서버 동기화 표시가 없습니다.
        // v4: 기본 비서의 직책·담당·안내 문구·세무 전담 표시는 새 정의를 따르고,
        //     사용량·상태 같은 저장값만 남깁니다.
        // v5: 세무 전담 AI 지정을 부이 → 제이(팀장)로 이동(부이 배지 해제).
        // v6: 부팀장 서제이를 기본 멤버로 추가 — 저장본에 없는 기본 멤버는
        //     팀장 바로 아래 자리로 합칩니다(reconcileStaff).
        // v7: 쾌적뮤즈·최정예뮤즈를 기본 멤버로 추가하고, 부이·키링·뮤즈의
        //     전문 분야(담당) 문구를 새 정의로 바꿉니다.
        // v8: 키링의 직책을 디자인·UX → 리서치·자동화로 바꿉니다(부서·방·전문 분야는 유지).
        //     기본 멤버의 직책은 코드 정의를 따르므로 저장본도 새 직책으로 갱신됩니다.
        // v9: Gemini API 기반 AI 직원 제미나이(콘텐츠·기획실 · 자료분석·기획 · 24시간 서버 자동 응답)를
        //     기본 멤버로 추가합니다. 저장본에 없으면 콘텐츠·기획실 자리(맨 끝)에 합쳐집니다.
        const staff = reconcileStaff(persisted?.staff);
        const tasks = (persisted?.tasks?.length ? persisted.tasks : SEED_TASKS).map((t: any) => ({
          ...t,
          pendingSync: true,
        }));
        return { ...persisted, staff, tasks };
      },
      partialize: (s) => ({
        staff: s.staff,
        messages: s.messages,
        tasks: s.tasks,
        memos: s.memos,
        pings: s.pings,
        lastRoom: s.lastRoom,
        pendingTaskDeletes: s.pendingTaskDeletes,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHydrated(true);
        // 저장 버전이 이미 최신이어도 새 기본 멤버가 빠져 있으면 한 번 더 합칩니다.
        state?.reconcileBaseStaff();
      },
    },
  ),
);

export { nextStep };
