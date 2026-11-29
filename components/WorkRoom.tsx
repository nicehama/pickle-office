"use client";

import { useMemo, useState } from "react";
import { TASK_COLUMNS, Task, TaskStatus } from "@/lib/data";
import { useOffice } from "@/lib/store";
import { Avatar, Card, Chip, GhostButton, PrimaryButton, SectionHead, inputClass } from "./ui";

const PRIORITY: Record<Task["priority"], { label: string; tone: "rose" | "sand" | "plain"; dot: string }> = {
  high: { label: "긴급", tone: "rose", dot: "#C98B97" },
  normal: { label: "보통", tone: "sand", dot: "#C9A97C" },
  low: { label: "낮음", tone: "plain", dot: "#B3A99A" },
};

function nextOf(status: TaskStatus): TaskStatus {
  return status === "backlog" ? "doing" : status === "doing" ? "review" : status === "review" ? "done" : "backlog";
}

export default function WorkRoom({ onToast }: { onToast: (m: string) => void }) {
  const tasks = useOffice((s) => s.tasks);
  const staff = useOffice((s) => s.staff);
  const moveTask = useOffice((s) => s.moveTask);
  const addTask = useOffice((s) => s.addTask);
  const deleteTask = useOffice((s) => s.deleteTask);

  const [dept, setDept] = useState("전체");
  const [view, setView] = useState<"kanban" | "list">("kanban");
  const [formOpen, setFormOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [newDept, setNewDept] = useState("지휘실");
  const [assignee, setAssignee] = useState<string>("jay");
  const [due, setDue] = useState("");
  const [priority, setPriority] = useState<Task["priority"]>("normal");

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

  function submit() {
    if (!title.trim()) {
      onToast("업무 제목을 입력해 주세요");
      return;
    }
    addTask({ title: title.trim(), dept: newDept, assignee, due: due.trim(), priority });
    setTitle("");
    setDue("");
    setFormOpen(false);
    onToast("업무 카드를 대기 열에 추가했습니다");
  }

  return (
    <div>
      <SectionHead
        title="작업실"
        desc="요청 → 진행 → 검수 → 완료. 부서별 업무 흐름을 한눈에 보고 카드를 옮겨 진행합니다."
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
                      className={`group rounded-2xl border border-line/80 bg-paper p-2.5 shadow-[0_8px_20px_-18px_rgba(93,74,52,0.6)] transition hover:-translate-y-0.5 hover:shadow-office ${
                        t.status === "done" ? "opacity-70" : ""
                      }`}
                    >
                      <div className="flex items-center gap-1">
                        <Chip tone={PRIORITY[t.priority].tone}>{PRIORITY[t.priority].label}</Chip>
                        <span className="ml-auto text-[10px] text-muted">{t.due}</span>
                      </div>
                      <p className={`mt-1.5 text-[12.5px] font-bold leading-snug text-ink ${t.status === "done" ? "line-through decoration-ink/30" : ""}`}>
                        {t.title}
                      </p>
                      <div className="mt-2 flex items-center gap-1.5">
                        <Avatar id={t.assignee} size={20} />
                        <span className="min-w-0 flex-1 truncate text-[10.5px] text-muted">
                          {staff.find((s) => s.id === t.assignee)?.name ?? t.assignee} · {t.dept}
                        </span>
                        <button
                          type="button"
                          onClick={() => deleteTask(t.id)}
                          aria-label={`${t.title} 삭제`}
                          className="hidden h-6 w-6 items-center justify-center rounded-full text-[11px] text-muted/60 hover:bg-rose-50 hover:text-rose-600 group-hover:flex"
                        >
                          ✕
                        </button>
                      </div>
                      <div className="mt-2 flex gap-1">
                        <button
                          type="button"
                          onClick={() => moveTask(t.id, nextOf(t.status))}
                          className="min-h-[30px] flex-1 rounded-full bg-[#F5EEE3] text-[10.5px] font-bold text-ink/70 transition hover:bg-rose-100 hover:text-rose-700"
                        >
                          {t.status === "review" ? "완료 처리" : `${TASK_COLUMNS.find((c) => c.id === nextOf(t.status))?.name}로 →`}
                        </button>
                        {t.status !== "backlog" ? (
                          <button
                            type="button"
                            onClick={() => moveTask(t.id, "backlog")}
                            className="min-h-[30px] rounded-full bg-[#F5EEE3] px-2 text-[10.5px] font-bold text-muted transition hover:bg-white"
                            aria-label="대기로 되돌리기"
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
                    <div key={t.id} className="flex items-center gap-2 rounded-xl bg-[#FCF8F1] px-2.5 py-2">
                      <Avatar id={t.assignee} size={22} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[12.5px] font-semibold text-ink">{t.title}</p>
                        <p className="truncate text-[10.5px] text-muted">
                          {t.dept} · {staff.find((s) => s.id === t.assignee)?.name ?? t.assignee} · {t.due}
                        </p>
                      </div>
                      <select
                        value={t.status}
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
        검수 단계 카드는 대표님 확인이 필요한 업무입니다. 확인 후 ‘완료 처리’를 누르면 이번 주 완료로 집계됩니다.
      </p>
    </div>
  );
}
