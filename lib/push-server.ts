import webpush from "web-push";
import { ROOM_BY_ID, STAFF_BY_ID } from "./data";
import { supabaseConfig } from "./server-store";

/**
 * iOS PWA·안드로이드·데스크톱 웹 푸시(Web Push) 서버 모듈.
 *
 * - VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY / VAPID_SUBJECT 환경변수가 모두 있어야 동작합니다.
 *   (비밀키는 코드·깃에 넣지 말고 Vercel 환경변수로만 넣습니다)
 * - 구독은 Supabase `office_push_subscriptions`(없으면 프로세스 메모리)에 저장합니다.
 * - 만료된 구독(410/404)은 발송할 때 자동으로 지웁니다.
 */

export type StoredSubscription = {
  endpoint: string;
  keys: { p256dh: string; auth: string };
  expirationTime?: number | null;
};

export type PushSubscriptionRecord = {
  endpoint: string;
  subscription: StoredSubscription;
  /** 구독을 만든 브라우저(자기 자신에게 보낸 알림을 거르는 데 씁니다) */
  clientId?: string;
  /** 구독 주인(기본 suho) */
  owner?: string;
  userAgent?: string;
  createdAt?: string;
  updatedAt?: string;
};

export type PushPayload = {
  title: string;
  body: string;
  url?: string;
  tag?: string;
  icon?: string;
  badge?: string;
};

export const DEFAULT_VAPID_SUBJECT = "https://pickle-office-khaki.vercel.app";
export const MAX_SUBSCRIPTIONS = 200;

const PUSH_TABLE_SQL = `create table if not exists office_push_subscriptions (
  endpoint text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
create index if not exists office_push_subscriptions_updated_idx
  on office_push_subscriptions (updated_at desc);`;

const globalPush = globalThis as unknown as {
  __picklePushSubs?: Map<string, PushSubscriptionRecord>;
  __pickleVapidReady?: string;
};
globalPush.__picklePushSubs ??= new Map();

/** VAPID 키가 모두 있으면 발송 준비를 마치고 설정을 돌려줍니다. 없거나 잘못되면 null. */
export function vapidConfig(): { publicKey: string; privateKey: string; subject: string } | null {
  const publicKey = (process.env.VAPID_PUBLIC_KEY ?? "").trim();
  const privateKey = (process.env.VAPID_PRIVATE_KEY ?? "").trim();
  if (!publicKey || !privateKey) return null;
  const subject = (process.env.VAPID_SUBJECT ?? "").trim() || DEFAULT_VAPID_SUBJECT;
  const stamp = `${publicKey}:${subject}`;
  if (globalPush.__pickleVapidReady !== stamp) {
    try {
      webpush.setVapidDetails(subject, publicKey, privateKey);
      globalPush.__pickleVapidReady = stamp;
    } catch {
      // 키 형식이 잘못된 경우 → 비활성으로 처리(앱은 그대로 동작)
      return null;
    }
  }
  return { publicKey, privateKey, subject };
}

export function pushConfigured(): boolean {
  return vapidConfig() !== null;
}

export function pushPublicKey(): string | null {
  return vapidConfig()?.publicKey ?? null;
}

export function pushSubject(): string {
  return (process.env.VAPID_SUBJECT ?? "").trim() || DEFAULT_VAPID_SUBJECT;
}

export function pushTableName(): string {
  return process.env.SUPABASE_PUSH_TABLE || "office_push_subscriptions";
}

export const PUSH_TABLE_SQL_TEXT = PUSH_TABLE_SQL;

type SbLike = NonNullable<ReturnType<typeof supabaseConfig>>;

function sbHeaders(sb: SbLike, extra: Record<string, string> = {}) {
  return { apikey: sb.key, Authorization: `Bearer ${sb.key}`, ...extra };
}

function rowToRecord(row: any): PushSubscriptionRecord | null {
  const data = row?.data;
  if (!data || typeof data !== "object") return null;
  const endpoint = String(row.endpoint ?? data.endpoint ?? "");
  const keys = data.keys ?? data.subscription?.keys;
  if (!endpoint || !keys?.p256dh || !keys?.auth) return null;
  return {
    endpoint,
    subscription: { endpoint, keys: { p256dh: String(keys.p256dh), auth: String(keys.auth) }, expirationTime: data.expirationTime ?? null },
    clientId: data.clientId,
    owner: data.owner,
    userAgent: data.userAgent,
    createdAt: data.createdAt ?? row.updated_at,
    updatedAt: row.updated_at ?? data.updatedAt,
  };
}

export async function listPushSubscriptions(): Promise<PushSubscriptionRecord[]> {
  const sb = supabaseConfig();
  if (sb) {
    try {
      const params = new URLSearchParams({ select: "*", order: "updated_at.desc", limit: String(MAX_SUBSCRIPTIONS) });
      const res = await fetch(`${sb.url}/rest/v1/${sb.pushTable}?${params.toString()}`, {
        headers: sbHeaders(sb),
        cache: "no-store",
      });
      if (res.ok) {
        const rows = (await res.json()) as any[];
        return rows.map(rowToRecord).filter(Boolean) as PushSubscriptionRecord[];
      }
    } catch {
      /* Supabase 오류 시 메모리 구독으로 폴백 */
    }
  }
  return Array.from(globalPush.__picklePushSubs!.values());
}

export async function countPushSubscriptions(): Promise<number> {
  return (await listPushSubscriptions()).length;
}

export async function savePushSubscription(rec: PushSubscriptionRecord): Promise<boolean> {
  const now = new Date().toISOString();
  const clean: PushSubscriptionRecord = {
    ...rec,
    owner: rec.owner || "suho",
    createdAt: rec.createdAt || now,
    updatedAt: now,
  };
  const sb = supabaseConfig();
  if (sb) {
    try {
      const res = await fetch(`${sb.url}/rest/v1/${sb.pushTable}?on_conflict=endpoint`, {
        method: "POST",
        headers: sbHeaders(sb, {
          "Content-Type": "application/json",
          Prefer: "resolution=merge-duplicates,return=minimal",
        }),
        body: JSON.stringify([{ endpoint: clean.endpoint, data: clean, updated_at: now }]),
        cache: "no-store",
      });
      if (res.ok) {
        globalPush.__picklePushSubs!.set(clean.endpoint, clean);
        return true;
      }
    } catch {
      /* 폴백 */
    }
  }
  globalPush.__picklePushSubs!.set(clean.endpoint, clean);
  return true;
}

export async function deletePushSubscription(endpoint: string): Promise<boolean> {
  globalPush.__picklePushSubs!.delete(endpoint);
  const sb = supabaseConfig();
  if (sb) {
    try {
      const res = await fetch(
        `${sb.url}/rest/v1/${sb.pushTable}?endpoint=eq.${encodeURIComponent(endpoint)}`,
        { method: "DELETE", headers: sbHeaders(sb, { Prefer: "return=minimal" }), cache: "no-store" },
      );
      return res.ok;
    } catch {
      return false;
    }
  }
  return true;
}

/** 푸시 서비스로 실제 요청을 보낼 수 있는 주소만 받습니다(임의 주소 대입 방지). */
const ALLOWED_PUSH_HOSTS = [
  "fcm.googleapis.com",
  "updates.push.services.mozilla.com",
  "push.services.mozilla.com",
  "notify.windows.com",
  "push.apple.com",
  "web.push.apple.com",
];

export function pushEndpointAllowed(endpoint: string): boolean {
  try {
    const u = new URL(endpoint);
    if (u.protocol !== "https:") return false;
    return ALLOWED_PUSH_HOSTS.some((h) => u.hostname === h || u.hostname.endsWith(`.${h}`));
  } catch {
    return false;
  }
}

export type PushResult = {
  configured: boolean;
  total: number;
  sent: number;
  removed: number;
  failed: number;
  error?: string;
};

/** 푸시 서비스가 늦게 응답해도 채팅 저장 응답이 묶이지 않도록 시간을 제한합니다. */
function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("push_timeout")), ms);
    p.then(
      (v) => {
        clearTimeout(timer);
        resolve(v);
      },
      (e) => {
        clearTimeout(timer);
        reject(e);
      },
    );
  });
}

/**
 * 등록된 구독자에게 웹 푸시를 보냅니다.
 * - excludeClientIds: 지금 알림을 만들게 한 브라우저(자기 자신)에게는 보내지 않습니다.
 * - excludeOwners: 예: 대표님이 직접 쓴 글은 대표님 기기(owner: suho)로 보내지 않습니다.
 * - onlyClientId: 특정 브라우저 하나에만(설정의 '테스트 알림').
 */
export async function sendWebPush(
  payload: PushPayload,
  opts: { excludeClientIds?: string[]; excludeOwners?: string[]; onlyClientId?: string } = {},
): Promise<PushResult> {
  const cfg = vapidConfig();
  if (!cfg) {
    return { configured: false, total: 0, sent: 0, removed: 0, failed: 0, error: "vapid_not_configured" };
  }

  const subs = await listPushSubscriptions();
  const excludes = new Set((opts.excludeClientIds ?? []).filter(Boolean));
  const owners = new Set((opts.excludeOwners ?? []).filter(Boolean));
  let sent = 0;
  let removed = 0;
  let failed = 0;

  for (const rec of subs) {
    if (excludes.size && rec.clientId && excludes.has(rec.clientId)) continue;
    if (owners.size && rec.owner && owners.has(rec.owner)) continue;
    if (opts.onlyClientId && rec.clientId !== opts.onlyClientId) continue;
    try {
      await withTimeout(
        webpush.sendNotification(rec.subscription as webpush.PushSubscription, JSON.stringify(payload), {
          TTL: 60 * 60,
          urgency: "high",
        }),
        6000,
      );
      sent += 1;
    } catch (err: any) {
      const code = Number(err?.statusCode ?? 0);
      if (code === 404 || code === 410) {
        await deletePushSubscription(rec.endpoint);
        removed += 1;
      } else {
        failed += 1;
      }
    }
  }

  return { configured: true, total: subs.length, sent, removed, failed };
}

/** 채팅 메시지 → 푸시 제목·본문 */
export function messagePushPayload(input: {
  room: string;
  sender: string;
  text: string;
  mentions?: string[];
  hasTask?: boolean;
}): PushPayload {
  const person = STAFF_BY_ID[input.sender];
  const senderName = input.sender === "suho" ? "대표님" : person?.name ?? input.sender;
  const roomName = ROOM_BY_ID[input.room]?.name ?? input.room;
  const allCalled = /@전체|전체 호출/.test(input.text);
  const title = allCalled
    ? `📣 전체 호출 · ${roomName}`
    : input.hasTask
      ? `🗂 새 업무 카드 · ${roomName}`
      : `💬 ${roomName}`;
  const body = `${senderName}: ${input.text.replace(/\s+/g, " ").trim().slice(0, 140) || "(사진·파일)"}`;
  return {
    title,
    body,
    url: `/?room=${encodeURIComponent(input.room)}`,
    tag: `room-${input.room}`,
    icon: "/icons/icon-192.png",
    badge: "/icons/icon-192.png",
  };
}

/** 작업실 업무 → 푸시 제목·본문 */
export function taskPushPayload(task: {
  title: string;
  status: string;
  assignee: string;
  due?: string;
}): PushPayload {
  const person = STAFF_BY_ID[task.assignee];
  const name = person?.name ?? task.assignee;
  const statusLabel: Record<string, string> = {
    backlog: "대기",
    doing: "진행 중",
    review: "검수 요청",
    done: "완료",
  };
  return {
    title: `🗂 ${statusLabel[task.status] ?? "업무"} · ${task.title}`.slice(0, 90),
    body: `담당 ${name}${task.due ? ` · ${task.due}` : ""}`,
    url: "/?tab=work",
    tag: `task-${task.status}`,
    icon: "/icons/icon-192.png",
    badge: "/icons/icon-192.png",
  };
}
