import { NextResponse } from "next/server";
import { listRecentMessages, listTasks, storageMode } from "@/lib/server-store";

export const dynamic = "force-dynamic";

const MAX_LOOKBACK_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * GET /api/events?since=2026-11-29T12:00:00.000Z
 * - 앱이 열려 있을 때 새 메시지·업무 변경을 한 번에 받아 알림음·탭 제목 배지에 씁니다.
 * - since 이후 것만 오래된 순으로 돌려주고, now 를 다음 since 로 쓰면 됩니다.
 * - 응답의 messages 는 /api/msgs 와 같은 모양이라 그대로 채팅에 합칠 수 있습니다.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const raw = searchParams.get("since") ?? "";
  const parsed = Date.parse(raw);
  const now = new Date();
  const since = new Date(
    Number.isFinite(parsed) ? Math.max(parsed, now.getTime() - MAX_LOOKBACK_MS) : now.getTime() - 20_000,
  ).toISOString();

  const [messages, tasks] = await Promise.all([listRecentMessages(since, 60), listTasks()]);
  const sinceMs = Date.parse(since);
  const taskEvents = tasks
    .filter((t) => {
      const at = Date.parse(String(t.updatedAt ?? ""));
      return Number.isFinite(at) && at > sinceMs;
    })
    .map((t) => ({
      id: t.id,
      title: t.title,
      status: t.status,
      assignee: t.assignee,
      due: t.due,
      updatedAt: t.updatedAt,
      updatedBy: t.updatedBy ?? null,
    }))
    .slice(0, 40);

  return NextResponse.json(
    {
      ok: true,
      mode: storageMode(),
      since,
      now: now.toISOString(),
      messages,
      tasks: taskEvents,
      hint: "다음 요청은 이 응답의 now 를 since 로 넘기세요.",
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
