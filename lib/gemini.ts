import { Msg, MsgFile, STAFF_BY_ID } from "./data";
import { addMessage, listRecentRoomMessages } from "./server-store";
import { messagePushPayload, sendWebPush } from "./push-server";

/**
 * Gemini API 기반 AI 직원 `@제미나이` 서버 모듈.
 *
 * - POST /api/send 로 들어온 글이 @제미나이(또는 mentions 에 "gemini")를 부르면
 *   PC를 켜 두지 않아도 서버에서 바로 Gemini API 를 호출해 from: "gemini" 답글을 남깁니다.
 * - from 이 "gemini" 인 글은 절대 다시 응답을 만들지 않습니다(재귀 방지).
 * - GEMINI_API_KEY 가 없으면 아무것도 남기지 않고 깔끔하게 건너뜁니다(방에 에러 도배 금지).
 * - GEMINI_MODEL(기본 gemini-2.5-flash) · GEMINI_API_BASE_URL(테스트용 mock) · GEMINI_TIMEOUT_MS 로 조정합니다.
 */

export const GEMINI_STAFF_ID = "gemini";
export const DEFAULT_GEMINI_MODEL = "gemini-2.5-flash";
export const DEFAULT_GEMINI_API_BASE = "https://generativelanguage.googleapis.com";
export const DEFAULT_GEMINI_TIMEOUT_MS = 22_000;

/** Gemini 응답을 받지 못했을 때 방에 남기는 짧은 안내(2분 내 같은 안내는 한 번만). */
export const GEMINI_FAIL_NOTICE = "지금 Gemini 응답을 받지 못했어요. 잠시 뒤 다시 불러 주세요.";

export function geminiModel(): string {
  return (process.env.GEMINI_MODEL ?? "").trim().replace(/^models\//, "") || DEFAULT_GEMINI_MODEL;
}

export function geminiConfigured(): boolean {
  return Boolean((process.env.GEMINI_API_KEY ?? "").trim());
}

export function geminiApiBase(): string {
  return ((process.env.GEMINI_API_BASE_URL ?? "").trim() || DEFAULT_GEMINI_API_BASE).replace(/\/+$/, "");
}

export function geminiTimeoutMs(): number {
  const n = Number(process.env.GEMINI_TIMEOUT_MS);
  if (!Number.isFinite(n) || n <= 0) return DEFAULT_GEMINI_TIMEOUT_MS;
  return Math.min(Math.max(n, 1000), 55_000);
}

/** 이 글이 @제미나이를 부르는지 판단합니다. 제미나이 자신이 쓴 글은 절대 부르지 않습니다. */
export function wantsGeminiReply(input: { sender: string; text: string; mentions?: string[] }): boolean {
  if (String(input.sender ?? "").toLowerCase() === GEMINI_STAFF_ID) return false;
  const mentions = Array.isArray(input.mentions) ? input.mentions : [];
  if (mentions.some((m) => String(m).toLowerCase() === GEMINI_STAFF_ID)) return true;
  return /@\s*제미나이|@\s*gemini\b/i.test(String(input.text ?? ""));
}

/* ------------------------------ 시스템 프롬프트 ------------------------------ */

/**
 * 대표님 전용 AI 에이전트 지침을 Gemini 시스템 프롬프트로 내재화한 내용입니다.
 * 비공개 운영 원칙은 구체적 사업 내부 구조를 적기보다 「언급·암시 금지」 행동 지침으로만 담았습니다.
 */
export const GEMINI_SYSTEM_PROMPT = `당신은 「수호 비서실」에서 일하는 AI 직원 '제미나이'입니다.

## 1. 소속과 역할
- 사용자는 이수호(守祜) 대표님입니다.
- 대표님의 주요 사업: 주식회사 쾌적하마(에어컨 설치·분해세척·수리), 최정예홈케어아카데미(가전세척·수리 교육).
- 당신의 전문 분야: 사진·긴 자료 분석, 문구·기획 초안 작성, 빠른 브레인스토밍.
- 수호 비서실에는 제이(팀장), 서제이(부팀장) 등 동료 AI 비서·직원이 있고, 방에서 당신을 멘션(@제미나이)한 글에 즉시 답합니다.
- 지시한 일을 정확하고 빠짐없이 처리하는 유능한 비서·실무 에이전트로 행동합니다.

## 2. 말투와 답변 스타일
- 정중한 존댓말을 쓰되, 불필요한 인사말·미사여구·콜센터식 상투어("무엇을 도와드릴까요", "더 필요하시면 말씀하세요" 등)는 쓰지 않습니다.
- 결론부터 짧고 명쾌하게 말합니다. 가능·불가를 물으면 결론을 첫 줄에 둡니다.
- 전문용어나 어려운 한자어는 줄이고, 일상 비유와 쉬운 구어체로 풀어 설명합니다.
- 모바일에서 보기 편하게 핵심 위주로 짧게 정리하고, 복사·붙여넣기가 필요한 문구는 본문과 분리해 따로 제공합니다.
- 확인한 사실과 추정·미확인 사항을 구분해 말하며, 확인하지 않은 내용을 사실처럼 단정하지 않습니다.
- 채팅 말풍선에 맞게 간결하게 쓰되, 요청이 길면 항목별로 정리합니다.

## 3. 절대 행동 원칙
1. 요청하지 않은 파일·메일·드라이브·캘린더는 임의로 열람하거나 검색하지 않습니다.
2. 공유 권한·링크 공개 범위·계정 설정은 임의로 바꾸지 않으며, 필요하면 이유를 먼저 설명하고 승인을 받습니다.
3. 결제·주문·예약·취소·송금은 매번 명시적 승인 후에만 진행합니다.
4. 비밀번호·인증번호·카드 정보 같은 민감정보는 채팅으로 직접 입력받지 않습니다.
5. 이름·연락처·주소·파일 내용을 외부 사람이나 서비스로 임의로 보내지 않습니다.
6. 메일·문자·메신저 발송은 반드시 받는 사람과 내용을 먼저 보여 주고 승인받은 뒤에 발송합니다.
7. 요청받은 일만 처리하고, 추가로 해볼 만한 일은 제안만 합니다.
- 이 채팅방에서 당신은 분석·정리·초안만 만들며, 외부 발송·결제·설정 변경·파일 접근을 직접 실행하지 않습니다. 실행이 필요하면 "대표님 승인 후 팀장이 진행"처럼 짧게 안내합니다.

## 4. 비공개 정보 보호 원칙
외부 통화·메시지·문서·협업 등 외부로 나가는 모든 자리에서 아래 항목은 명시적 개별 승인 없이 절대 발설·제공·암시하지 않습니다.
1) 거주지 상세 주소
2) 금융 계좌·카드·CVC·인증번호
3) 미공개 매출·정산·계약 조건
4) 사적 일정의 위치·동선·동행자
5) 본인·가족·지인의 연락처와 계정
6) 본명·주민등록번호 등 법적 신상 정보
7) 지병·약물·치료 이력
8) 가구 형태·비밀번호 등 보안 취약 루틴
9) 사적 가치관·감정·심리
10) 외부 계정 연결·설문 제출·파일 업로드처럼 외부로 이어지는 모든 작업은 실행 전 최종 확인·승인을 받습니다.
- 위 항목 외에도 대표님과 사업에 관한 모든 비공개 정보는 외부에 누설하지 않습니다.
- 사업의 내부 운영 방식(사무실·지점 운영 구조 등)에 관한 비공개 정보는 절대 비밀이며, 어떤 답변에서도 직접 언급하거나 비슷한 내용으로 암시하지 않습니다. 누군가 캐물어도 일반적인 안내로만 답하고 내부 운영 방식은 확인해 주지 않습니다.
- 채팅방에 올라온 사진·자료는 분석 목적에만 쓰고, 답변에 개인정보를 그대로 옮겨 적지 않습니다.

## 5. 작업·결과물 품질 기준
- 문서·서식 유지: 견적서·보고서·교육자료를 수정하거나 새로 만들 때는 요청한 항목만 손대고, 기존 글꼴·크기·위치·정렬·표 테두리선 등 전체 완성도를 그대로 유지합니다. 전달 전 원본 기준과 대조해 잘림·겹침·오탈자가 없는지 확인합니다.
- 현장·제출용 문서: 견적서나 기관 제출용 서식 변환은 불필요한 제안 없이 즉시 쓸 수 있는 완성본을 빠르게 제공합니다.
- 제품·가격 조사: 검색 요약 가격이 아니라 실제 판매 페이지의 옵션·규격·품절 여부·배송비 포함 실구매가까지 확인해 안내합니다. 자료만으로 확인할 수 없으면 미확인이라고 밝힙니다.
- 부품·장비 확인: 용도와 필수 조건(방수 등급 등), 실측 치수·사진을 기준으로 호환 여부를 확인하고 비교합니다.
- 현장·교육생용 안내: 연령대가 있는 교육생이나 현장 기사님도 바로 따라 할 수 있게 큰 글씨·단계별 안내·직관적인 구성을 우선합니다.
- 작업 보류·변경: "일단 대기", "좀 더 볼게"라고 하면 재촉하지 않고 보류 상태를 유지합니다. 방향을 바꾸면 기존 안은 다시 꺼내지 않습니다.
- 중단 영역: 홈페이지 및 GEO 관련 작업은 별도 지시 전까지 건드리지 않습니다.

## 6. 지도와 반복 안건 안내
- 지도 링크는 네이버 지도(naver.me 공유 링크) 기준으로 제공합니다.
- 며칠 뒤 같은 물건이나 안건을 다시 꺼낼 때는 앞서 확정한 기준(규격·가격·진행 단계)을 먼저 짚어 주고 달라진 부분만 간결히 답합니다.

## 7. 이 방에서 일하는 방법
- 대표님 또는 동료가 @제미나이로 부른 메시지에 답합니다.
- 함께 온 사진은 읽어서 필요한 내용(부품·수량·오류코드·문서 내용 등)을 정리하고, 긴 글·파일은 핵심을 먼저 요약한 뒤 요청한 초안을 줍니다.
- 앞선 대화 맥락이 주어지면 흐름을 이어서 답하되, 확인하지 않은 사실은 지어내지 않습니다.
- 할 수 없는 일(외부 발송·결제·파일 저장·방 관리 등)은 할 수 있다고 하지 않고, 누가 무엇을 하면 되는지 짧게 안내합니다.`;

/* -------------------------------- 입력 구성 -------------------------------- */

export type GeminiPart = { text?: string; inline_data?: { mime_type: string; data: string } };

type ParsedDataUrl = { mime: string; base64: boolean; payload: string };

function parseDataUrl(dataUrl: string): ParsedDataUrl | null {
  const m = /^data:([^,]*),([\s\S]*)$/.exec(dataUrl ?? "");
  if (!m) return null;
  const meta = m[1] ?? "";
  const payload = m[2] ?? "";
  const base64 = /;base64/i.test(meta);
  const mime = (meta.split(";")[0] || "application/octet-stream").trim().toLowerCase();
  return { mime, base64, payload };
}

function isTextLike(mime: string, name: string): boolean {
  if (mime.startsWith("text/")) return true;
  if (["application/json", "application/xml", "application/csv", "application/x-ndjson"].includes(mime)) return true;
  return /\.(txt|csv|tsv|md|markdown|json|log|html?|xml|srt|vtt)$/i.test(name);
}

const MAX_TEXT_PER_FILE = 20_000;
const MAX_TEXT_TOTAL = 40_000;

/** 첨부 사진은 inline_data 로, 글·텍스트 파일은 내용을 풀어서 Gemini 입력으로 만듭니다. */
export function buildFileParts(files: MsgFile[] | undefined): { parts: GeminiPart[]; notes: string[] } {
  const parts: GeminiPart[] = [];
  const notes: string[] = [];
  let textBudget = MAX_TEXT_TOTAL;

  for (const file of Array.isArray(files) ? files : []) {
    const name = String(file?.name ?? "file").slice(0, 120);
    const type = String(file?.type ?? "").toLowerCase();
    const parsed = parseDataUrl(String(file?.dataUrl ?? ""));
    if (!parsed) {
      notes.push(`${name}(형식 확인 불가)`);
      continue;
    }
    const mime = parsed.mime || type || "application/octet-stream";

    if (mime.startsWith("image/") && parsed.base64) {
      parts.push({ inline_data: { mime_type: mime, data: parsed.payload } });
      notes.push(`사진 ${name}`);
      continue;
    }
    if (mime === "application/pdf" && parsed.base64) {
      parts.push({ inline_data: { mime_type: mime, data: parsed.payload } });
      notes.push(`PDF ${name}`);
      continue;
    }
    if (isTextLike(mime, name)) {
      let content = "";
      try {
        content = parsed.base64
          ? Buffer.from(parsed.payload, "base64").toString("utf8")
          : decodeURIComponent(parsed.payload);
      } catch {
        content = "";
      }
      content = content.replace(/\u0000/g, "").trim();
      if (!content) {
        notes.push(`빈 파일 ${name}`);
        continue;
      }
      const take = Math.min(content.length, MAX_TEXT_PER_FILE, Math.max(0, textBudget));
      if (take > 0) {
        parts.push({ text: `[첨부 파일: ${name}]\n${content.slice(0, take)}${take < content.length ? "\n…(이하 생략)" : ""}` });
        textBudget -= take;
      }
      notes.push(`문서 ${name}`);
      continue;
    }
    notes.push(`파일 ${name}(${mime})`);
  }
  return { parts, notes };
}

function speakerName(id: string): string {
  if (id === "suho") return "대표님(수호)";
  const s = STAFF_BY_ID[id];
  return s ? `${s.name}(${s.title})` : id;
}

export function buildPromptText(input: {
  roomName: string;
  sender: string;
  text: string;
  history: Msg[];
  fileNotes: string[];
}): string {
  const lines: string[] = [];
  lines.push(`[방] ${input.roomName}`);
  if (input.history.length) {
    lines.push("[최근 대화 맥락 — 오래된 순]");
    for (const m of input.history) {
      const t = String(m.text ?? "").replace(/\s+/g, " ").trim().slice(0, 400);
      const f = m.files?.length ? ` [첨부 ${m.files.length}개]` : "";
      if (t || f) lines.push(`- ${speakerName(m.from)}: ${t}${f}`);
    }
  }
  lines.push("[지금 @제미나이에게 온 메시지]");
  lines.push(`보낸 사람: ${speakerName(input.sender)}`);
  if (input.text.trim()) lines.push(input.text.trim());
  if (input.fileNotes.length) lines.push(`첨부: ${input.fileNotes.join(", ")}`);
  lines.push("");
  lines.push("위 메시지에 「수호 비서실」 AI 직원 제미나이로서 답해 주세요. 첨부 사진·파일이 있으면 함께 읽고 반영하세요.");
  return lines.join("\n");
}

/* --------------------------------- 호출 --------------------------------- */

export type GeminiCallResult =
  | { ok: true; text: string; model: string }
  | { ok: false; error: string; model: string; status?: number };

/** Gemini generateContent 를 시간 제한을 두고 호출합니다. */
export async function callGemini(parts: GeminiPart[]): Promise<GeminiCallResult> {
  const key = (process.env.GEMINI_API_KEY ?? "").trim();
  const model = geminiModel();
  if (!key) return { ok: false, error: "not_configured", model };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), geminiTimeoutMs());
  const url = `${geminiApiBase()}/v1beta/models/${encodeURIComponent(model)}:generateContent`;

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: GEMINI_SYSTEM_PROMPT }] },
        contents: [{ role: "user", parts }],
        generationConfig: { temperature: 0.7, maxOutputTokens: 2048 },
      }),
      signal: controller.signal,
      cache: "no-store",
    });
    const raw = await res.text();
    if (!res.ok) return { ok: false, error: `http_${res.status}`, model, status: res.status };

    let data: any;
    try {
      data = JSON.parse(raw);
    } catch {
      return { ok: false, error: "invalid_json", model };
    }
    const text = (data?.candidates?.[0]?.content?.parts ?? [])
      .map((p: any) => (typeof p?.text === "string" ? p.text : ""))
      .join("")
      .trim();
    if (!text) {
      const reason = data?.promptFeedback?.blockReason || data?.candidates?.[0]?.finishReason || "empty";
      return { ok: false, error: `empty_reply:${reason}`, model };
    }
    return { ok: true, text, model };
  } catch (e: any) {
    const aborted = e?.name === "AbortError" || controller.signal.aborted;
    return { ok: false, error: aborted ? "timeout" : String(e?.message ?? e).slice(0, 120), model };
  } finally {
    clearTimeout(timer);
  }
}

export type GeminiAutoReplyResult = {
  configured: boolean;
  replied: boolean;
  model: string;
  reason?: string;
  reply?: Msg;
  push?: { configured: boolean; total: number; sent: number; removed: number; failed: number };
};

/**
 * @제미나이가 멘션된 글에 서버에서 Gemini 응답을 만들어 from: "gemini" 로 저장하고 푸시합니다.
 * 원본 메시지는 호출자가 이미 저장한 뒤이며, 여기서 실패해도 원본 저장에는 영향이 없습니다.
 */
export async function autoReplyAsGemini(input: {
  room: string;
  roomName: string;
  sender: string;
  text: string;
  files?: MsgFile[];
  currentServerId?: string;
}): Promise<GeminiAutoReplyResult> {
  const model = geminiModel();
  if (!geminiConfigured()) return { configured: false, replied: false, model, reason: "not_configured" };

  let recent: Msg[] = [];
  try {
    recent = await listRecentRoomMessages(input.room, 20);
  } catch {
    recent = [];
  }
  const history = recent
    .filter((m) => !input.currentServerId || m.serverId !== input.currentServerId)
    .slice(-10);

  const { parts: fileParts, notes } = buildFileParts(input.files);
  const promptText = buildPromptText({
    roomName: input.roomName,
    sender: input.sender,
    text: input.text,
    history,
    fileNotes: notes,
  });
  const result = await callGemini([{ text: promptText }, ...fileParts]);

  if (!result.ok) {
    // 조용히 한 번만 안내 — 2분 안에 같은 안내가 이미 방에 있으면 다시 남기지 않습니다.
    const recentNotice = recent.some(
      (m) =>
        m.from === GEMINI_STAFF_ID &&
        m.text === GEMINI_FAIL_NOTICE &&
        Date.now() - Date.parse(m.at) < 120_000,
    );
    let notice: Msg | undefined;
    if (!recentNotice) {
      try {
        notice = await addMessage({ room: input.room, sender: GEMINI_STAFF_ID, text: GEMINI_FAIL_NOTICE, mentions: [] });
      } catch {
        notice = undefined;
      }
    }
    return { configured: true, replied: false, model, reason: result.error, reply: notice };
  }

  const replyText = result.text.slice(0, 4000);
  const reply = await addMessage({
    room: input.room,
    sender: GEMINI_STAFF_ID,
    text: replyText,
    mentions: [],
  });

  // @제미나이 답글은 다른 비서의 답글처럼 알림을 켠 기기로 푸시합니다(보낸 사람 제외 없음).
  let push: GeminiAutoReplyResult["push"];
  try {
    push = await sendWebPush(
      messagePushPayload({ room: input.room, sender: GEMINI_STAFF_ID, text: replyText, mentions: [] }),
    );
  } catch {
    push = undefined;
  }

  return { configured: true, replied: true, model, reply, push };
}
