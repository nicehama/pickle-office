"use client";

import { useMemo, useState } from "react";
import { Branch, Business, monthLabel, recentMonths, shiftMonth, todayMonth, won, wonShort } from "@/lib/biz";
import { useBiz } from "@/lib/biz-store";
import { Card, Chip, Field, GhostButton, PrimaryButton, inputClass } from "../ui";
import { DeleteButton, Modal, MoneyInput, SampleBadge, StatTile } from "./common";

type Draft = {
  name: string;
  businessId: string;
  manager: string;
  region: string;
  memo: string;
  active: boolean;
};

export default function BranchManager({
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
  const branches = useBiz((s) => s.branches);
  const perf = useBiz((s) => s.branchPerf);
  const partners = useBiz((s) => s.partners);
  const addBranch = useBiz((s) => s.addBranch);
  const updateBranch = useBiz((s) => s.updateBranch);
  const deleteBranch = useBiz((s) => s.deleteBranch);
  const setBranchPerf = useBiz((s) => s.setBranchPerf);

  const [month, setMonth] = useState(todayMonth());
  const [edit, setEdit] = useState<Branch | "new" | null>(null);
  const [draft, setDraft] = useState<Draft>({
    name: "",
    businessId: visibleIds[0] ?? "",
    manager: "",
    region: "",
    memo: "",
    active: true,
  });
  const [memoOpen, setMemoOpen] = useState<string | null>(null);

  const scoped = useMemo(() => branches.filter((b) => visibleIds.includes(b.businessId)), [branches, visibleIds]);
  const monthPerf = (id: string) => perf.find((p) => p.branchId === id && p.month === month);
  const totals = scoped.reduce(
    (a, b) => {
      const p = monthPerf(b.id);
      return { jobs: a.jobs + (p?.jobs ?? 0), revenue: a.revenue + (p?.revenue ?? 0) };
    },
    { jobs: 0, revenue: 0 },
  );
  const activeCount = scoped.filter((b) => b.active).length;

  const startEdit = (b?: Branch) => {
    if (b) {
      setEdit(b);
      setDraft({
        name: b.name,
        businessId: b.businessId,
        manager: b.manager,
        region: b.region ?? "",
        memo: b.memo ?? "",
        active: b.active,
      });
    } else {
      setEdit("new");
      setDraft({
        name: "",
        businessId: visibleIds[0] ?? businesses[0]?.id ?? "",
        manager: "",
        region: "",
        memo: "",
        active: true,
      });
    }
  };

  const save = () => {
    if (!draft.name.trim()) {
      onToast("지점 이름을 입력해 주세요");
      return;
    }
    if (!draft.businessId) {
      onToast("소속 사업체를 선택해 주세요");
      return;
    }
    if (edit === "new") {
      addBranch(draft);
      onToast("지점을 추가했습니다 · 이 기기에만 저장됩니다");
    } else if (edit) {
      updateBranch(edit.id, draft);
      onToast("지점 정보를 수정했습니다");
    }
    setEdit(null);
  };

  return (
    <div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <StatTile label="지점" value={`${scoped.length}곳`} hint={`${scopeName} · 운영 ${activeCount}곳`} />
        <StatTile label={`${monthLabel(month)} 실적`} value={`${totals.jobs}건`} hint="지점 입력 합계" tone="sand" />
        <StatTile label="월 매출" value={`${wonShort(totals.revenue)}원`} hint={won(totals.revenue)} tone="sage" />
        <StatTile
          label="배정 기사님"
          value={`${partners.filter((p) => p.active && scoped.some((b) => b.id === p.branchId)).length}명`}
          hint="지점 배정 기준"
        />
      </div>

      <Card className="mt-2 flex flex-wrap items-center gap-1.5 p-2.5">
        <span className="text-[11px] font-bold text-muted">실적 월</span>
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
          <span aria-hidden>＋</span> 지점 추가
        </button>
      </Card>

      <div className="mt-2 grid grid-cols-1 gap-2 lg:grid-cols-2">
        {scoped.map((b) => {
          const biz = businesses.find((x) => x.id === b.businessId);
          const p = monthPerf(b.id);
          const assigned = partners.filter((pt) => pt.branchId === b.id && pt.active).length;
          return (
            <Card key={b.id} className="p-3">
              <div className="flex flex-wrap items-start gap-1.5">
                <span aria-hidden className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: biz?.color ?? "#C9A97C" }} />
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-bold text-ink">
                    {b.name}
                    {b.sample ? <span className="ml-1 align-middle"><SampleBadge /></span> : null}
                  </p>
                  <p className="mt-0.5 flex flex-wrap items-center gap-1 text-[10.5px] text-muted">
                    <Chip tone="plain">{biz?.name ?? "사업체 미지정"}</Chip>
                    <span>담당 {b.manager}</span>
                    {b.region ? <span>· {b.region}</span> : null}
                    <span>· 기사 {assigned}명</span>
                  </p>
                </div>
                <span className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    aria-pressed={b.active}
                    onClick={() => {
                      updateBranch(b.id, { active: !b.active });
                      onToast(!b.active ? "지점을 운영 중으로 바꿨습니다" : "지점을 운영 중지로 바꿨습니다");
                    }}
                    className={`min-h-[28px] rounded-full px-2 text-[10px] font-bold transition ${
                      b.active ? "bg-sage-100 text-sage-700" : "bg-[#F3EDE2] text-muted"
                    }`}
                  >
                    {b.active ? "● 운영중" : "○ 운영중지"}
                  </button>
                  <button
                    type="button"
                    onClick={() => startEdit(b)}
                    className="min-h-[28px] rounded-full border border-line bg-white px-2 text-[10px] font-bold text-ink/70 hover:border-rose-200"
                  >
                    편집
                  </button>
                  <DeleteButton
                    onDelete={() => {
                      deleteBranch(b.id);
                      onToast("지점을 삭제했습니다 · 배정 기사님은 미배정으로 바뀝니다");
                    }}
                  />
                </span>
              </div>

              <div className="mt-2 grid grid-cols-2 gap-1.5">
                <label className="block min-w-0">
                  <span className="mb-0.5 block text-[10px] font-semibold text-muted">{monthLabel(month)} 건수</span>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    aria-label={`${b.name} ${monthLabel(month)} 건수`}
                    className="w-full min-w-0 rounded-xl border border-line bg-white px-2.5 py-2 text-right text-[13px] font-semibold text-ink outline-none focus:border-rose-300 focus:ring-4 focus:ring-rose-100"
                    value={p?.jobs ?? 0}
                    onChange={(e) => setBranchPerf(b.id, month, { jobs: Math.max(0, Number(e.target.value) || 0) })}
                  />
                </label>
                <label className="block min-w-0">
                  <span className="mb-0.5 block text-[10px] font-semibold text-muted">{monthLabel(month)} 매출</span>
                  <MoneyInput
                    label={`${b.name} ${monthLabel(month)} 매출`}
                    value={p?.revenue ?? 0}
                    onChange={(n) => setBranchPerf(b.id, month, { revenue: n })}
                  />
                </label>
              </div>

              <div className="mt-1.5 flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setMemoOpen(memoOpen === b.id ? null : b.id)}
                  aria-expanded={memoOpen === b.id}
                  className="min-h-[28px] rounded-full border border-line bg-white px-2 text-[10px] font-bold text-ink/70 hover:border-rose-200"
                >
                  운영 메모{b.memo ? " ●" : ""}
                </button>
                <span className="text-[10px] text-muted">{p?.updatedAt ? "실적 자동 저장" : "실적을 입력하면 저장됩니다"}</span>
              </div>
              {memoOpen === b.id ? (
                <textarea
                  className="mt-1.5 w-full resize-y rounded-xl border border-line bg-white p-2 text-[11.5px] leading-relaxed text-ink outline-none focus:border-rose-300"
                  rows={3}
                  maxLength={500}
                  aria-label={`${b.name} 운영 메모`}
                  placeholder="운영 방식·특이사항·담당자 교대 등 (이 기기에만 저장)"
                  value={b.memo ?? ""}
                  onChange={(e) => updateBranch(b.id, { memo: e.target.value })}
                />
              ) : null}
            </Card>
          );
        })}
      </div>

      {scoped.length === 0 ? (
        <Card className="mt-2 p-5 text-center">
          <p className="text-[12.5px] font-semibold text-ink/70">이 범위에 등록된 지점이 없습니다.</p>
          <p className="mt-1 text-[11px] text-muted">‘지점 추가’로 지점을 등록하면 실적·기사님 배정을 관리할 수 있습니다.</p>
        </Card>
      ) : null}

      <p className="mt-2 px-1 text-[10.5px] leading-relaxed text-muted">
        🔒 지점 이름·담당자·실적·메모는 이 기기(브라우저)에만 저장됩니다. 실제 주소는 필요한 만큼만 입력하고, 공개 URL에는
        남지 않습니다.
      </p>

      <Modal
        open={edit !== null}
        onClose={() => setEdit(null)}
        eyebrow="BRANCH"
        title={edit === "new" ? "지점 추가" : "지점 편집"}
        desc="지점을 사업체에 연결하고 담당자·운영 메모를 관리합니다."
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
            <Field label="지점 이름 *">
              <input
                className={`${inputClass} !py-2`}
                value={draft.name}
                maxLength={40}
                placeholder="예: 동부 지점"
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              />
            </Field>
          </div>
          <Field label="소속 사업체 *">
            <select
              className={`${inputClass} !py-2`}
              value={draft.businessId}
              onChange={(e) => setDraft({ ...draft, businessId: e.target.value })}
              aria-label="소속 사업체"
            >
              {businesses.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="담당자">
            <input
              className={`${inputClass} !py-2`}
              value={draft.manager}
              maxLength={30}
              placeholder="예: 지점장 A"
              onChange={(e) => setDraft({ ...draft, manager: e.target.value })}
            />
          </Field>
          <Field label="지역 (선택)" hint="정확한 주소 대신 지역명만 적어도 됩니다.">
            <input
              className={`${inputClass} !py-2`}
              value={draft.region}
              maxLength={60}
              placeholder="예: 서울 동부"
              onChange={(e) => setDraft({ ...draft, region: e.target.value })}
            />
          </Field>
          <div className="flex items-end pb-1">
            <label className="flex items-center gap-2 text-[12px] font-semibold text-ink/75">
              <input
                type="checkbox"
                className="h-4 w-4 accent-[#8FAE85]"
                checked={draft.active}
                onChange={(e) => setDraft({ ...draft, active: e.target.checked })}
              />
              운영 중
            </label>
          </div>
          <div className="sm:col-span-2">
            <Field label="운영 메모">
              <textarea
                className="w-full resize-y rounded-2xl border border-line bg-white p-2.5 text-[13px] leading-relaxed text-ink outline-none focus:border-rose-300 focus:ring-4 focus:ring-rose-100"
                rows={3}
                maxLength={500}
                value={draft.memo}
                onChange={(e) => setDraft({ ...draft, memo: e.target.value })}
                placeholder="운영 방식·특이사항"
              />
            </Field>
          </div>
        </div>
      </Modal>
    </div>
  );
}
