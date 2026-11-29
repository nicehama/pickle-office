import { Msg, StaffId } from "./data";

/**
 * 봇 연동 API가 쓰는 메시지 저장소.
 * - SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY(또는 SUPABASE_ANON_KEY)가 있으면 Supabase REST 사용
 * - 없으면 프로세스 메모리에 저장(데모 모드). 서버 인스턴스가 바뀌면 초기화됩니다.
 */

type ServerMsg = {
  id: string;
  room: string;
  sender: string;
  text: string;
  mentions: string[];
  task: Msg["task"] | null;
  created_at: string;
};

const globalStore = globalThis as unknown as { __pickleOfficeMsgs?: ServerMsg[]; __pickleOfficeSeq?: number };
globalStore.__pickleOfficeMsgs ??= [];
globalStore.__pickleOfficeSeq ??= 0;

function supabase() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return { url: url.replace(/\/$/, ""), key, table: process.env.SUPABASE_TABLE || "office_messages" };
}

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
    system: false,
  };
}

export async function listMessages(room: string, after?: string): Promise<{ messages: Msg[]; next: string }> {
  const sb = supabase();
  if (sb) {
    const params = new URLSearchParams({ room: `eq.${room}`, select: "*", order: "id.asc", limit: "200" });
    if (after) params.set("id", `gt.${after}`);
    const res = await fetch(`${sb.url}/rest/v1/${sb.table}?${params.toString()}`, {
      headers: { apikey: sb.key, Authorization: `Bearer ${sb.key}` },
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

export async function addMessage(input: {
  room: string;
  sender: string;
  text: string;
  mentions?: string[];
  task?: Msg["task"] | null;
}): Promise<Msg> {
  const sb = supabase();
  if (sb) {
    const body = {
      room: input.room,
      sender: input.sender,
      text: input.text,
      mentions: input.mentions ?? [],
      task: input.task ?? null,
    };
    const res = await fetch(`${sb.url}/rest/v1/${sb.table}`, {
      method: "POST",
      headers: {
        apikey: sb.key,
        Authorization: `Bearer ${sb.key}`,
        "Content-Type": "application/json",
        Prefer: "return=representation",
      },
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
    created_at: new Date().toISOString(),
  };
  globalStore.__pickleOfficeMsgs!.push(row);
  return rowToMsg(row);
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
