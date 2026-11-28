import { NextResponse } from "next/server";
import { addMessage } from "@/lib/server-store";
import { STAFF } from "@/lib/data";

export const dynamic = "force-dynamic";

/** POST /api/ping { staff } — 비서 한 명을 원클릭으로 호출합니다. */
export async function POST(request: Request) {
  let body: any;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_json" }, { status: 400 });
  }

  const staff = STAFF.find((s) => s.id === body.staff);
  if (!staff) {
    return NextResponse.json({ ok: false, error: "unknown_staff" }, { status: 400 });
  }

  const message = await addMessage({
    room: "all",
    sender: "jay",
    text: `📣 ${staff.name}(${staff.dept}) 님 호출 — 지휘실에서 확인 부탁합니다.`,
    mentions: [staff.id],
  });

  return NextResponse.json({ ok: true, staff: staff.id, id: message.serverId });
}
