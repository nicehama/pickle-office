import { NextResponse } from "next/server";
import { storageMode } from "@/lib/server-store";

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
 * GET /api/health — 저장소 연결 상태 점검.
 * Supabase 환경변수를 넣은 뒤 「테이블까지 실제로 읽히는지」를 이 주소로 확인할 수 있습니다.
 * 키 값 자체는 절대 돌려주지 않습니다.
 */
export async function GET() {
  const rawUrl = process.env.SUPABASE_URL ?? "";
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || "";
  const url = rawUrl.replace(/\/$/, "");
  const configured = Boolean(url && key);
  const messagesTable = process.env.SUPABASE_TABLE || "office_messages";
  const tasksTable = process.env.SUPABASE_TASKS_TABLE || "office_tasks";

  const tables = configured
    ? { [messagesTable]: await probe(url, key, messagesTable), [tasksTable]: await probe(url, key, tasksTable) }
    : null;

  return NextResponse.json(
    {
      ok: true,
      mode: storageMode(),
      env: { SUPABASE_URL: Boolean(rawUrl), SUPABASE_KEY: Boolean(key) },
      tables,
      hint: configured
        ? "mode 가 supabase 면 서버 저장이 켜진 상태입니다. memory 라면 아래 tables 의 오류(테이블 없음·권한)를 확인하세요."
        : "SUPABASE_URL·SUPABASE_SERVICE_ROLE_KEY 를 Vercel 환경변수에 넣으면 서버 저장이 켜집니다(지금은 데모 메모리 저장).",
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
