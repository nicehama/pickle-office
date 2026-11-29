"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  BASE_STAFF,
  ChatTask,
  Memo,
  Msg,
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
  system?: boolean;
}

export interface AddStaffInput {
  name: string;
  kind: StaffKind;
  title: string;
  dept: string;
  duty: string;
  emoji: string;
  color: string;
}

interface OfficeState {
  hydrated: boolean;
  staff: Staff[];
  messages: Record<string, Msg[]>;
  tasks: Task[];
  memos: Memo[];
  pings: Record<string, number>;
  lastRoom: string;
  setHydrated: (v: boolean) => void;
  addStaff: (input: AddStaffInput) => string;
  sendMessage: (input: AddMessageInput) => string;
  setServerId: (room: string, id: string, serverId: string) => void;
  mergeServerMessages: (room: string, msgs: Msg[]) => number;
  moveTask: (id: string, status: TaskStatus) => void;
  addTask: (input: {
    title: string;
    dept: string;
    assignee: StaffId;
    due: string;
    priority: Task["priority"];
    brief?: string;
  }) => void;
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

export const useOffice = create<OfficeState>()(
  persist(
    (set, get) => ({
      hydrated: false,
      staff: BASE_STAFF,
      messages: SEED_MESSAGES,
      tasks: SEED_TASKS,
      memos: SEED_MEMOS,
      pings: {},
      lastRoom: "all",
      setHydrated: (v) => set({ hydrated: v }),
      addStaff: (input) => {
        const id = `custom-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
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
          system: input.system,
        };
        set((s) => ({
          messages: { ...s.messages, [input.room]: [...(s.messages[input.room] ?? []), msg] },
          lastRoom: input.room,
        }));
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
      moveTask: (id, status) =>
        set((s) => ({ tasks: s.tasks.map((t) => (t.id === id ? { ...t, status } : t)) })),
      addTask: (input) =>
        set((s) => ({
          tasks: [
            {
              id: `t-new-${Date.now()}`,
              title: input.title,
              dept: input.dept,
              assignee: input.assignee,
              status: "backlog",
              due: input.due || "기한 미정",
              priority: input.priority,
              brief: input.brief?.trim() || undefined,
              updatedAt: new Date().toISOString(),
            },
            ...s.tasks,
          ],
        })),
      updateTask: (id, patch) =>
        set((s) => ({
          tasks: s.tasks.map((t) =>
            t.id === id ? { ...t, ...patch, updatedAt: new Date().toISOString() } : t,
          ),
        })),
      deleteTask: (id) => set((s) => ({ tasks: s.tasks.filter((t) => t.id !== id) })),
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
          system: true,
          mentions: [staffId],
        });
        set((s) => ({ pings: { ...s.pings, [staffId]: (s.pings[staffId] ?? 0) + 1 } }));
        return id;
      },
      resetDemo: () =>
        set({
          staff: BASE_STAFF,
          messages: SEED_MESSAGES,
          tasks: SEED_TASKS,
          memos: SEED_MEMOS,
          pings: {},
          lastRoom: "all",
        }),
    }),
    {
      name: "pickle-office-v1",
      version: 2,
      skipHydration: true,
      migrate: (persisted: any) => {
        // v1(비서 5명) 저장본에는 staff가 없습니다 → 기본 6명으로 채웁니다.
        return { ...persisted, staff: persisted?.staff?.length ? persisted.staff : BASE_STAFF };
      },
      partialize: (s) => ({
        staff: s.staff,
        messages: s.messages,
        tasks: s.tasks,
        memos: s.memos,
        pings: s.pings,
        lastRoom: s.lastRoom,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHydrated(true);
      },
    },
  ),
);

export { nextStep };
