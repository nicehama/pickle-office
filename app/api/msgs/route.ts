import { NextResponse } from "next/server";
import { API_ROOMS, listMessages, storageMode } from "@/lib/server-store";

export const dynamic = "force-dynamic";

/**
 * GET /api/msgs?room=all&after=12
 * - room: 방 id (기본 all)
 * - after: 마지막으로 읽은 서버 메시지 id (증분 조회)
 * AI 봇은 이 엔드포인트를 폴링해 새 글과 멘션을 확인합니다.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const room = searchParams.get("room") ?? "all";
  const after = searchParams.get("after") ?? undefined;

  if (!API_ROOMS.includes(room)) {
    return NextResponse.json(
      { ok: false, error: "unknown_room", rooms: API_ROOMS },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const { messages, next } = await listMessages(room, after);
  return NextResponse.json(
    {
      ok: true,
      room,
      mode: storageMode(),
      after: after ?? null,
      next,
      count: messages.length,
      messages,
      hint: "AI 봇은 next 값을 다음 요청의 after 로 넘겨 증분 조회합니다.",
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
