import { Msg, MsgFile, StaffId, Task } from "./data";

/**
 * 봇 연동 API 와 작업실이 쓰는 서버 저장소.
 * - SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY(또는 SUPABASE_ANON_KEY)가 있으면 Supabase REST 사용
 * - 없으면 프로세스 메모리에 저장(데모 모드). 서버 인스턴스가 바뀌면 초기화됩니다.
 *
 * 테이블
 *  - office_messages : 채팅(방별 메시지, 업무 카드, 사진·파일)
 *  - office_tasks    : 작업실 업무 카드(상태·담당·지시사항)
 */

type ServerMsg = {
  id: string;
  room: string;
  sender: string;
  text: string;
  mentions: string[];
  task: Msg["task"] | null;
  files: MsgFile[];
  created_at: string;
};

const globalStore = globalThis as unknown as {
  __pickleOfficeMsgs?: ServerMsg[];
  __pickleOfficeSeq?: number;
  __pickleOfficeTasks?: Map<string, Task>;
};
globalStore.__pickleOfficeMsgs ??= [];
globalStore.__pickleOfficeSeq ??= 0;
globalStore.__pickleOfficeTasks ??= new Map();

export type SupabaseConfig = {
  url: string;
  key: string;
  table: string;
  taskTable: string;
  pushTable: string;
};

/** Supabase 환경변수가 있으면 REST 접속 정보를 돌려줍니다(없으면 null → 메모리 저장). */
export function supabaseConfig(): SupabaseConfig | null {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return {
    url: url.replace(/\/$/, ""),
    key,
    table: process.env.SUPABASE_TABLE || "office_messages",
    taskTable: process.env.SUPABASE_TASKS_TABLE || "office_tasks",
    pushTable: process.env.SUPABASE_PUSH_TABLE || "office_push_subscriptions",
  };
}

function supabase() {
  return supabaseConfig();
}

function headers(sb: { key: string }, extra: Record<string, string> = {}) {
  return { apikey: sb.key, Authorization: `Bearer ${sb.key}`, ...extra };
}

/* ---------------------------------- 메시지 ---------------------------------- */

function rowToMsg(row: any): Msg {
  return {
    id: `srv-${row.id}`,
    serverId: String(row.id),
    room: row.room,
    from: row.sender,
    at: row.created_at,
    text: row.text ?? "",
    mentions: (row.mentions ?? []) as StaffId[],
    task: row.task ?? undefined,
    files: Array.isArray(row.files) && row.files.length ? (row.files as MsgFile[]) : undefined,
    system: false,
  };
}

export async function listMessages(room: string, after?: string): Promise<{ messages: Msg[]; next: string }> {
  const sb = supabase();
  if (sb) {
    const params = new URLSearchParams({ room: `eq.${room}`, select: "*", order: "id.asc", limit: "200" });
    if (after) params.set("id", `gt.${after}`);
    const res = await fetch(`${sb.url}/rest/v1/${sb.table}?${params.toString()}`, {
      headers: headers(sb),
      cache: "no-store",
    });
    if (res.ok) {
      const rows = (await res.json()) as any[];
      const messages = rows.map(rowToMsg);
      const next = messages.length ? messages[messages.length - 1].serverId! : after ?? "0";
      return { messages, next };
    }
    // Supabase 설정이 잘못된 경우에도 데모는 계속 동작하도록 메모리로 폴백
  }

  const all = globalStore.__pickleOfficeMsgs!.filter((m) => m.room === room);
  const since = after ? Number(after) : 0;
  const rows = all.filter((m) => Number(m.id) > since);
  const next = rows.length ? rows[rows.length - 1].id : String(since);
  return { messages: rows.map(rowToMsg), next };
}

/**
 * 방의 가장 최근 메시지 limit 건을 오래된 순으로 돌려줍니다.
 * @제미나이 응답에 앞선 대화 맥락을 붙일 때 씁니다.
 */
export async function listRecentRoomMessages(room: string, limit = 12): Promise<Msg[]> {
  const cap = Math.min(Math.max(limit, 1), 100);
  const sb = supabase();
  if (sb) {
    const params = new URLSearchParams({
      room: `eq.${room}`,
      select: "*",
      order: "id.desc",
      limit: String(cap),
    });
    try {
      const res = await fetch(`${sb.url}/rest/v1/${sb.table}?${params.toString()}`, {
        headers: headers(sb),
        cache: "no-store",
      });
      if (res.ok) {
        const rows = (await res.json()) as any[];
        return rows.map(rowToMsg).reverse();
      }
    } catch {
      /* 아래 메모리 저장으로 폴백 */
    }
  }
  return globalStore.__pickleOfficeMsgs!.filter((m) => m.room === room).slice(-cap).map(rowToMsg);
}

/**
 * 지정 시각 이후의 모든 방 메시지를 오래된 순으로 돌려줍니다.
 * 앱이 열려 있을 때의 실시간 폴링(/api/events)·웹 푸시 판단에 씁니다.
 */
export async function listRecentMessages(sinceIso: string, limit = 60): Promise<Msg[]> {
  const cap = Math.min(Math.max(limit, 1), 200);
  const sb = supabase();
  if (sb) {
    const params = new URLSearchParams({
      select: "*",
      created_at: `gt.${sinceIso}`,
      order: "created_at.asc,id.asc",
      limit: String(cap),
    });
    const res = await fetch(`${sb.url}/rest/v1/${sb.table}?${params.toString()}`, {
      headers: headers(sb),
      cache: "no-store",
    });
    if (res.ok) {
      const rows = (await res.json()) as any[];
      return rows.map(rowToMsg);
    }
  }
  const since = Date.parse(sinceIso);
  return globalStore.__pickleOfficeMsgs!
    .filter((m) => Number.isFinite(since) && Date.parse(m.created_at) > since)
    .sort((a, b) => a.created_at.localeCompare(b.created_at))
    .slice(0, cap)
    .map(rowToMsg);
}

export async function addMessage(input: {
  room: string;
  sender: string;
  text: string;
  mentions?: string[];
  task?: Msg["task"] | null;
  files?: MsgFile[];
}): Promise<Msg> {
  const files = Array.isArray(input.files) ? input.files : [];
  const sb = supabase();
  if (sb) {
    const body = {
      room: input.room,
      sender: input.sender,
      text: input.text,
      mentions: input.mentions ?? [],
      task: input.task ?? null,
      files,
    };
    const res = await fetch(`${sb.url}/rest/v1/${sb.table}`, {
      method: "POST",
      headers: headers(sb, { "Content-Type": "application/json", Prefer: "return=representation" }),
      body: JSON.stringify(body),
      cache: "no-store",
    });
    if (res.ok) {
      const rows = (await res.json()) as any[];
      if (rows[0]) return rowToMsg(rows[0]);
    }
  }

  globalStore.__pickleOfficeSeq! += 1;
  const row: ServerMsg = {
    id: String(globalStore.__pickleOfficeSeq),
    room: input.room,
    sender: input.sender,
    text: input.text,
    mentions: input.mentions ?? [],
    task: input.task ?? null,
    files,
    created_at: new Date().toISOString(),
  };
  globalStore.__pickleOfficeMsgs!.push(row);
  return rowToMsg(row);
}

/** 라이브 점검 뒤 임시 메시지를 지울 때 씁니다. */
export async function deleteMessage(id: string): Promise<boolean> {
  const key = String(id).replace(/^srv-/, "");
  const sb = supabase();
  if (sb) {
    const res = await fetch(`${sb.url}/rest/v1/${sb.table}?id=eq.${encodeURIComponent(key)}`, {
      method: "DELETE",
      headers: headers(sb, { Prefer: "return=minimal" }),
      cache: "no-store",
    });
    if (!res.ok) return false;
  }
  const list = globalStore.__pickleOfficeMsgs!;
  const idx = list.findIndex((m) => m.id === key);
  if (idx >= 0) {
    list.splice(idx, 1);
    return true;
  }
  return Boolean(sb);
}

/* ----------------------------------- 업무 ----------------------------------- */

function rowToTask(row: any): Task | null {
  const data = row?.data;
  if (!data || typeof data !== "object" || !data.id) return null;
  return {
    ...(data as Task),
    updatedAt: data.updatedAt ?? row.updated_at ?? undefined,
  };
}

export async function listTasks(): Promise<Task[]> {
  const sb = supabase();
  if (sb) {
    const params = new URLSearchParams({ select: "*", order: "updated_at.desc", limit: "500" });
    const res = await fetch(`${sb.url}/rest/v1/${sb.taskTable}?${params.toString()}`, {
      headers: headers(sb),
      cache: "no-store",
    });
    if (res.ok) {
      const rows = (await res.json()) as any[];
      return rows.map(rowToTask).filter(Boolean) as Task[];
    }
  }
  return Array.from(globalStore.__pickleOfficeTasks!.values()).sort((a, b) =>
    String(b.updatedAt ?? "").localeCompare(String(a.updatedAt ?? "")),
  );
}

export async function saveTask(task: Task): Promise<Task> {
  const clean: Task = { ...task, updatedAt: task.updatedAt ?? new Date().toISOString() };
  const sb = supabase();
  if (sb) {
    const body = [{ task_key: clean.id, data: clean, updated_at: new Date().toISOString() }];
    const res = await fetch(
      `${sb.url}/rest/v1/${sb.taskTable}?on_conflict=task_key`,
      {
        method: "POST",
        headers: headers(sb, {
          "Content-Type": "application/json",
          Prefer: "resolution=merge-duplicates,return=representation",
        }),
        body: JSON.stringify(body),
        cache: "no-store",
      },
    );
    if (res.ok) return clean;
  }
  globalStore.__pickleOfficeTasks!.set(clean.id, clean);
  return clean;
}

export async function deleteTask(id: string): Promise<boolean> {
  const sb = supabase();
  if (sb) {
    const res = await fetch(`${sb.url}/rest/v1/${sb.taskTable}?task_key=eq.${encodeURIComponent(id)}`, {
      method: "DELETE",
      headers: headers(sb, { Prefer: "return=minimal" }),
      cache: "no-store",
    });
    if (!res.ok) return false;
  }
  return globalStore.__pickleOfficeTasks!.delete(id) || Boolean(sb);
}

export function storageMode(): "supabase" | "memory" {
  return supabase() ? "supabase" : "memory";
}

export const API_ROOMS = [
  "all",
  "ceo",
  "lounge",
  "studio",
  "aircode",
  "dev",
  "nicehama",
  "field",
  "cjy",
  "class",
  "creative",
  "brand",
];

/** 담당 비서가 있는 방 id (없으면 all). */
export function roomForAssignee(staffId: string, fallback = "all"): string {
  const map: Record<string, string> = {
    jay: "all",
    nicehama: "nicehama",
    cjy: "cjy",
    bui: "dev",
    keyring: "dev",
    muse: "creative",
    gemini: "creative",
  };
  return map[staffId] ?? fallback;
}
