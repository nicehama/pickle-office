import { NextResponse } from "next/server";
import { API_ROOMS, addMessage, storageMode } from "@/lib/server-store";

export const dynamic = "force-dynamic";

/**
 * POST /api/send
 * body: { room, from, text, mentions?: string[], task?: {title, assignee, status, due?} }
 * - AI 봇·외부 도구가 방에 글을 남길 때 사용합니다.
 * - OFFICE_API_KEY 가 설정돼 있으면 x-office-key 헤더가 필요합니다.
 */
export async function POST(request: Request) {
  const apiKey = process.env.OFFICE_API_KEY;
  if (apiKey && request.headers.get("x-office-key") !== apiKey) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  let body: any;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_json" }, { status: 400 });
  }

  const room = String(body.room ?? "all");
  const sender = String(body.from ?? body.sender ?? "bot");
  const text = String(body.text ?? "").slice(0, 4000);
  const mentions = Array.isArray(body.mentions) ? body.mentions.slice(0, 10).map(String) : [];
  const task = body.task && typeof body.task === "object" ? body.task : null;

  if (!API_ROOMS.includes(room)) {
    return NextResponse.json({ ok: false, error: "unknown_room", rooms: API_ROOMS }, { status: 400 });
  }
  if (!text && !task) {
    return NextResponse.json({ ok: false, error: "empty_text" }, { status: 400 });
  }

  const message = await addMessage({ room, sender, text, mentions, task });
  return NextResponse.json(
    { ok: true, mode: storageMode(), id: message.serverId, message },
    { status: 201, headers: { "Cache-Control": "no-store" } },
  );
}
