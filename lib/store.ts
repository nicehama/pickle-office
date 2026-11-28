"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  ChatTask,
  Memo,
  Msg,
  SEED_MEMOS,
  SEED_MESSAGES,
  SEED_TASKS,
  StaffId,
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

interface OfficeState {
  hydrated: boolean;
  messages: Record<string, Msg[]>;
  tasks: Task[];
  memos: Memo[];
  pings: Record<string, number>;
  lastRoom: string;
  setHydrated: (v: boolean) => void;
  sendMessage: (input: AddMessageInput) => string;
  setServerId: (room: string, id: string, serverId: string) => void;
  mergeServerMessages: (room: string, msgs: Msg[]) => number;
  moveTask: (id: string, status: TaskStatus) => void;
  addTask: (input: { title: string; dept: string; assignee: StaffId; due: string; priority: Task["priority"] }) => void;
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
      messages: SEED_MESSAGES,
      tasks: SEED_TASKS,
      memos: SEED_MEMOS,
      pings: {},
      lastRoom: "all",
      setHydrated: (v) => set({ hydrated: v }),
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
            },
            ...s.tasks,
          ],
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
          messages: SEED_MESSAGES,
          tasks: SEED_TASKS,
          memos: SEED_MEMOS,
          pings: {},
          lastRoom: "all",
        }),
    }),
    {
      name: "pickle-office-v1",
      skipHydration: true,
      partialize: (s) => ({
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
