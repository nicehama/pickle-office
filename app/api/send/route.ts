import { NextResponse } from "next/server";
import { API_ROOMS, addMessage, storageMode } from "@/lib/server-store";
import { messagePushPayload, sendWebPush } from "@/lib/push-server";
import { MsgFile } from "@/lib/data";

export const dynamic = "force-dynamic";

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

  const message = await addMessage({ room, sender, text, mentions, task, files });

  // 새 글 → 알림을 켠 기기로 웹 푸시.
  // 대표님이 직접 쓴 글은 대표님 기기(owner: suho)로 보내지 않고, 보낸 브라우저 자신도 건너뜁니다.
  const push = await sendWebPush(messagePushPayload({ room, sender, text, mentions, hasTask: Boolean(task) }), {
    excludeClientIds: [request.headers.get("x-office-client") ?? ""],
    excludeOwners: sender === "suho" ? ["suho"] : [],
  });

  return NextResponse.json(
    { ok: true, mode: storageMode(), id: message.serverId, message, push },
    { status: 201, headers: { "Cache-Control": "no-store" } },
  );
}
