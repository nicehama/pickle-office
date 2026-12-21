import { NextResponse } from "next/server";
import { API_ROOMS, addMessage, storageMode } from "@/lib/server-store";
import { messagePushPayload, sendWebPush } from "@/lib/push-server";
import { MsgFile, ROOM_BY_ID } from "@/lib/data";
import {
  autoReplyAsGemini,
  geminiConfigured,
  geminiModel,
  wantsGeminiReply,
} from "@/lib/gemini";

export const dynamic = "force-dynamic";
// @제미나이 응답(최대 22초)을 기다려도 서버리스가 잘리지 않도록 여유를 둡니다.
export const maxDuration = 30;

const MAX_FILES = 6;
const MAX_FILE_CHARS = 4_200_000; // data URL 문자열 기준(약 3MB 원본)
const MAX_TOTAL_CHARS = 9_000_000;

/** 사진·파일 첨부를 검증합니다. data URL 형식만 받습니다. */
function sanitizeFiles(raw: any): { files: MsgFile[]; error?: string } {
  if (!Array.isArray(raw) || raw.length === 0) return { files: [] };
  if (raw.length > MAX_FILES) return { files: [], error: "too_many_files" };
  const files: MsgFile[] = [];
  let total = 0;
  for (const item of raw) {
    if (!item || typeof item !== "object") return { files: [], error: "invalid_file" };
    const dataUrl = String(item.dataUrl ?? "");
    if (!dataUrl.startsWith("data:")) return { files: [], error: "invalid_file" };
    if (dataUrl.length > MAX_FILE_CHARS) return { files: [], error: "file_too_large" };
    total += dataUrl.length;
    if (total > MAX_TOTAL_CHARS) return { files: [], error: "files_too_large" };
    files.push({
      name: String(item.name ?? "file").slice(0, 120),
      type: String(item.type ?? "").slice(0, 100),
      size: Number.isFinite(Number(item.size)) ? Number(item.size) : 0,
      dataUrl,
    });
  }
  return { files };
}

/**
 * POST /api/send
 * body: { room, from, text, mentions?: string[], task?: {...}, files?: [{name,type,size,dataUrl}] }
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
  const mentions = Array.isArray(body.mentions) ? body.mentions.slice(0, 30).map(String) : [];
  const task = body.task && typeof body.task === "object" ? body.task : null;
  const { files, error } = sanitizeFiles(body.files);

  if (!API_ROOMS.includes(room)) {
    return NextResponse.json({ ok: false, error: "unknown_room", rooms: API_ROOMS }, { status: 400 });
  }
  if (error) {
    return NextResponse.json({ ok: false, error }, { status: 413 });
  }
  if (!text && !task && files.length === 0) {
    return NextResponse.json({ ok: false, error: "empty_text" }, { status: 400 });
  }

  // 원본 메시지는 @제미나이 응답 성공·실패와 무관하게 먼저 저장합니다.
  const message = await addMessage({ room, sender, text, mentions, task, files });

  // 새 글 → 알림을 켠 기기로 웹 푸시.
  // 대표님이 직접 쓴 글은 대표님 기기(owner: suho)로 보내지 않고, 보낸 브라우저 자신도 건너뜁니다.
  const push = await sendWebPush(messagePushPayload({ room, sender, text, mentions, hasTask: Boolean(task) }), {
    excludeClientIds: [request.headers.get("x-office-client") ?? ""],
    excludeOwners: sender === "suho" ? ["suho"] : [],
  });

  // @제미나이 멘션 → PC 없이 서버에서 Gemini API 호출, from: "gemini" 답글 저장 + 푸시.
  // from 이 "gemini" 인 글은 wantsGeminiReply 가 막므로 재귀 호출이 없습니다.
  let gemini: {
    configured: boolean;
    replied: boolean;
    model: string;
    reason?: string;
    id?: string;
    push?: unknown;
  } | null = null;
  let reply: Awaited<ReturnType<typeof addMessage>> | undefined;

  if (wantsGeminiReply({ sender, text, mentions })) {
    try {
      const result = await autoReplyAsGemini({
        room,
        roomName: ROOM_BY_ID[room]?.name ?? room,
        sender,
        text,
        files,
        currentServerId: message.serverId,
      });
      gemini = {
        configured: result.configured,
        replied: result.replied,
        model: result.model,
        reason: result.reason,
        id: result.reply?.serverId,
        push: result.push,
      };
      reply = result.reply;
    } catch {
      // 응답 생성 중 예기치 않은 오류가 나도 원본 저장 결과는 그대로 돌려줍니다.
      gemini = {
        configured: geminiConfigured(),
        replied: false,
        model: geminiModel(),
        reason: "internal_error",
      };
    }
  }

  return NextResponse.json(
    { ok: true, mode: storageMode(), id: message.serverId, message, push, gemini, reply },
    { status: 201, headers: { "Cache-Control": "no-store" } },
  );
}
