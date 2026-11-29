import { NextResponse } from "next/server";
import { countPushSubscriptions, deletePushSubscription } from "@/lib/push-server";

export const dynamic = "force-dynamic";

async function remove(endpoint: string) {
  if (!endpoint) {
    return NextResponse.json({ ok: false, error: "missing_endpoint" }, { status: 400 });
  }
  await deletePushSubscription(endpoint);
  return NextResponse.json(
    { ok: true, count: await countPushSubscriptions() },
    { headers: { "Cache-Control": "no-store" } },
  );
}

/** POST /api/push/unsubscribe  body: { endpoint } */
export async function POST(request: Request) {
  let body: any;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_json" }, { status: 400 });
  }
  return remove(String(body?.endpoint ?? "").trim());
}

/** DELETE /api/push/unsubscribe?endpoint=https://... */
export async function DELETE(request: Request) {
  const { searchParams } = new URL(request.url);
  return remove(String(searchParams.get("endpoint") ?? "").trim());
}
