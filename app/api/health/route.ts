import { NextResponse } from "next/server";
import { storageMode, supabaseConfig } from "@/lib/server-store";
import {
  PUSH_TABLE_SQL_TEXT,
  countPushSubscriptions,
  pushConfigured,
  pushPublicKey,
  pushSubject,
  pushTableName,
} from "@/lib/push-server";
import { geminiApiBase, geminiConfigured, geminiModel } from "@/lib/gemini";

export const dynamic = "force-dynamic";

async function probe(url: string, key: string, table: string) {
  try {
    const res = await fetch(`${url}/rest/v1/${table}?select=*&limit=1`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
      cache: "no-store",
    });
    if (res.ok) return { ok: true, status: res.status };
    const body = await res.text();
    return { ok: false, status: res.status, error: body.slice(0, 240) };
  } catch (e) {
    return { ok: false, error: String(e).slice(0, 200) };
  }
}

/**
 * GET /api/health — 저장소·웹 푸시 연결 상태 점검.
 * Supabase·VAPID 환경변수를 넣은 뒤 「실제로 읽히는지」를 이 주소로 확인할 수 있습니다.
 * 키 값·비밀키 자체는 절대 돌려주지 않습니다(공개키만 예/아니오로).
 */
export async function GET() {
  const rawUrl = process.env.SUPABASE_URL ?? "";
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || "";
  const url = rawUrl.replace(/\/$/, "");
  const configured = Boolean(url && key);
  const messagesTable = process.env.SUPABASE_TABLE || "office_messages";
  const tasksTable = process.env.SUPABASE_TASKS_TABLE || "office_tasks";
  const pushTable = pushTableName();

  const tables = configured
    ? {
        [messagesTable]: await probe(url, key, messagesTable),
        [tasksTable]: await probe(url, key, tasksTable),
        [pushTable]: await probe(url, key, pushTable),
      }
    : null;

  let subscriptions: number | null = null;
  try {
    subscriptions = await countPushSubscriptions();
  } catch {
    subscriptions = null;
  }

  const pushOn = pushConfigured();
  const geminiOn = geminiConfigured();

  return NextResponse.json(
    {
      ok: true,
      mode: storageMode(),
      env: {
        SUPABASE_URL: Boolean(rawUrl),
        SUPABASE_KEY: Boolean(key),
        VAPID_PUBLIC_KEY: Boolean(process.env.VAPID_PUBLIC_KEY),
        VAPID_PRIVATE_KEY: Boolean(process.env.VAPID_PRIVATE_KEY),
        VAPID_SUBJECT: Boolean(process.env.VAPID_SUBJECT),
        GEMINI_API_KEY: geminiOn,
      },
      gemini: {
        configured: geminiOn,
        model: geminiModel(),
        customApiBase: geminiApiBase() !== "https://generativelanguage.googleapis.com",
      },
      tables,
      push: {
        configured: pushOn,
        publicKey: pushOn ? pushPublicKey() : null,
        subject: pushSubject(),
        table: pushTable,
        subscriptions,
        tableProbeConfigured: Boolean(supabaseConfig()),
        sql: PUSH_TABLE_SQL_TEXT,
        hint: pushOn
          ? "웹 푸시가 켜졌습니다. 앱에서 '알림 켜기'를 눌러 기기를 등록하세요."
          : "VAPID_PUBLIC_KEY·VAPID_PRIVATE_KEY·VAPID_SUBJECT 를 Vercel 환경변수에 넣으면 웹 푸시가 켜집니다(지금은 안전하게 꺼진 상태).",
      },
      hint: configured
        ? "mode 가 supabase 면 서버 저장이 켜진 상태입니다. memory 라면 아래 tables 의 오류(테이블 없음·권한)를 확인하세요."
        : "SUPABASE_URL·SUPABASE_SERVICE_ROLE_KEY 를 Vercel 환경변수에 넣으면 서버 저장이 켜집니다(지금은 데모 메모리 저장).",
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
