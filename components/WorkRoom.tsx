"use client";

import { useEffect, useMemo, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent } from "react";
import { TASK_COLUMNS, Task, TaskStatus } from "@/lib/data";
import { useOffice } from "@/lib/store";
import { Avatar, Card, Chip, GhostButton, PrimaryButton, SectionHead, inputClass } from "./ui";

const PRIORITY: Record<Task["priority"], { label: string; tone: "rose" | "sand" | "plain"; dot: string }> = {
  high: { label: "긴급", tone: "rose", dot: "#C98B97" },
  normal: { label: "보통", tone: "sand", dot: "#C9A97C" },
  low: { label: "낮음", tone: "plain", dot: "#B3A99A" },
};

/**
 * 상태 버튼 문구. '진행 중'·'검수' 같은 받침 있는 이름 뒤에는 '으로'가 붙습니다.
 * (`${col.name}로`로 만들면 "진행 중로 →"처럼 어색해집니다.)
 */
const NEXT_LABEL: Record<TaskStatus, string> = {
  backlog: "진행 중으로 →",
  doing: "검수로 →",
  review: "완료 처리",
  done: "진행 종료",
};

function nextOf(status: TaskStatus): TaskStatus {
  return status === "backlog" ? "doing" : status === "doing" ? "review" : status === "review" ? "done" : "backlog";
}

function columnName(status: TaskStatus): string {
  return TASK_COLUMNS.find((c) => c.id === status)?.name ?? status;
}

function fmtUpdated(iso?: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}.${p(d.getMonth() + 1)}.${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

type Draft = {
  title: string;
  brief: string;
  dept: string;
  assignee: string;
  due: string;
  priority: Task["priority"];
  status: TaskStatus;
};

function TaskDetail({
  task,
  staff,
  deptOptions,
  onClose,
  onSave,
  onDelete,
  onStatus,
}: {
  task: Task;
  staff: { id: string; name: string; dept: string }[];
  deptOptions: string[];
  onClose: () => void;
  onSave: (patch: Partial<Omit<Task, "id">>) => void;
  onDelete: () => void;
  onStatus: (status: TaskStatus) => void;
}) {
  const [draft, setDraft] = useState<Draft>({
    title: task.title,
    brief: task.brief ?? "",
    dept: task.dept,
    assignee: task.assignee,
    due: task.due,
    priority: task.priority,
    status: task.status,
  });
  const [confirmDelete, setConfirmDelete] = useState(false);

  const patch = (v: Partial<Draft>) => setDraft((d) => ({ ...d, ...v }));

  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  function save() {
    const title = draft.title.trim();
    if (!title) return;
    onSave({
      title,
      brief: draft.brief.trim() ? draft.brief : undefined,
      dept: draft.dept,
      assignee: draft.assignee,
      due: draft.due.trim() || "기한 미정",
      priority: draft.priority,
      status: draft.status,
    });
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-detail-heading"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-[600px] flex-col overflow-hidden rounded-t-[26px] border border-white/80 bg-paper shadow-office sm:rounded-[26px]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-2 border-b border-line/70 px-4 py-3.5 sm:px-5">
          <div className="min-w-0">
            <p className="text-[10.5px] font-bold tracking-[0.14em] text-rose-500">업무 상세 · 지시사항</p>
            <h3 id="task-detail-heading" className="mt-0.5 truncate text-[16px] font-bold text-ink">
              {task.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="상세 닫기"
            className="ml-auto flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[15px] text-muted transition hover:bg-white hover:text-ink"
          >
            ✕
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3.5 sm:px-5">
          <label className="block">
            <span className="mb-1 block text-[12px] font-semibold text-muted">업무 제목</span>
            <input
              className={inputClass}
              value={draft.title}
              onChange={(e) => patch({ title: e.target.value })}
              placeholder="업무 제목"
              autoFocus
            />
          </label>

          <div className="mt-2.5 grid grid-cols-2 gap-2">
            <label className="block">
              <span className="mb-1 block text-[12px] font-semibold text-muted">부서</span>
              <select
                className={inputClass}
                value={draft.dept}
                onChange={(e) => patch({ dept: e.target.value })}
                aria-label="부서"
              >
                {deptOptions
                  .filter((d) => d !== "전체")
                  .map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                {deptOptions.includes(draft.dept) ? null : <option value={draft.dept}>{draft.dept}</option>}
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-[12px] font-semibold text-muted">담당 비서·직원</span>
              <select
                className={inputClass}
                value={draft.assignee}
                onChange={(e) => patch({ assignee: e.target.value })}
                aria-label="담당 비서"
              >
                {staff.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                    {s.dept && s.dept !== s.name ? ` · ${s.dept}` : ""}
                  </option>
                ))}
                {staff.some((s) => s.id === draft.assignee) ? null : (
                  <option value={draft.assignee}>{draft.assignee}</option>
                )}
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-[12px] font-semibold text-muted">기한</span>
              <input
                className={inputClass}
                value={draft.due}
                onChange={(e) => patch({ due: e.target.value })}
                placeholder="예: 오늘 17:00 / 12월 3일"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-[12px] font-semibold text-muted">우선순위</span>
              <select
                className={inputClass}
                value={draft.priority}
                onChange={(e) => patch({ priority: e.target.value as Task["priority"] })}
                aria-label="우선순위"
              >
                <option value="high">긴급</option>
                <option value="normal">보통</option>
                <option value="low">낮음</option>
              </select>
            </label>
          </div>

          <label className="mt-2.5 block">
            <span className="mb-1 block text-[12px] font-semibold text-muted">지시사항</span>
            <textarea
              className={`${inputClass} min-h-[150px] resize-y leading-relaxed`}
              value={draft.brief}
              onChange={(e) => patch({ brief: e.target.value })}
              placeholder={"세부 지시사항을 자유롭게 적어 주세요.\n· 무엇을, 어디까지\n· 참고 자료·양식\n· 마감 전에 확인할 것"}
              rows={7}
            />
            <span className="mt-1 block text-[11px] text-muted/80">줄바꿈과 목록 모양 그대로 저장됩니다.</span>
          </label>

          <div className="mt-2.5 grid grid-cols-2 gap-2">
            <label className="block">
              <span className="mb-1 block text-[12px] font-semibold text-muted">상태</span>
              <select
                className={inputClass}
                value={draft.status}
                onChange={(e) => patch({ status: e.target.value as TaskStatus })}
                aria-label="상태"
              >
                {TASK_COLUMNS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <div className="flex flex-col justify-end">
              <span className="mb-1 block text-[12px] font-semibold text-muted">바로 옮기기</span>
              <div className="flex flex-wrap gap-1">
                {TASK_COLUMNS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      patch({ status: c.id });
                      onStatus(c.id);
                    }}
                    aria-pressed={draft.status === c.id}
                    className={`min-h-[30px] rounded-full px-2 text-[10.5px] font-bold transition ${
                      draft.status === c.id ? "bg-ink text-white" : "bg-[#F5EEE3] text-ink/70 hover:bg-rose-100"
                    }`}
                  >
                    {c.name}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <p className="mt-3 rounded-xl bg-[#FCF8F1] px-2.5 py-2 text-[10.5px] leading-relaxed text-muted">
            마지막 수정 {fmtUpdated(task.updatedAt)} · 서버(작업실 DB)와 이 브라우저에 함께 저장됩니다.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-line/70 px-4 py-3 sm:px-5">
          {confirmDelete ? (
            <button
              type="button"
              onClick={onDelete}
              className="min-h-[40px] rounded-full bg-rose-500 px-3 text-[12px] font-bold text-white transition hover:bg-rose-600"
            >
              정말 삭제합니다
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="min-h-[40px] rounded-full px-3 text-[12px] font-semibold text-rose-600 transition hover:bg-rose-50"
            >
              삭제
            </button>
          )}
          <span className="ml-auto" />
          <GhostButton onClick={onClose} className="!min-h-[40px] !px-3 !py-1.5 !text-[12px]">
            닫기
          </GhostButton>
          <PrimaryButton onClick={save} className="!min-h-[40px] !px-4 !py-1.5 !text-[12px]">
            저장
          </PrimaryButton>
        </div>
      </div>
    </div>
  );
}

export default function WorkRoom({ onToast }: { onToast: (m: string) => void }) {
  const tasks = useOffice((s) => s.tasks);
  const staff = useOffice((s) => s.staff);
  const moveTask = useOffice((s) => s.moveTask);
  const addTask = useOffice((s) => s.addTask);
  const updateTask = useOffice((s) => s.updateTask);
  const deleteTask = useOffice((s) => s.deleteTask);
  const syncTasks = useOffice((s) => s.syncTasks);
  const taskSyncMode = useOffice((s) => s.taskSyncMode);

  const [dept, setDept] = useState("전체");
  const [view, setView] = useState<"kanban" | "list">("kanban");
  const [formOpen, setFormOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [brief, setBrief] = useState("");
  const [newDept, setNewDept] = useState("지휘실");
  const [assignee, setAssignee] = useState<string>("jay");
  const [due, setDue] = useState("");
  const [priority, setPriority] = useState<Task["priority"]>("normal");
  const [openId, setOpenId] = useState<string | null>(null);

  // 작업실을 열 때 서버의 최신 업무 카드를 한 번 더 맞춰 봅니다(다른 기기에서 등록한 카드 포함).
  useEffect(() => {
    void syncTasks();
  }, [syncTasks]);

  // 부서 후보는 비셔 목록과 실제 업무에서 모읍니다(추가한 부서도 바로 선택 가능).
  const deptOptions = useMemo(() => {
    const set = new Set<string>(["지휘실"]);
    staff.forEach((s) => s.dept && set.add(s.dept));
    tasks.forEach((t) => t.dept && set.add(t.dept));
    return ["전체", ...Array.from(set)];
  }, [staff, tasks]);

  const filtered = useMemo(
    () => (dept === "전체" ? tasks : tasks.filter((t) => t.dept === dept)),
    [tasks, dept],
  );

  const counts = useMemo(
    () =>
      TASK_COLUMNS.reduce<Record<string, number>>((acc, c) => {
        acc[c.id] = filtered.filter((t) => t.status === c.id).length;
        return acc;
      }, {}),
    [filtered],
  );

  const openTask = openId ? tasks.find((t) => t.id === openId) ?? null : null;

  function submit() {
    if (!title.trim()) {
      onToast("업무 제목을 입력해 주세요");
      return;
    }
    const person = staff.find((s) => s.id === assignee);
    addTask({ title: title.trim(), dept: newDept, assignee, due: due.trim(), priority, brief });
    setTitle("");
    setBrief("");
    setDue("");
    setFormOpen(false);
    onToast(
      person
        ? `${person.name} 님에게 업무를 전달했습니다 · 대기 열에 추가`
        : "업무 카드를 대기 열에 추가했습니다",
    );
  }

  function handleCardKey(e: ReactKeyboardEvent, id: string) {
    if (e.target !== e.currentTarget) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      setOpenId(id);
    }
  }

  return (
    <div>
      <SectionHead
        title="작업실"
        desc="요청 → 진행 → 검수 → 완료. 새 업무를 직접 지정하고 지시사항까지 적어 카드로 맡깁니다."
        right={
          <PrimaryButton onClick={() => setFormOpen((v) => !v)} aria-expanded={formOpen}>
            <span aria-hidden>＋</span> 새 업무
          </PrimaryButton>
        }
      />

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap items-center gap-1 rounded-2xl border border-line bg-white p-1">
          {deptOptions.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDept(d)}
              aria-pressed={dept === d}
              className={`min-h-[32px] shrink-0 rounded-xl px-2.5 text-[11.5px] font-bold transition ${
                dept === d ? "bg-ink text-white" : "text-ink/60 hover:text-rose-700"
              }`}
            >
              {d === "전체" ? "전체" : d.replace("최정예아카데미 ", "").replace(" 사업부", "")}
            </button>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-1 rounded-full border border-line bg-white p-1">
          {(["kanban", "list"] as const).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setView(v)}
              aria-pressed={view === v}
              className={`min-h-[32px] rounded-full px-3 text-[11.5px] font-bold transition ${
                view === v ? "bg-rose-100 text-rose-700" : "text-ink/55"
              }`}
            >
              {v === "kanban" ? "칸반" : "리스트"}
            </button>
          ))}
        </div>
      </div>

      {formOpen ? (
        <Card className="mb-3 animate-fadeUp p-3.5">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_150px_130px_110px_100px]">
            <input
              className={inputClass}
              placeholder="업무 제목 (예: 견적서 2건 회신)"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              aria-label="업무 제목"
            />
            <select
              className={inputClass}
              value={newDept}
              onChange={(e) => setNewDept(e.target.value)}
              aria-label="부서"
            >
              {deptOptions
                .filter((d) => d !== "전체")
                .map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
            </select>
            <select
              className={inputClass}
              value={assignee}
              onChange={(e) => setAssignee(e.target.value)}
              aria-label="담당 비서"
            >
              {staff.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <input
              className={inputClass}
              placeholder="기한"
              value={due}
              onChange={(e) => setDue(e.target.value)}
              aria-label="기한"
            />
            <select
              className={inputClass}
              value={priority}
              onChange={(e) => setPriority(e.target.value as Task["priority"])}
              aria-label="우선순위"
            >
              <option value="high">긴급</option>
              <option value="normal">보통</option>
              <option value="low">낮음</option>
            </select>
          </div>
          <label className="mt-2 block">
            <span className="mb-1 block text-[12px] font-semibold text-muted">지시사항 (세부 내용)</span>
            <textarea
              className={`${inputClass} min-h-[110px] resize-y leading-relaxed`}
              value={brief}
              onChange={(e) => setBrief(e.target.value)}
              placeholder={"무엇을 어디까지 할지 자유롭게 적어 주세요. 줄바꿈·목록도 그대로 저장됩니다."}
              rows={4}
              aria-label="지시사항"
            />
          </label>
          <div className="mt-2 flex justify-end gap-2">
            <GhostButton onClick={() => setFormOpen(false)}>취소</GhostButton>
            <PrimaryButton onClick={submit}>대기 열에 추가</PrimaryButton>
          </div>
        </Card>
      ) : null}

      {view === "kanban" ? (
        <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
          {TASK_COLUMNS.map((col) => {
            const list = filtered.filter((t) => t.status === col.id);
            return (
              <div key={col.id} className="rounded-[22px] border border-white/70 bg-white/55 p-2">
                <div className="mb-2 flex items-center gap-1.5 px-1.5 pt-1">
                  <span className="h-2 w-2 rounded-full" style={{ background: col.color }} />
                  <span className="text-[12.5px] font-bold text-ink">{col.name}</span>
                  <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-white px-1 text-[10px] font-bold text-muted">
                    {counts[col.id] ?? 0}
                  </span>
                  <span className="ml-auto hidden text-[10px] text-muted/70 xl:inline">{col.hint}</span>
                </div>
                <div className="min-h-[120px] space-y-2">
                  {list.map((t) => (
                    <article
                      key={t.id}
                      role="button"
                      tabIndex={0}
                      aria-label={`${t.title} 상세 보기`}
                      onClick={() => setOpenId(t.id)}
                      onKeyDown={(e) => handleCardKey(e, t.id)}
                      className={`group cursor-pointer rounded-2xl border border-line/80 bg-paper p-2.5 shadow-[0_8px_20px_-18px_rgba(93,74,52,0.6)] transition hover:-translate-y-0.5 hover:shadow-office focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-300 ${
                        t.status === "done" ? "opacity-70" : ""
                      }`}
                    >
                      <div className="flex items-center gap-1">
                        <Chip tone={PRIORITY[t.priority].tone}>{PRIORITY[t.priority].label}</Chip>
                        {t.brief ? (
                          <span
                            className="rounded-full bg-white px-1.5 py-[2px] text-[9.5px] font-bold text-muted"
                            title="지시사항 있음"
                          >
                            📝 지시
                          </span>
                        ) : null}
                        <span className="ml-auto text-[10px] text-muted">{t.due}</span>
                      </div>
                      <p
                        className={`mt-1.5 text-[12.5px] font-bold leading-snug text-ink ${
                          t.status === "done" ? "line-through decoration-ink/30" : ""
                        }`}
                      >
                        {t.title}
                      </p>
                      {t.brief ? (
                        <p className="mt-1 line-clamp-2 whitespace-pre-line text-[10.5px] leading-relaxed text-muted">
                          {t.brief}
                        </p>
                      ) : null}
                      <div className="mt-2 flex items-center gap-1.5">
                        <Avatar id={t.assignee} size={20} />
                        <span className="min-w-0 flex-1 truncate text-[10.5px] text-muted">
                          {staff.find((s) => s.id === t.assignee)?.name ?? t.assignee} · {t.dept}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteTask(t.id);
                          }}
                          aria-label={`${t.title} 삭제`}
                          className="hidden h-6 w-6 items-center justify-center rounded-full text-[11px] text-muted/60 hover:bg-rose-50 hover:text-rose-600 group-hover:flex"
                        >
                          ✕
                        </button>
                      </div>
                      <div className="mt-2 flex gap-1">
                        {t.status === "done" ? (
                          <span className="flex min-h-[30px] flex-1 items-center justify-center rounded-full bg-sage-100 text-[10.5px] font-bold text-sage-700">
                            ✓ 진행 종료
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              moveTask(t.id, nextOf(t.status));
                            }}
                            className="min-h-[30px] flex-1 rounded-full bg-[#F5EEE3] text-[10.5px] font-bold text-ink/70 transition hover:bg-rose-100 hover:text-rose-700"
                          >
                            {NEXT_LABEL[t.status]}
                          </button>
                        )}
                        {t.status !== "backlog" ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              moveTask(t.id, t.status === "done" ? "review" : "backlog");
                            }}
                            className="min-h-[30px] rounded-full bg-[#F5EEE3] px-2 text-[10.5px] font-bold text-muted transition hover:bg-white"
                            aria-label={t.status === "done" ? `${t.title} 진행 종료 되돌리기` : "대기로 되돌리기"}
                            title={t.status === "done" ? "되돌리기(검수로)" : "대기로 되돌리기"}
                          >
                            ↩
                          </button>
                        ) : null}
                      </div>
                    </article>
                  ))}
                  {list.length === 0 ? (
                    <div className="flex h-[92px] items-center justify-center rounded-2xl border border-dashed border-line text-[11px] text-muted/60">
                      비어 있음
                    </div>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <Card className="divide-y divide-line/70 overflow-hidden">
          {TASK_COLUMNS.map((col) => {
            const list = filtered.filter((t) => t.status === col.id);
            if (!list.length) return null;
            return (
              <div key={col.id} className="p-3">
                <div className="mb-2 flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full" style={{ background: col.color }} />
                  <span className="text-[12px] font-bold text-ink">{col.name}</span>
                  <span className="text-[10.5px] text-muted">{list.length}건</span>
                </div>
                <div className="space-y-1.5">
                  {list.map((t) => (
                    <div
                      key={t.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => setOpenId(t.id)}
                      onKeyDown={(e) => handleCardKey(e, t.id)}
                      aria-label={`${t.title} 상세 보기`}
                      className="flex cursor-pointer items-center gap-2 rounded-xl bg-[#FCF8F1] px-2.5 py-2 transition hover:bg-rose-50/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-300"
                    >
                      <Avatar id={t.assignee} size={22} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[12.5px] font-semibold text-ink">
                          {t.brief ? <span className="mr-1 text-[10px] text-muted">📝</span> : null}
                          {t.title}
                        </p>
                        <p className="truncate text-[10.5px] text-muted">
                          {t.dept} · {staff.find((s) => s.id === t.assignee)?.name ?? t.assignee} · {t.due}
                        </p>
                      </div>
                      <select
                        value={t.status}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => moveTask(t.id, e.target.value as TaskStatus)}
                        aria-label={`${t.title} 상태`}
                        className="rounded-lg border border-line bg-white px-1.5 py-1 text-[10.5px] font-semibold text-ink/70"
                      >
                        {TASK_COLUMNS.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </Card>
      )}

      <p className="mt-3 px-1 text-[11px] leading-relaxed text-muted">
        카드를 누르면 지시사항 상세를 보고 고칠 수 있습니다. 검수 단계 카드는 대표님 확인이 필요한 업무이고, ‘완료
        처리’를 누르면 ‘진행 종료’로 표시됩니다. ‘↩’로 언제든 다시 열 수 있어요.
      </p>

      <p className="mt-1.5 flex flex-wrap items-center gap-1.5 px-1 text-[10.5px] text-muted/80">
        <span
          className={`inline-block h-1.5 w-1.5 rounded-full ${
            taskSyncMode === "supabase"
              ? "bg-[#6FA96B]"
              : taskSyncMode === "offline"
                ? "bg-[#C98B97]"
                : "bg-[#D2A64F]"
          }`}
          aria-hidden
        />
        {taskSyncMode === "supabase"
          ? "서버(Supabase) 저장 중 · 다른 기기에서도 같은 업무 카드가 보입니다"
          : taskSyncMode === "memory"
            ? "서버 데모 저장 중 · Supabase를 연결하면 기기 간에도 유지됩니다(지금도 새로고침에는 남습니다)"
            : taskSyncMode === "offline"
              ? "서버에 닿지 않아 브라우저에 저장했습니다 · 연결되면 자동으로 다시 올립니다"
              : "서버 저장소 연결 확인 중 · 지금은 이 브라우저에 저장됩니다"}
      </p>

      {openTask ? (
        <TaskDetail
          key={openTask.id}
          task={openTask}
          staff={staff}
          deptOptions={deptOptions}
          onClose={() => setOpenId(null)}
          onSave={(patch) => {
            updateTask(openTask.id, patch);
            setOpenId(null);
            onToast("업무 카드와 지시사항을 저장했습니다");
          }}
          onDelete={() => {
            deleteTask(openTask.id);
            setOpenId(null);
            onToast("업무 카드를 삭제했습니다");
          }}
          onStatus={(status) => {
            moveTask(openTask.id, status);
            onToast(`‘${columnName(status)}’ 단계로 옮겼습니다`);
          }}
        />
      ) : null}
    </div>
  );
}
