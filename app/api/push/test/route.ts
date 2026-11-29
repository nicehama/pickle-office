import { NextResponse } from "next/server";
import { pushConfigured, sendWebPush } from "@/lib/push-server";

export const dynamic = "force-dynamic";

/**
 * POST /api/push/test
 * body: { clientId?: string }
 * - 알림을 켠 기기(같은 clientId)로 시험 푸시를 한 번 보냅니다.
 * - VAPID 키가 없으면 configured:false 로 안전하게 돌려줍니다.
 */
export async function POST(request: Request) {
  if (!pushConfigured()) {
    return NextResponse.json(
      {
        ok: false,
        configured: false,
        error: "vapid_not_configured",
        hint: "Vercel 환경변수 VAPID_PUBLIC_KEY · VAPID_PRIVATE_KEY 를 넣은 뒤 다시 시도하세요.",
      },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  let clientId = request.headers.get("x-office-client")?.trim() ?? "";
  try {
    const body = await request.json();
    clientId = String(body?.clientId ?? clientId).trim();
  } catch {
    /* 본문 없이 호출해도 됩니다 */
  }

  const result = await sendWebPush(
    {
      title: "🔔 수호 비서실 알림 테스트",
      body: "알림이 정상적으로 도착했습니다. 새 메시지·업무가 오면 이렇게 알려드립니다.",
      url: "/",
      tag: "test",
      icon: "/icons/icon-192.png",
      badge: "/icons/icon-192.png",
    },
    { onlyClientId: clientId || undefined },
  );

  return NextResponse.json(
    {
      ok: result.sent > 0,
      ...result,
      hint:
        result.sent > 0
          ? "휴대폰 알림 센터를 확인해 주세요."
          : result.total === 0
            ? "등록된 구독이 없습니다. 이 기기에서 알림을 먼저 켜 주세요."
            : "보낼 대상이 없거나 푸시 서비스가 거절했습니다. 알림을 껐다 켜 다시 구독해 보세요.",
    },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );
}
