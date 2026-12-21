import { NextResponse } from "next/server";
import { addMessage } from "@/lib/server-store";
import { STAFF } from "@/lib/data";

export const dynamic = "force-dynamic";

/**
 * POST /api/ping { staff, name?, dept? } — 멤버 한 명을 원클릭으로 호출합니다.
 * 기본 10명은 서버 목록에서 이름을 찾고, 대표님이 브라우저에서 추가한 멤버는
 * name·dept를 함께 받아 그대로 씁니다(서버는 추가 목록을 모릅니다).
 */
export async function POST(request: Request) {
  let body: any;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_json" }, { status: 400 });
  }

  const known = STAFF.find((s) => s.id === body.staff);
  const name = (known?.name ?? String(body.name ?? "")).trim().slice(0, 20);
  const dept = (known?.dept ?? String(body.dept ?? "")).trim().slice(0, 30);

  if (!body.staff || !name) {
    return NextResponse.json({ ok: false, error: "unknown_staff" }, { status: 400 });
  }

  const message = await addMessage({
    room: "all",
    sender: "jay",
    text: `📣 ${name}${dept ? `(${dept})` : ""} 님 호출 — 지휘실에서 확인 부탁합니다.`,
    mentions: [String(body.staff).slice(0, 40)],
  });

  return NextResponse.json({ ok: true, staff: String(body.staff).slice(0, 40), id: message.serverId });
}
