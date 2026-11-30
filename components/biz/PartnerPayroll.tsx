"use client";

import { useMemo, useState } from "react";
import {
  Business,
  Partner,
  SETTLEMENT_META,
  SettlementType,
  monthLabel,
  recentMonths,
  settlementTax,
  shiftMonth,
  todayMonth,
  won,
  wonShort,
} from "@/lib/biz";
import { useBiz } from "@/lib/biz-store";
import { Card, Chip, Field, GhostButton, PrimaryButton, inputClass } from "../ui";
import { DeleteButton, Modal, MoneyInput, SampleBadge, StatTile } from "./common";

type Draft = {
  alias: string;
  businessId: string;
  branchId: string;
  settlement: SettlementType;
  memo: string;
  active: boolean;
};

export default function PartnerPayroll({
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
  const partners = useBiz((s) => s.partners);
  const payroll = useBiz((s) => s.payroll);
  const branches = useBiz((s) => s.branches);
  const addPartner = useBiz((s) => s.addPartner);
  const updatePartner = useBiz((s) => s.updatePartner);
  const deletePartner = useBiz((s) => s.deletePartner);
  const setPayroll = useBiz((s) => s.setPayroll);

  const [month, setMonth] = useState(todayMonth());
  const [settleFilter, setSettleFilter] = useState<SettlementType | "all">("all");
  const [edit, setEdit] = useState<Partner | "new" | null>(null);
  const [draft, setDraft] = useState<Draft>({
    alias: "",
    businessId: visibleIds[0] ?? "",
    branchId: "",
    settlement: "business33",
    memo: "",
    active: true,
  });

  const scoped = useMemo(
    () => partners.filter((p) => visibleIds.includes(p.businessId) && (settleFilter === "all" || p.settlement === settleFilter)),
    [partners, visibleIds, settleFilter],
  );

  const monthRows = partners.filter((p) => visibleIds.includes(p.businessId)).map((p) => ({ p, entry: payroll.find((x) => x.partnerId === p.id && x.month === month) }));
  const totalPay = monthRows.reduce((a, r) => a + (r.entry?.amount ?? 0), 0);
  const totalTax = monthRows.reduce((a, r) => a + settlementTax(r.entry?.amount ?? 0, r.p.settlement), 0);
  const unfiled = monthRows.filter((r) => r.p.active && (r.entry?.amount ?? 0) > 0 && !r.entry?.filed).length;
  const ytd = (id: string) =>
    payroll.filter((x) => x.partnerId === id && x.month.startsWith(month.slice(0, 4))).reduce((a, x) => a + x.amount, 0);

  const startEdit = (p?: Partner) => {
    if (p) {
      setEdit(p);
      setDraft({
        alias: p.alias,
        businessId: p.businessId,
        branchId: p.branchId ?? "",
        settlement: p.settlement,
        memo: p.memo ?? "",
        active: p.active,
      });
    } else {
      const bizId = visibleIds[0] ?? businesses[0]?.id ?? "";
      setEdit("new");
      setDraft({
        alias: "",
        businessId: bizId,
        branchId: branches.find((b) => b.businessId === bizId)?.id ?? "",
        settlement: "business33",
        memo: "",
        active: true,
      });
    }
  };

  const save = () => {
    if (!draft.alias.trim()) {
      onToast("기사님 별칭(이름)을 입력해 주세요");
      return;
    }
    if (!draft.businessId) {
      onToast("소속 사업체를 선택해 주세요");
      return;
    }
    const payload = {
      alias: draft.alias,
      businessId: draft.businessId,
      branchId: draft.branchId || undefined,
      settlement: draft.settlement,
      memo: draft.memo,
      active: draft.active,
    };
    if (edit === "new") {
      addPartner(payload);
      onToast("기사님을 등록했습니다 · 이 기기에만 저장됩니다");
    } else if (edit) {
      updatePartner(edit.id, payload);
      onToast("기사님 정보를 수정했습니다");
    }
    setEdit(null);
  };

  return (
    <div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <StatTile label="파트너 기사님" value={`${partners.filter((p) => visibleIds.includes(p.businessId) && p.active).length}명`} hint={`${scopeName} · 활성`} />
        <StatTile label={`${monthLabel(month)} 지급액`} value={`${wonShort(totalPay)}원`} hint={won(totalPay)} tone="sand" />
        <StatTile label="3.3% 원천세 예상" value={`${wonShort(totalTax)}원`} hint="매월 10일 신고" tone="rose" />
        <StatTile label="원천세 미신고" value={`${unfiled}건`} hint={unfiled ? "신고 여부를 확인하세요" : "이번 달 모두 처리"} tone={unfiled ? "rose" : "sage"} />
      </div>

      <Card className="mt-2 flex flex-wrap items-center gap-1.5 p-2.5">
        <span className="text-[11px] font-bold text-muted">지급 월</span>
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
        <div className="ml-1 flex flex-wrap gap-1">
          {recentMonths(12).slice(-4).map((m) => (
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
        </div>
        <button
          type="button"
          onClick={() => startEdit()}
          className="ml-auto inline-flex min-h-[32px] items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 text-[10.5px] font-bold text-rose-700"
        >
          <span aria-hidden>＋</span> 기사님 추가
        </button>
      </Card>

      <div className="mt-1.5 flex flex-wrap gap-1">
        {(["all", "business33", "daily", "employee"] as (SettlementType | "all")[]).map((s) => (
          <button
            key={s}
            type="button"
            aria-pressed={settleFilter === s}
            onClick={() => setSettleFilter(s)}
            className={`min-h-[28px] rounded-full px-2.5 text-[10px] font-bold transition ${
              settleFilter === s ? "bg-ink text-white" : "border border-line bg-white text-ink/60"
            }`}
          >
            {s === "all" ? `전체 ${partners.filter((p) => visibleIds.includes(p.businessId)).length}` : SETTLEMENT_META[s].short}
          </button>
        ))}
      </div>

      <div className="mt-2 grid grid-cols-1 gap-2 lg:grid-cols-2">
        {scoped.map((p) => {
          const biz = businesses.find((b) => b.id === p.businessId);
          const branch = branches.find((b) => b.id === p.branchId);
          const entry = payroll.find((x) => x.partnerId === p.id && x.month === month);
          const tax = settlementTax(entry?.amount ?? 0, p.settlement);
          return (
            <Card key={p.id} className="p-3">
              <div className="flex flex-wrap items-start gap-1.5">
                <span aria-hidden className="mt-0.5 text-[15px]">
                  👷
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-bold text-ink">
                    {p.alias}
                    {p.sample ? <span className="ml-1 align-middle"><SampleBadge /></span> : null}
                    {!p.active ? <span className="ml-1 text-[10px] font-semibold text-muted">(비활성)</span> : null}
                  </p>
                  <p className="mt-0.5 flex flex-wrap items-center gap-1 text-[10.5px] text-muted">
                    <Chip tone="plain">{biz?.name ?? "사업체 미지정"}</Chip>
                    <span className="truncate">{branch?.name ?? "지점 미배정"}</span>
                    <Chip tone={SETTLEMENT_META[p.settlement].tone}>{SETTLEMENT_META[p.settlement].short}</Chip>
                  </p>
                </div>
                <span className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    aria-pressed={p.active}
                    onClick={() => updatePartner(p.id, { active: !p.active })}
                    className={`min-h-[28px] rounded-full px-2 text-[10px] font-bold transition ${
                      p.active ? "bg-sage-100 text-sage-700" : "bg-[#F3EDE2] text-muted"
                    }`}
                  >
                    {p.active ? "● 활동" : "○ 비활성"}
                  </button>
                  <button
                    type="button"
                    onClick={() => startEdit(p)}
                    className="min-h-[28px] rounded-full border border-line bg-white px-2 text-[10px] font-bold text-ink/70 hover:border-rose-200"
                  >
                    편집
                  </button>
                  <DeleteButton
                    onDelete={() => {
                      deletePartner(p.id);
                      onToast("기사님과 지급 내역을 삭제했습니다");
                    }}
                  />
                </span>
              </div>

              <div className="mt-2 rounded-xl bg-[#FCF8F1] p-2">
                <div className="flex flex-wrap items-end gap-1.5">
                  <label className="block min-w-0 flex-1">
                    <span className="mb-0.5 block text-[10px] font-semibold text-muted">{monthLabel(month)} 지급액(세전)</span>
                    <MoneyInput
                      label={`${p.alias} ${monthLabel(month)} 지급액`}
                      value={entry?.amount ?? 0}
                      onChange={(n) => setPayroll(p.id, month, { amount: n })}
                    />
                  </label>
                  <button
                    type="button"
                    aria-pressed={Boolean(entry?.filed)}
                    onClick={() => {
                      setPayroll(p.id, month, { filed: !entry?.filed });
                      onToast(!entry?.filed ? "원천세 신고 완료로 표시했습니다" : "원천세 신고 표시를 해제했습니다");
                    }}
                    className={`min-h-[36px] shrink-0 rounded-xl px-2.5 text-[10.5px] font-bold transition ${
                      entry?.filed ? "bg-sage-500 text-white" : "border border-line bg-white text-ink/65 hover:border-rose-200"
                    }`}
                  >
                    {entry?.filed ? "✓ 원천세 신고완료" : "원천세 미신고"}
                  </button>
                </div>
                <p className="mt-1 flex flex-wrap items-center gap-2 text-[10px] text-muted">
                  <span>{SETTLEMENT_META[p.settlement].note}</span>
                  {tax > 0 ? <span className="font-bold text-rose-700">원천세 {won(tax)}</span> : null}
                  <span className="ml-auto">올해 누계 {won(ytd(p.id))}</span>
                </p>
              </div>

              <div className="mt-1.5 flex flex-wrap gap-1">
                {recentMonths(6).map((m) => {
                  const e = payroll.find((x) => x.partnerId === p.id && x.month === m);
                  return (
                    <span
                      key={m}
                      className={`inline-flex items-center gap-1 rounded-full px-1.5 py-[2px] text-[9.5px] font-semibold ${
                        e?.amount ? (e.filed ? "bg-sage-100 text-sage-700" : "bg-rose-50 text-rose-700") : "bg-[#F3EDE2] text-muted"
                      }`}
                      title={`${m} · ${e ? won(e.amount) : "미입력"}${e?.filed ? " · 신고완료" : ""}`}
                    >
                      {Number(m.slice(5))}월 {e?.amount ? wonShort(e.amount) : "—"}
                    </span>
                  );
                })}
              </div>

              {p.memo ? <p className="mt-1.5 line-clamp-2 text-[10px] leading-relaxed text-muted">{p.memo}</p> : null}
            </Card>
          );
        })}
      </div>

      {scoped.length === 0 ? (
        <Card className="mt-2 p-5 text-center">
          <p className="text-[12.5px] font-semibold text-ink/70">이 범위에 등록된 기사님이 없습니다.</p>
          <p className="mt-1 text-[11px] text-muted">‘기사님 추가’로 등록하면 세무 탭 인건비에 지급액이 자동 합산됩니다.</p>
        </Card>
      ) : null}

      <p className="mt-2 px-1 text-[10.5px] leading-relaxed text-muted">
        🔒 기사님 이름·지급액은 이 기기(브라우저)에만 저장됩니다. 실명 대신 별칭으로 관리할 수 있고, 연락처·주민번호 같은
        민감 정보는 입력 칸을 두지 않았습니다.
      </p>

      <Modal
        open={edit !== null}
        onClose={() => setEdit(null)}
        eyebrow="PARTNER"
        title={edit === "new" ? "파트너 기사님 추가" : "기사님 정보 편집"}
        desc="소속 사업체·배정 지점·정산 유형을 정하면 인건비와 원천세 일정이 자동으로 연결됩니다."
        footer={
          <>
            <Chip tone="plain">기기 내 저장</Chip>
            <div className="ml-auto flex gap-1.5">
              <GhostButton className="!min-h-[38px] !px-3" onClick={() => setEdit(null)}>
                취소
              </GhostButton>
              <PrimaryButton className="!min-h-[38px] !px-3" onClick={save}>
                저장
              </PrimaryButton>
            </div>
          </>
        }
      >
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Field label="별칭 / 이름 *" hint="실명 대신 별칭으로 관리해도 됩니다. 입력값은 이 기기에만 저장됩니다.">
              <input
                className={`${inputClass} !py-2`}
                value={draft.alias}
                maxLength={30}
                placeholder="예: 기사 A"
                onChange={(e) => setDraft({ ...draft, alias: e.target.value })}
              />
            </Field>
          </div>
          <Field label="소속 사업체 *">
            <select
              className={`${inputClass} !py-2`}
              value={draft.businessId}
              onChange={(e) => {
                const businessId = e.target.value;
                setDraft({
                  ...draft,
                  businessId,
                  branchId: branches.find((b) => b.businessId === businessId)?.id ?? "",
                });
              }}
              aria-label="소속 사업체"
            >
              {businesses.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="배정 지점">
            <select
              className={`${inputClass} !py-2`}
              value={draft.branchId}
              onChange={(e) => setDraft({ ...draft, branchId: e.target.value })}
              aria-label="배정 지점"
            >
              <option value="">미배정</option>
              {branches
                .filter((b) => b.businessId === draft.businessId)
                .map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
            </select>
          </Field>
          <Field label="정산 유형 *">
            <select
              className={`${inputClass} !py-2`}
              value={draft.settlement}
              onChange={(e) => setDraft({ ...draft, settlement: e.target.value as SettlementType })}
              aria-label="정산 유형"
            >
              {Object.entries(SETTLEMENT_META).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.label}
                </option>
              ))}
            </select>
          </Field>
          <div className="flex items-end pb-1">
            <label className="flex items-center gap-2 text-[12px] font-semibold text-ink/75">
              <input
                type="checkbox"
                className="h-4 w-4 accent-[#8FAE85]"
                checked={draft.active}
                onChange={(e) => setDraft({ ...draft, active: e.target.checked })}
              />
              활동 중
            </label>
          </div>
          <div className="sm:col-span-2 rounded-xl bg-[#FCF8F1] px-2.5 py-2 text-[10.5px] leading-relaxed text-muted">
            {SETTLEMENT_META[draft.settlement].note}
          </div>
          <div className="sm:col-span-2">
            <Field label="메모">
              <input
                className={`${inputClass} !py-2`}
                value={draft.memo}
                maxLength={300}
                placeholder="담당 구역·정산일 등"
                onChange={(e) => setDraft({ ...draft, memo: e.target.value })}
              />
            </Field>
          </div>
        </div>
      </Modal>
    </div>
  );
}
