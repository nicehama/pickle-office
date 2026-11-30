"use client";

import { useMemo, useState } from "react";
import {
  Business,
  Owner,
  TAX_CHECK_GROUPS,
  TAX_TYPE_META,
  TaxCheckGroup,
  TaxEvent,
  buildTaxEvents,
  buildTaxReport,
  dday,
  ddayLabel,
  monthLabel,
  recentMonths,
  settlementTax,
  shiftMonth,
  todayISO,
  todayMonth,
  won,
  wonShort,
} from "@/lib/biz";
import { useBiz } from "@/lib/biz-store";
import { copyText } from "@/lib/clipboard";
import { Avatar, Card, Chip, Field, GhostButton, PrimaryButton, inputClass } from "../ui";
import { DeleteButton, Modal, MoneyInput, StatTile, targetInScope } from "./common";

const EVENT_TYPES = Object.keys(TAX_TYPE_META) as (keyof typeof TAX_TYPE_META)[];

/* ────────────────────────── 세무 전담 AI ────────────────────────── */

function TaxAiCard({
  scopeName,
  onToast,
  month,
  summary,
}: {
  scopeName: string;
  onToast: (m: string) => void;
  month: string;
  summary: string;
}) {
  return (
    <Card className="p-3">
      <div className="flex items-start gap-2.5">
        <Avatar id="jay" size={42} ring />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <p className="text-[14px] font-bold text-ink">제이 (팀장)</p>
            <span className="inline-flex items-center gap-1 rounded-full bg-sky-100 px-2 py-[2px] text-[10px] font-bold text-sky-600">
              🧾 세무 전담 AI
            </span>
            <Chip tone="sage">AI</Chip>
          </div>
          <p className="mt-1 text-[11.5px] leading-relaxed text-muted">
            비서현황에서 세무 전담 AI로 지정된 팀장입니다. 세무·절세·매입매출·인건비를 직접 챙기며, 세무 일정·절세
            체크리스트·매입매출 요약을 모아 신고 전 점검과 보고를 맡습니다. 급여·원천세처럼 대표님 확인이 필요한 결정은
            대표실로 올립니다.
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={async () => {
                const ok = await copyText(
                  `[제이 팀장 · 세무 전담 AI 업무 요청]\n범위: ${scopeName}\n기간: ${monthLabel(month)}\n\n${summary}\n\n위 요약을 기준으로 신고 일정·준비 서류·절세 체크리스트를 점검하고, 대표님 확인이 필요한 항목을 정리해 주세요.`,
                );
                onToast(ok ? "제이 팀장에게 보낼 세무 점검 요청을 복사했습니다" : "복사하지 못했습니다 · 브라우저 클립보드 권한을 확인해 주세요");
              }}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full bg-ink px-3 text-[11px] font-bold text-white transition hover:bg-ink/90"
            >
              <span aria-hidden>📋</span> 세무 점검 요청 복사
            </button>
            <span className="inline-flex min-h-[34px] items-center rounded-full border border-line bg-white px-2.5 text-[10.5px] font-semibold text-muted">
              원천세 신고일 · 매월 10일
            </span>
          </div>
        </div>
      </div>
    </Card>
  );
}

/* ────────────────────────── 세무 일정 캘린더 ────────────────────────── */

function TaxCalendar({
  businesses,
  visibleIds,
  onToast,
}: {
  businesses: Business[];
  visibleIds: string[];
  onToast: (m: string) => void;
}) {
  const partners = useBiz((s) => s.partners);
  const filings = useBiz((s) => s.filings);
  const setFiling = useBiz((s) => s.setFiling);

  const now = todayISO();
  const [year, setYear] = useState(Number(now.slice(0, 4)));
  const [month, setMonth] = useState(Number(now.slice(5, 7)));
  const [typeFilter, setTypeFilter] = useState<TaxEvent["type"] | "all">("all");

  const scopedBusinesses = useMemo(() => businesses.filter((b) => visibleIds.includes(b.id)), [businesses, visibleIds]);
  const events = useMemo(
    () => buildTaxEvents(scopedBusinesses, partners.filter((p) => visibleIds.includes(p.businessId)), year),
    [scopedBusinesses, partners, visibleIds, year],
  );

  const byMonth = useMemo(() => {
    const map = new Map<number, TaxEvent[]>();
    events.forEach((e) => {
      const m = Number(e.date.slice(5, 7));
      map.set(m, [...(map.get(m) ?? []), e]);
    });
    return map;
  }, [events]);

  const monthEvents = (byMonth.get(month) ?? []).filter((e) => typeFilter === "all" || e.type === typeFilter);

  const nextEvents = useMemo(
    () => events.filter((e) => dday(e.date) >= 0 && !filings[e.key]?.done).slice(0, 4),
    [events, filings],
  );

  const doneCount = (list: TaxEvent[]) => list.filter((e) => filings[e.key]?.done).length;

  return (
    <Card className="p-3">
      <div className="flex flex-wrap items-center gap-1.5">
        <h3 className="text-[14px] font-bold text-ink">세무 일정 캘린더</h3>
        <span className="text-[10.5px] text-muted">부가세·법인세·종합소득세·원천세·학원 신고</span>
        <div className="ml-auto flex items-center gap-1">
          <button
            type="button"
            aria-label="이전 해"
            onClick={() => setYear((y) => y - 1)}
            className="h-8 w-8 rounded-full border border-line bg-white text-[12px] text-ink/70 hover:border-rose-200"
          >
            ‹
          </button>
          <span className="min-w-[52px] text-center text-[12px] font-bold text-ink">{year}년</span>
          <button
            type="button"
            aria-label="다음 해"
            onClick={() => setYear((y) => y + 1)}
            className="h-8 w-8 rounded-full border border-line bg-white text-[12px] text-ink/70 hover:border-rose-200"
          >
            ›
          </button>
        </div>
      </div>

      <div className="mt-2 grid grid-cols-4 gap-1 sm:grid-cols-6">
        {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => {
          const list = byMonth.get(m) ?? [];
          const active = month === m;
          const isNow = year === Number(now.slice(0, 4)) && m === Number(now.slice(5, 7));
          return (
            <button
              key={m}
              type="button"
              aria-pressed={active}
              onClick={() => setMonth(m)}
              className={`relative min-h-[46px] rounded-xl border px-1 py-1 text-center transition ${
                active
                  ? "border-rose-300 bg-rose-50 shadow-pin"
                  : isNow
                    ? "border-sand-300 bg-sand-100/60"
                    : "border-line bg-white hover:border-rose-200"
              }`}
            >
              <span className={`block text-[11px] font-bold ${active ? "text-rose-700" : "text-ink/75"}`}>{m}월</span>
              <span className="mt-0.5 flex items-center justify-center gap-0.5">
                {list.slice(0, 3).map((e, idx) => (
                  <span
                    key={idx}
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ background: filings[e.key]?.done ? "#C3D5BB" : TAX_TYPE_META[e.type].color }}
                  />
                ))}
                {list.length === 0 ? <span className="text-[9px] text-muted/60">—</span> : null}
              </span>
              {list.length ? (
                <span className="absolute right-1 top-1 text-[8.5px] font-bold text-muted">
                  {doneCount(list)}/{list.length}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      <div className="mt-2 flex flex-wrap gap-1">
        <button
          type="button"
          aria-pressed={typeFilter === "all"}
          onClick={() => setTypeFilter("all")}
          className={`min-h-[28px] rounded-full px-2 text-[10px] font-bold transition ${
            typeFilter === "all" ? "bg-ink text-white" : "border border-line bg-white text-ink/60"
          }`}
        >
          전체
        </button>
        {EVENT_TYPES.map((t) => (
          <button
            key={t}
            type="button"
            aria-pressed={typeFilter === t}
            onClick={() => setTypeFilter(t)}
            className={`min-h-[28px] rounded-full px-2 text-[10px] font-bold transition ${
              typeFilter === t ? "text-white" : "border border-line bg-white text-ink/60"
            }`}
            style={typeFilter === t ? { background: TAX_TYPE_META[t].color } : undefined}
          >
            {TAX_TYPE_META[t].icon} {TAX_TYPE_META[t].label}
          </button>
        ))}
      </div>

      <div className="mt-2 space-y-1.5">
        {monthEvents.map((e) => {
          const biz = businesses.find((b) => b.id === e.businessId);
          const done = Boolean(filings[e.key]?.done);
          const dd = dday(e.date);
          return (
            <div
              key={e.key}
              className={`rounded-xl border p-2 transition ${
                done ? "border-sage-300 bg-sage-100/40" : "border-line bg-white"
              }`}
            >
              <div className="flex items-start gap-2">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={done}
                  aria-label={`${e.title} ${biz?.name ?? ""} 신고 완료`}
                  onClick={() => {
                    setFiling(e.key, !done);
                    onToast(!done ? "신고 완료로 표시했습니다" : "신고 완료 표시를 해제했습니다");
                  }}
                  className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border text-[12px] font-bold transition ${
                    done ? "border-sage-500 bg-sage-500 text-white" : "border-line bg-white text-transparent hover:border-sage-300"
                  }`}
                >
                  ✓
                </button>
                <div className="min-w-0 flex-1">
                  <p className={`text-[12px] font-bold leading-snug ${done ? "text-ink/50 line-through" : "text-ink"}`}>
                    {e.date.slice(5).replace("-", "/")} · {e.title}
                  </p>
                  <p className="mt-0.5 flex flex-wrap items-center gap-1 text-[10.5px] text-muted">
                    <span
                      className="inline-flex items-center gap-1 rounded-full px-1.5 py-[1px] font-bold text-white"
                      style={{ background: TAX_TYPE_META[e.type].color }}
                    >
                      {TAX_TYPE_META[e.type].label}
                    </span>
                    <span className="truncate font-semibold text-ink/70">{biz?.name ?? "사업체"}</span>
                    {!done && dd >= 0 && dd <= 14 ? (
                      <span className="rounded-full bg-rose-100 px-1.5 py-[1px] text-[9.5px] font-bold text-rose-700">
                        {ddayLabel(e.date)}
                      </span>
                    ) : null}
                  </p>
                  <p className="mt-0.5 text-[10px] leading-relaxed text-muted/90">{e.detail}</p>
                </div>
              </div>
            </div>
          );
        })}
        {monthEvents.length === 0 ? (
          <p className="rounded-xl bg-[#FCF8F1] p-3 text-center text-[11.5px] text-muted">
            이 달에는 해당 범위의 신고 일정이 없습니다.
          </p>
        ) : null}
      </div>

      {nextEvents.length ? (
        <div className="mt-2 rounded-xl bg-[#FCF8F1] p-2">
          <p className="text-[10.5px] font-bold text-ink/70">다가오는 신고</p>
          <ul className="mt-1 space-y-0.5">
            {nextEvents.map((e) => (
              <li key={e.key} className="flex items-center gap-1.5 text-[10.5px] text-muted">
                <span className="font-bold text-ink/80">{ddayLabel(e.date)}</span>
                <span className="truncate">
                  {e.date.slice(5).replace("-", "/")} {e.title} · {businesses.find((b) => b.id === e.businessId)?.name}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <p className="mt-2 text-[10px] leading-relaxed text-muted">
        ※ 신고 기한이 공휴일이면 다음 영업일로 밀립니다. 원천세 일정은 기사님·직원을 등록한 사업체에만 표시됩니다.
      </p>
    </Card>
  );
}

/* ────────────────────────── 절세·과세 체크리스트 ────────────────────────── */

function TaxChecklist({
  businesses,
  owners,
  visibleIds,
  onToast,
}: {
  businesses: Business[];
  owners: Owner[];
  visibleIds: string[];
  onToast: (m: string) => void;
}) {
  const checks = useBiz((s) => s.taxChecks);
  const toggle = useBiz((s) => s.toggleTaxCheck);
  const update = useBiz((s) => s.updateTaxCheck);
  const add = useBiz((s) => s.addTaxCheck);
  const remove = useBiz((s) => s.deleteTaxCheck);

  const [group, setGroup] = useState<TaxCheckGroup | "all">("all");
  const [memoOpen, setMemoOpen] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [draft, setDraft] = useState({ group: "combined" as TaxCheckGroup, title: "", detail: "", target: "all", memo: "" });

  const scoped = useMemo(
    () => checks.filter((c) => targetInScope(c.target, visibleIds, businesses, owners)),
    [checks, visibleIds, businesses, owners],
  );
  const list = scoped.filter((c) => group === "all" || c.group === group);
  const done = scoped.filter((c) => c.done).length;
  const pct = scoped.length ? Math.round((done / scoped.length) * 100) : 0;

  return (
    <Card className="p-3">
      <div className="flex flex-wrap items-center gap-1.5">
        <h3 className="text-[14px] font-bold text-ink">사업체별 절세·과세 구분 체크리스트</h3>
        <span className="text-[10.5px] text-muted">
          완료 {done}/{scoped.length}
        </span>
        <button
          type="button"
          onClick={() => setAddOpen(true)}
          className="ml-auto inline-flex min-h-[30px] items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 text-[10.5px] font-bold text-rose-700"
        >
          <span aria-hidden>＋</span> 항목 추가
        </button>
      </div>

      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#F1E8DA]">
        <div className="h-full rounded-full bg-gradient-to-r from-sage-300 to-sage-500 transition-all" style={{ width: `${pct}%` }} />
      </div>

      <div className="mt-2 flex flex-wrap gap-1">
        <button
          type="button"
          aria-pressed={group === "all"}
          onClick={() => setGroup("all")}
          className={`min-h-[28px] rounded-full px-2 text-[10px] font-bold transition ${
            group === "all" ? "bg-ink text-white" : "border border-line bg-white text-ink/60"
          }`}
        >
          전체
        </button>
        {(Object.keys(TAX_CHECK_GROUPS) as TaxCheckGroup[]).map((g) => {
          const total = scoped.filter((c) => c.group === g).length;
          return (
            <button
              key={g}
              type="button"
              aria-pressed={group === g}
              onClick={() => setGroup(g)}
              className={`min-h-[28px] rounded-full px-2 text-[10px] font-bold transition ${
                group === g ? "bg-sand-500 text-white" : "border border-line bg-white text-ink/60"
              }`}
            >
              {TAX_CHECK_GROUPS[g].icon} {TAX_CHECK_GROUPS[g].label} {total ? `(${total})` : ""}
            </button>
          );
        })}
      </div>

      {group !== "all" ? (
        <p className="mt-1.5 rounded-xl bg-[#FCF8F1] px-2.5 py-1.5 text-[10.5px] leading-relaxed text-muted">
          {TAX_CHECK_GROUPS[group as TaxCheckGroup].desc}
        </p>
      ) : null}

      <div className="mt-2 space-y-1.5">
        {list.map((c) => {
          const targetBiz = businesses.find((b) => b.id === c.target);
          const targetOwner = owners.find((o) => o.id === c.target);
          return (
            <div key={c.id} className={`rounded-xl border p-2 ${c.done ? "border-sage-300 bg-sage-100/40" : "border-line bg-white"}`}>
              <div className="flex items-start gap-2">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={c.done}
                  aria-label={`${c.title} 완료`}
                  onClick={() => toggle(c.id)}
                  className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border text-[12px] font-bold transition ${
                    c.done ? "border-sage-500 bg-sage-500 text-white" : "border-line bg-white text-transparent hover:border-sage-300"
                  }`}
                >
                  ✓
                </button>
                <div className="min-w-0 flex-1">
                  <p className={`text-[12px] font-bold leading-snug ${c.done ? "text-ink/50 line-through" : "text-ink"}`}>
                    {c.title}
                  </p>
                  <p className="mt-0.5 flex flex-wrap items-center gap-1 text-[10px] text-muted">
                    <span className="rounded-full bg-[#F3EDE2] px-1.5 py-[1px] font-bold text-[#8A6A3A]">
                      {TAX_CHECK_GROUPS[c.group].label}
                    </span>
                    <span className="truncate">{targetBiz?.name ?? (targetOwner ? `${targetOwner.name} 명의` : "전체")}</span>
                  </p>
                  {c.detail ? <p className="mt-0.5 text-[10px] leading-relaxed text-muted/90">{c.detail}</p> : null}
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <button
                    type="button"
                    onClick={() => setMemoOpen(memoOpen === c.id ? null : c.id)}
                    aria-expanded={memoOpen === c.id}
                    className="min-h-[28px] rounded-full border border-line bg-white px-2 text-[10px] font-bold text-ink/70 hover:border-rose-200"
                  >
                    메모{c.memo ? " ●" : ""}
                  </button>
                  {c.custom ? <DeleteButton label="삭제" onDelete={() => remove(c.id)} /> : null}
                </div>
              </div>
              {memoOpen === c.id ? (
                <textarea
                  className="mt-2 w-full resize-y rounded-lg border border-line bg-white p-2 text-[11.5px] leading-relaxed text-ink outline-none focus:border-rose-300"
                  rows={2}
                  maxLength={300}
                  aria-label={`${c.title} 메모`}
                  placeholder="진행 상황·증빙 보관 위치 등 (이 기기에만 저장)"
                  value={c.memo ?? ""}
                  onChange={(e) => update(c.id, { memo: e.target.value })}
                />
              ) : null}
            </div>
          );
        })}
      </div>

      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="절세 체크 항목 추가"
        eyebrow="TAX CHECK"
        desc="우리 사업 구조에 맞는 점검 항목을 직접 추가합니다."
        footer={
          <>
            <Chip tone="plain">기기 내 저장</Chip>
            <div className="ml-auto flex gap-1.5">
              <GhostButton className="!min-h-[38px] !px-3" onClick={() => setAddOpen(false)}>
                취소
              </GhostButton>
              <PrimaryButton
                className="!min-h-[38px] !px-3"
                onClick={() => {
                  if (!draft.title.trim()) {
                    onToast("체크 항목 이름을 입력해 주세요");
                    return;
                  }
                  add({ ...draft, done: false });
                  setAddOpen(false);
                  setDraft({ group: "combined", title: "", detail: "", target: "all", memo: "" });
                  onToast("체크 항목을 추가했습니다");
                }}
              >
                추가
              </PrimaryButton>
            </div>
          </>
        }
      >
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Field label="항목 이름 *">
              <input
                className={`${inputClass} !py-2`}
                value={draft.title}
                maxLength={120}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                placeholder="예: 대표이사 급여 적정선 검토"
              />
            </Field>
          </div>
          <Field label="구분">
            <select
              className={`${inputClass} !py-2`}
              value={draft.group}
              onChange={(e) => setDraft({ ...draft, group: e.target.value as TaxCheckGroup })}
              aria-label="구분"
            >
              {(Object.keys(TAX_CHECK_GROUPS) as TaxCheckGroup[]).map((g) => (
                <option key={g} value={g}>
                  {TAX_CHECK_GROUPS[g].label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="관련 사업체">
            <select
              className={`${inputClass} !py-2`}
              value={draft.target}
              onChange={(e) => setDraft({ ...draft, target: e.target.value })}
              aria-label="관련 사업체"
            >
              <option value="all">전체</option>
              {businesses.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </Field>
          <div className="sm:col-span-2">
            <Field label="설명">
              <textarea
                className="w-full resize-y rounded-2xl border border-line bg-white p-2.5 text-[13px] leading-relaxed text-ink outline-none focus:border-rose-300 focus:ring-4 focus:ring-rose-100"
                rows={2}
                maxLength={400}
                value={draft.detail}
                onChange={(e) => setDraft({ ...draft, detail: e.target.value })}
                placeholder="왜 챙겨야 하는지, 확인할 서류"
              />
            </Field>
          </div>
        </div>
      </Modal>
    </Card>
  );
}

/* ────────────────────────── 매입·매출·인건비 월간 집계 ────────────────────────── */

function MonthlySummary({
  businesses,
  visibleIds,
  scopeName,
  onToast,
}: {
  businesses: Business[];
  visibleIds: string[];
  scopeName: string;
  onToast: (m: string) => void;
}) {
  const monthly = useBiz((s) => s.monthly);
  const partners = useBiz((s) => s.partners);
  const payroll = useBiz((s) => s.payroll);
  const setMonthly = useBiz((s) => s.setMonthly);

  const [month, setMonth] = useState(todayMonth());
  const months = recentMonths(12);

  const scoped = businesses.filter((b) => visibleIds.includes(b.id));

  const rows = scoped.map((b) => {
    const rec = monthly.find((m) => m.businessId === b.id && m.month === month);
    const bizPartners = partners.filter((p) => p.businessId === b.id && p.active);
    const autoLabor = payroll
      .filter((p) => p.month === month && bizPartners.some((bp) => bp.id === p.partnerId))
      .reduce((a, p) => a + p.amount, 0);
    const labor = autoLabor + (rec?.laborManual ?? 0);
    const revenue = rec?.revenue ?? 0;
    const purchase = rec?.purchase ?? 0;
    return {
      biz: b,
      rec,
      revenue,
      purchase,
      autoLabor,
      labor,
      profit: revenue - purchase - labor,
    };
  });

  const totals = rows.reduce(
    (a, r) => ({ revenue: a.revenue + r.revenue, purchase: a.purchase + r.purchase, labor: a.labor + r.labor, profit: a.profit + r.profit }),
    { revenue: 0, purchase: 0, labor: 0, profit: 0 },
  );

  const withholding = payroll
    .filter((p) => p.month === month && scoped.some((b) => partners.some((pt) => pt.id === p.partnerId && pt.businessId === b.id && pt.settlement === "business33")))
    .reduce((a, p) => {
      const partner = partners.find((pt) => pt.id === p.partnerId);
      return a + (partner ? settlementTax(p.amount, partner.settlement) : 0);
    }, 0);

  const unfiled = payroll.filter(
    (p) => p.month === month && scoped.some((b) => partners.some((pt) => pt.id === p.partnerId && pt.businessId === b.id)) && !p.filed,
  ).length;

  const report = buildTaxReport({
    scopeLabel: scopeName,
    month,
    rows: rows.map((r) => ({ name: r.biz.name, revenue: r.revenue, purchase: r.purchase, labor: r.labor, payable: r.profit })),
    withholding,
  });

  return (
    <Card className="p-3">
      <div className="flex flex-wrap items-center gap-1.5">
        <h3 className="text-[14px] font-bold text-ink">매입·매출·인건비 월간 집계</h3>
        <span className="text-[10.5px] text-muted">{scopeName}</span>
        <div className="ml-auto flex items-center gap-1">
          <button
            type="button"
            aria-label="이전 달"
            onClick={() => setMonth((m) => shiftMonth(m, -1))}
            className="h-8 w-8 rounded-full border border-line bg-white text-[12px] text-ink/70 hover:border-rose-200"
          >
            ‹
          </button>
          <span className="min-w-[84px] text-center text-[12px] font-bold text-ink">{monthLabel(month)}</span>
          <button
            type="button"
            aria-label="다음 달"
            onClick={() => setMonth((m) => shiftMonth(m, 1))}
            className="h-8 w-8 rounded-full border border-line bg-white text-[12px] text-ink/70 hover:border-rose-200"
          >
            ›
          </button>
        </div>
      </div>

      <div className="mt-1.5 flex flex-wrap gap-1">
        {months.slice(-4).map((m) => (
          <button
            key={m}
            type="button"
            aria-pressed={month === m}
            onClick={() => setMonth(m)}
            className={`min-h-[26px] rounded-full px-2 text-[10px] font-bold transition ${
              month === m ? "bg-ink text-white" : "border border-line bg-white text-ink/60"
            }`}
          >
            {Number(m.slice(5))}월
          </button>
        ))}
        <button
          type="button"
          onClick={() => setMonth(todayMonth())}
          className="min-h-[26px] rounded-full border border-sand-300 bg-sand-100/70 px-2 text-[10px] font-bold text-[#8A6A3A]"
        >
          이번 달
        </button>
      </div>

      <div className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
        <StatTile label="매출" value={`${wonShort(totals.revenue)}원`} hint={`합계 ${won(totals.revenue)}`} />
        <StatTile label="매입" value={`${wonShort(totals.purchase)}원`} hint={`합계 ${won(totals.purchase)}`} />
        <StatTile label="인건비" value={`${wonShort(totals.labor)}원`} hint={`기사님 지급 자동 포함`} tone="sand" />
        <StatTile
          label="영업이익"
          value={`${wonShort(totals.profit)}원`}
          hint="매출 − 매입 − 인건비"
          tone={totals.profit >= 0 ? "sage" : "rose"}
        />
      </div>

      <div className="mt-2 space-y-2">
        {rows.map((r) => (
          <div key={r.biz.id} className="rounded-xl border border-line bg-white p-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span aria-hidden className="h-2.5 w-2.5 rounded-full" style={{ background: r.biz.color }} />
              <span className="text-[12px] font-bold text-ink">{r.biz.name}</span>
              <Chip tone="plain">매출-매입-인건비 {wonShort(r.profit)}</Chip>
              {r.autoLabor > 0 ? <Chip tone="sage">기사님 지급 {wonShort(r.autoLabor)} 자동</Chip> : null}
            </div>
            <div className="mt-1.5 grid grid-cols-3 gap-1.5">
              <label className="block min-w-0">
                <span className="mb-0.5 block text-[10px] font-semibold text-muted">매출(공급가액)</span>
                <MoneyInput
                  label={`${r.biz.name} 매출`}
                  value={r.revenue}
                  onChange={(n) => setMonthly(r.biz.id, month, { revenue: n })}
                />
              </label>
              <label className="block min-w-0">
                <span className="mb-0.5 block text-[10px] font-semibold text-muted">매입</span>
                <MoneyInput
                  label={`${r.biz.name} 매입`}
                  value={r.purchase}
                  onChange={(n) => setMonthly(r.biz.id, month, { purchase: n })}
                />
              </label>
              <label className="block min-w-0">
                <span className="mb-0.5 block text-[10px] font-semibold text-muted">기타 인건비</span>
                <MoneyInput
                  label={`${r.biz.name} 기타 인건비`}
                  value={r.rec?.laborManual ?? 0}
                  onChange={(n) => setMonthly(r.biz.id, month, { laborManual: n })}
                />
              </label>
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[10px] text-muted">
              <span>인건비 합계 <b className="text-ink/80">{won(r.labor)}</b></span>
              <span>· 영업이익 <b className={r.profit >= 0 ? "text-sage-700" : "text-rose-700"}>{won(r.profit)}</b></span>
              <input
                className="ml-auto min-h-[30px] w-full min-w-0 rounded-lg border border-line bg-[#FCF8F1] px-2 text-[11px] text-ink outline-none focus:border-rose-300 sm:w-[46%]"
                placeholder="메모 (이 기기에만 저장)"
                aria-label={`${r.biz.name} 월간 메모`}
                maxLength={200}
                value={r.rec?.memo ?? ""}
                onChange={(e) => setMonthly(r.biz.id, month, { memo: e.target.value })}
              />
            </div>
          </div>
        ))}
        {rows.length === 0 ? (
          <p className="rounded-xl bg-[#FCF8F1] p-3 text-center text-[11.5px] text-muted">범위에 사업체가 없습니다.</p>
        ) : null}
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-1.5 rounded-xl bg-[#FCF8F1] p-2.5">
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-bold text-ink/80">세무 보고 카드</p>
          <p className="text-[10px] leading-relaxed text-muted">
            3.3% 원천세 예상 {won(withholding)} · 원천세 미신고 {unfiled}건
          </p>
        </div>
        <button
          type="button"
          onClick={async () => {
            const ok = await copyText(report);
            onToast(ok ? "세무 보고용 요약을 복사했습니다" : "복사하지 못했습니다 · 브라우저 클립보드 권한을 확인해 주세요");
          }}
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-ink px-3 text-[11px] font-bold text-white transition hover:bg-ink/90"
        >
          <span aria-hidden>📋</span> 세무 보고용 요약 복사
        </button>
      </div>

      <p className="mt-2 text-[10px] leading-relaxed text-muted">
        ※ 기사님·직원 지급액은 &apos;기사님 &amp; 인건비&apos; 섹션에서 입력하면 이 표의 인건비에 자동으로 합산됩니다. 입력값은 이 기기에만
        저장됩니다.
      </p>
    </Card>
  );
}

/* ────────────────────────── 세무 탭 전체 ────────────────────────── */

export default function TaxCenter({
  businesses,
  owners,
  visibleIds,
  scopeName,
  onToast,
}: {
  businesses: Business[];
  owners: Owner[];
  visibleIds: string[];
  scopeName: string;
  onToast: (m: string) => void;
}) {
  const month = todayMonth();
  const monthly = useBiz((s) => s.monthly);
  const partners = useBiz((s) => s.partners);
  const payroll = useBiz((s) => s.payroll);

  const summary = useMemo(() => {
    const rows = businesses
      .filter((b) => visibleIds.includes(b.id))
      .map((b) => {
        const rec = monthly.find((m) => m.businessId === b.id && m.month === month);
        const auto = payroll
          .filter((p) => p.month === month && partners.some((pt) => pt.id === p.partnerId && pt.businessId === b.id && pt.active))
          .reduce((a, p) => a + p.amount, 0);
        return { name: b.name, revenue: rec?.revenue ?? 0, purchase: rec?.purchase ?? 0, labor: auto + (rec?.laborManual ?? 0), payable: 0 };
      })
      .map((r) => ({ ...r, payable: r.revenue - r.purchase - r.labor }));
    const withholding = payroll
      .filter(
        (p) =>
          p.month === month &&
          partners.some((pt) => pt.id === p.partnerId && pt.settlement === "business33" && visibleIds.includes(pt.businessId)),
      )
      .reduce((a, p) => a + settlementTax(p.amount, "business33"), 0);
    return buildTaxReport({ scopeLabel: scopeName, month, rows, withholding });
  }, [businesses, visibleIds, monthly, partners, payroll, month, scopeName]);

  return (
    <div className="space-y-2">
      <TaxAiCard scopeName={scopeName} onToast={onToast} month={month} summary={summary} />
      <TaxCalendar businesses={businesses} visibleIds={visibleIds} onToast={onToast} />
      <TaxChecklist businesses={businesses} owners={owners} visibleIds={visibleIds} onToast={onToast} />
      <MonthlySummary businesses={businesses} visibleIds={visibleIds} scopeName={scopeName} onToast={onToast} />
    </div>
  );
}
