import { NextResponse } from "next/server";
import { pushConfigured, pushPublicKey, pushSubject } from "@/lib/push-server";

export const dynamic = "force-dynamic";

/**
 * GET /api/push/vapid
 * 브라우저가 푸시 구독(applicationServerKey)을 만들 때 쓰는 공개키입니다.
 * 서버에 VAPID 키가 없으면 configured:false 만 돌려주고, 앱은 알림을 조용히 끕니다.
 */
export async function GET() {
  const configured = pushConfigured();
  return NextResponse.json(
    {
      ok: true,
      configured,
      publicKey: configured ? pushPublicKey() : null,
      subject: pushSubject(),
      hint: configured
        ? "공개키를 applicationServerKey 로 넣어 구독을 만들고 /api/push/subscribe 로 저장하세요."
        : "Vercel 환경변수 VAPID_PUBLIC_KEY · VAPID_PRIVATE_KEY · VAPID_SUBJECT 를 넣으면 웹 푸시가 켜집니다.",
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
