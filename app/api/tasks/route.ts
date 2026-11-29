import { NextResponse } from "next/server";
import {
  addMessage,
  deleteTask,
  listTasks,
  roomForAssignee,
  saveTask,
  storageMode,
} from "@/lib/server-store";
import { sendWebPush, taskPushPayload } from "@/lib/push-server";
import { STAFF, Task, TaskStatus } from "@/lib/data";

export const dynamic = "force-dynamic";

const STATUSES: TaskStatus[] = ["backlog", "doing", "review", "done"];
const PRIORITIES: Task["priority"][] = ["high", "normal", "low"];
const PRIORITY_LABEL: Record<Task["priority"], string> = { high: "긴급", normal: "보통", low: "낮음" };

/** 클라이언트·봇이 보낸 업무 카드를 검증해 저장 가능한 모양으로 다듬습니다. */
function sanitize(raw: any): Task | null {
  if (!raw || typeof raw !== "object") return null;
  const id = String(raw.id ?? "").trim().slice(0, 80);
  const title = String(raw.title ?? "").trim().slice(0, 200);
  if (!id || !title) return null;
  return {
    id,
    title,
    dept: String(raw.dept ?? "지휘실").trim().slice(0, 40),
    assignee: String(raw.assignee ?? "jay").trim().slice(0, 60),
    status: STATUSES.includes(raw.status) ? raw.status : "backlog",
    due: String(raw.due ?? "기한 미정").trim().slice(0, 60),
    priority: PRIORITIES.includes(raw.priority) ? raw.priority : "normal",
    brief: raw.brief ? String(raw.brief).slice(0, 4000) : undefined,
    updatedAt: raw.updatedAt ? String(raw.updatedAt) : new Date().toISOString(),
    updatedBy: raw.updatedBy ? String(raw.updatedBy).slice(0, 64) : undefined,
  };
}

/** 설정돼 있으면 셋톡·슬랙 같은 외부 웹훅으로도 업무를 넘깁니다. */
async function forwardWebhook(task: Task, assigneeName: string) {
  const url = process.env.OFFICE_WEBHOOK_URL;
  if (!url) return false;
  try {
    await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "task.created",
        task,
        assignee: { id: task.assignee, name: assigneeName, dept: task.dept },
        updatedAt: task.updatedAt,
      }),
      cache: "no-store",
    });
    return true;
  } catch {
    return false;
  }
}

/** GET /api/tasks — 작업실 업무 목록 */
export async function GET() {
  const tasks = await listTasks();
  return NextResponse.json(
    { ok: true, mode: storageMode(), count: tasks.length, tasks },
    { headers: { "Cache-Control": "no-store" } },
  );
}

/**
 * POST /api/tasks — 새 업무 등록
 * body: { task, notify?: boolean, room?: string }
 * - notify(기본 true)면 담당 비서 방에 업무 알림 메시지 + 멘션을 즉시 남깁니다.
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

  const task = sanitize(body.task ?? body);
  if (!task) {
    return NextResponse.json({ ok: false, error: "invalid_task" }, { status: 400 });
  }

  const saved = await saveTask(task);
  const person = STAFF.find((s) => s.id === task.assignee);
  const name = person?.name ?? task.assignee;
  const notify = body.notify !== false;

  let noticeId: string | undefined;
  if (notify) {
    const room = roomForAssignee(task.assignee, body.room ? String(body.room) : "all");
    const lines = [
      `📋 새 업무가 배정되었습니다 · ${task.title}`,
      `담당 ${name}${person?.dept ? `(${person.dept})` : ""} · ${task.due} · ${PRIORITY_LABEL[task.priority]}`,
    ];
    if (task.brief) lines.push(`지시사항 · ${task.brief}`);
    const message = await addMessage({
      room,
      sender: "jay",
      text: lines.join("\n"),
      mentions: [task.assignee],
      task: { title: task.title, assignee: task.assignee, status: task.status, due: task.due },
    });
    noticeId = message.serverId;
  }

  const webhook = await forwardWebhook(saved, name);

  // 작업실 새 업무 → 알림을 켠 기기로 웹 푸시(이 브라우저가 만든 업무는 자기 자신 제외).
  const push = await sendWebPush(taskPushPayload(saved), {
    excludeClientIds: [request.headers.get("x-office-client") ?? ""],
  });

  return NextResponse.json(
    {
      ok: true,
      mode: storageMode(),
      task: saved,
      notice: noticeId,
      room: notify ? roomForAssignee(task.assignee, "all") : null,
      webhook,
      push,
    },
    { status: 201, headers: { "Cache-Control": "no-store" } },
  );
}

/** PATCH /api/tasks — 업무 수정(상태·지시사항·담당 등) */
export async function PATCH(request: Request) {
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

  const task = sanitize(body.task ?? body);
  if (!task) return NextResponse.json({ ok: false, error: "invalid_task" }, { status: 400 });

  const before = (await listTasks()).find((t) => t.id === (body.task?.id ?? body.id));

  const saved = await saveTask({ ...task, updatedAt: new Date().toISOString() });
  const statusChanged = !before || before.status !== saved.status;
  // 검수 요청·완료처럼 대표님이 확인할 만한 상태 변화만 푸시합니다.
  const worthPush = statusChanged && (saved.status === "review" || saved.status === "done");
  const push = worthPush
    ? await sendWebPush(taskPushPayload(saved), {
        excludeClientIds: [request.headers.get("x-office-client") ?? ""],
      })
    : undefined;

  return NextResponse.json(
    { ok: true, mode: storageMode(), task: saved, push },
    { headers: { "Cache-Control": "no-store" } },
  );
}

/** DELETE /api/tasks?id=... — 업무 삭제(라이브 점검 정리용) */
export async function DELETE(request: Request) {
  const apiKey = process.env.OFFICE_API_KEY;
  if (apiKey && request.headers.get("x-office-key") !== apiKey) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ ok: false, error: "missing_id" }, { status: 400 });
  const ok = await deleteTask(id);
  return NextResponse.json({ ok, id, mode: storageMode() }, { headers: { "Cache-Control": "no-store" } });
}
