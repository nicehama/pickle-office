import { NextResponse } from "next/server";
import {
  MAX_SUBSCRIPTIONS,
  countPushSubscriptions,
  listPushSubscriptions,
  pushConfigured,
  pushEndpointAllowed,
  savePushSubscription,
} from "@/lib/push-server";

export const dynamic = "force-dynamic";

/**
 * POST /api/push/subscribe
 * body: { subscription: { endpoint, keys:{p256dh, auth} }, clientId?, owner? }
 *  (브라우저의 PushSubscription.toJSON() 을 그대로 보내도 됩니다)
 * - 알림을 허용한 기기의 구독을 저장합니다. 같은 endpoint 는 덮어씁니다.
 */
export async function POST(request: Request) {
  let body: any;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_json" }, { status: 400 });
  }

  const raw = body?.subscription && typeof body.subscription === "object" ? body.subscription : body;
  const endpoint = String(raw?.endpoint ?? "").trim();
  const p256dh = String(raw?.keys?.p256dh ?? "").trim();
  const auth = String(raw?.keys?.auth ?? "").trim();

  if (!endpoint || !p256dh || !auth) {
    return NextResponse.json({ ok: false, error: "invalid_subscription" }, { status: 400 });
  }
  if (!pushEndpointAllowed(endpoint)) {
    return NextResponse.json(
      { ok: false, error: "unsupported_push_endpoint", hint: "알려진 푸시 서비스(FCM·Mozilla·Apple·WNS) 주소만 등록합니다." },
      { status: 400 },
    );
  }
  if (p256dh.length > 500 || auth.length > 500) {
    return NextResponse.json({ ok: false, error: "invalid_keys" }, { status: 400 });
  }

  const existing = await listPushSubscriptions();
  if (!existing.some((s) => s.endpoint === endpoint) && existing.length >= MAX_SUBSCRIPTIONS) {
    return NextResponse.json({ ok: false, error: "too_many_subscriptions" }, { status: 429 });
  }

  const clientId = String(body?.clientId ?? "").trim().slice(0, 64) || undefined;
  const owner = String(body?.owner ?? "").trim().slice(0, 40) || "suho";

  await savePushSubscription({
    endpoint,
    subscription: { endpoint, keys: { p256dh, auth }, expirationTime: raw?.expirationTime ?? null },
    clientId,
    owner,
    userAgent: request.headers.get("user-agent")?.slice(0, 240) || undefined,
  });

  return NextResponse.json(
    {
      ok: true,
      configured: pushConfigured(),
      count: await countPushSubscriptions(),
      hint: pushConfigured()
        ? "이 기기로 웹 푸시를 보냅니다."
        : "구독은 저장했지만 서버에 VAPID 키가 없어 실제 발송은 꺼져 있습니다.",
    },
    { status: 201, headers: { "Cache-Control": "no-store" } },
  );
}
