"use client";

import { useMemo, useState } from "react";
import {
  Business,
  POLICY_CATEGORY_META,
  POLICY_STATUS_META,
  PolicyCategory,
  PolicyItem,
  PolicyStatus,
  dday,
  todayISO,
} from "@/lib/biz";
import { useBiz } from "@/lib/biz-store";
import { Card, Chip, Field, GhostButton, PrimaryButton, inputClass } from "../ui";
import { DeleteButton, Modal, SampleBadge, StatTile } from "./common";

const STATUS_ORDER: PolicyStatus[] = ["unknown", "preparing", "applied", "na"];

type Draft = {
  title: string;
  category: PolicyCategory;
  target: string;
  due: string;
  memo: string;
  status: PolicyStatus;
};

export default function PolicyCenter({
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
  const policies = useBiz((s) => s.policies);
  const setPolicyStatus = useBiz((s) => s.setPolicyStatus);
  const addPolicy = useBiz((s) => s.addPolicy);
  const updatePolicy = useBiz((s) => s.updatePolicy);
  const deletePolicy = useBiz((s) => s.deletePolicy);

  const [statusFilter, setStatusFilter] = useState<PolicyStatus | "all">("all");
  const [catFilter, setCatFilter] = useState<PolicyCategory | "all">("all");
  const [openMemo, setOpenMemo] = useState<string | null>(null);
  const [edit, setEdit] = useState<PolicyItem | "new" | null>(null);
  const [draft, setDraft] = useState<Draft>({
    title: "",
    category: "fund",
    target: visibleIds[0] ?? "all",
    due: "",
    memo: "",
    status: "unknown",
  });

  const scoped = useMemo(
    () => policies.filter((p) => p.target === "all" || visibleIds.includes(p.target)),
    [policies, visibleIds],
  );
  const list = useMemo(
    () =>
      scoped.filter(
        (p) => (statusFilter === "all" || p.status === statusFilter) && (catFilter === "all" || p.category === catFilter),
      ),
    [scoped, statusFilter, catFilter],
  );

  const counts = useMemo(() => {
    const c: Record<PolicyStatus, number> = { unknown: 0, preparing: 0, applied: 0, na: 0 };
    scoped.forEach((p) => {
      c[p.status] += 1;
    });
    return c;
  }, [scoped]);

  const corp = businesses.find((b) => b.kind === "corp" && visibleIds.includes(b.id));
  const openDday = corp?.openingDate ? dday(corp.openingDate) : null;

  const startEdit = (p?: PolicyItem) => {
    if (p) {
      setEdit(p);
      setDraft({ title: p.title, category: p.category, target: p.target, due: p.due, memo: p.memo ?? "", status: p.status });
    } else {
      setEdit("new");
      setDraft({
        title: "",
        category: "fund",
        target: visibleIds[0] ?? "all",
        due: "상시 접수",
        memo: "",
        status: "unknown",
      });
    }
  };

  const save = () => {
    if (!draft.title.trim()) {
      onToast("지원 항목 이름을 입력해 주세요");
      return;
    }
    if (edit === "new") {
      addPolicy({ ...draft, due: draft.due || "기한 미정" });
      onToast("지원 항목을 추가했습니다 · 이 기기에만 저장됩니다");
    } else if (edit) {
      updatePolicy(edit.id, draft);
      onToast("지원 항목을 수정했습니다");
    }
    setEdit(null);
  };

  return (
    <div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <StatTile label="대상 항목" value={`${scoped.length}건`} hint={scopeName} />
        {corp ? (
          <StatTile
            label={`${corp.name} 개업`}
            value={corp.openingDate ?? "-"}
            hint={
              openDday === null
                ? "개업일 미입력"
                : openDday > 0
                  ? `${openDday}일 남음`
                  : openDday === 0
                    ? "오늘 개업"
                    : `${Math.abs(openDday)}일 지남`
            }
            tone="rose"
          />
        ) : (
          <StatTile label="법인 개업" value="—" hint="법인 사업체가 범위에 없습니다" />
        )}
        <StatTile label="신청완료" value={`${counts.applied}건`} hint={`준비중 ${counts.preparing}건`} tone="sage" />
        <StatTile label="미확인" value={`${counts.unknown}건`} hint="요건·기한 확인 필요" tone="sand" />
      </div>

      <Card className="mt-2 p-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-[10.5px] font-bold text-muted">상태</span>
          {(["all", ...STATUS_ORDER] as const).map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={statusFilter === s}
              onClick={() => setStatusFilter(s)}
              className={`min-h-[30px] rounded-full px-2.5 text-[10.5px] font-bold transition ${
                statusFilter === s ? "bg-ink text-white" : "border border-line bg-white text-ink/65 hover:border-rose-200"
              }`}
            >
              {s === "all" ? `전체 ${scoped.length}` : `${POLICY_STATUS_META[s].label} ${counts[s]}`}
            </button>
          ))}
          <button
            type="button"
            onClick={() => startEdit()}
            className="ml-auto inline-flex min-h-[30px] items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 text-[10.5px] font-bold text-rose-700"
          >
            <span aria-hidden>＋</span> 항목 추가
          </button>
        </div>
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-[10.5px] font-bold text-muted">분류</span>
          {(["all", ...Object.keys(POLICY_CATEGORY_META)] as (PolicyCategory | "all")[]).map((c) => (
            <button
              key={c}
              type="button"
              aria-pressed={catFilter === c}
              onClick={() => setCatFilter(c)}
              className={`min-h-[28px] rounded-full px-2 text-[10.5px] font-semibold transition ${
                catFilter === c ? "bg-sand-500/90 text-white" : "border border-line bg-white text-ink/65 hover:border-sand-300"
              }`}
            >
              {c === "all" ? "전체" : `${POLICY_CATEGORY_META[c].icon} ${POLICY_CATEGORY_META[c].label}`}
            </button>
          ))}
        </div>
      </Card>

      <div className="mt-2 space-y-2">
        {list.map((p) => {
          const target = businesses.find((b) => b.id === p.target);
          return (
            <Card key={p.id} className="p-3">
              <div className="flex flex-wrap items-start gap-1.5">
                <span className="mt-0.5 shrink-0 text-[13px]" aria-hidden>
                  {POLICY_CATEGORY_META[p.category].icon}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[12.5px] font-bold leading-snug text-ink">
                    {p.title}
                    {p.sample ? <span className="ml-1 align-middle"><SampleBadge /></span> : null}
                  </p>
                  <p className="mt-0.5 flex flex-wrap items-center gap-1 text-[10.5px] text-muted">
                    <Chip tone="plain">{POLICY_CATEGORY_META[p.category].label}</Chip>
                    <span className="truncate">{target?.name ?? "전체 사업체"}</span>
                    <span aria-hidden>·</span>
                    <span>기한 {p.due}</span>
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setOpenMemo(openMemo === p.id ? null : p.id)}
                    aria-expanded={openMemo === p.id}
                    className="min-h-[30px] rounded-full border border-line bg-white px-2 text-[10.5px] font-bold text-ink/70 hover:border-rose-200"
                  >
                    메모{p.memo ? " ●" : ""}
                  </button>
                  <button
                    type="button"
                    onClick={() => startEdit(p)}
                    className="min-h-[30px] rounded-full border border-line bg-white px-2 text-[10.5px] font-bold text-ink/70 hover:border-rose-200"
                  >
                    편집
                  </button>
                  <DeleteButton
                    onDelete={() => {
                      deletePolicy(p.id);
                      onToast("항목을 삭제했습니다");
                    }}
                  />
                </div>
              </div>

              <div className="mt-2 flex flex-wrap gap-1">
                {STATUS_ORDER.map((s) => {
                  const on = p.status === s;
                  const meta = POLICY_STATUS_META[s];
                  return (
                    <button
                      key={s}
                      type="button"
                      aria-pressed={on}
                      onClick={() => {
                        setPolicyStatus(p.id, s);
                        onToast(`${p.title.slice(0, 18)}${p.title.length > 18 ? "…" : ""} → ${meta.label}`);
                      }}
                      className={`min-h-[30px] flex-1 rounded-full px-1.5 text-[10.5px] font-bold transition ${
                        on
                          ? s === "applied"
                            ? "bg-sage-500 text-white"
                            : s === "preparing"
                              ? "bg-sand-500 text-white"
                              : s === "na"
                                ? "bg-sky-600 text-white"
                                : "bg-ink text-white"
                          : "border border-line bg-white text-ink/60 hover:border-rose-200"
                      }`}
                    >
                      <span aria-hidden className="mr-0.5">
                        {meta.icon}
                      </span>
                      {meta.label}
                    </button>
                  );
                })}
              </div>

              {openMemo === p.id ? (
                <div className="mt-2 rounded-xl bg-[#FCF8F1] p-2">
                  <textarea
                    className="w-full resize-y rounded-lg border border-line bg-white p-2 text-[12px] leading-relaxed text-ink outline-none focus:border-rose-300"
                    rows={3}
                    maxLength={400}
                    aria-label={`${p.title} 메모`}
                    placeholder="준비 서류·담당·문의처 등 메모 (이 기기에만 저장)"
                    value={p.memo ?? ""}
                    onChange={(e) => updatePolicy(p.id, { memo: e.target.value })}
                  />
                </div>
              ) : null}
            </Card>
          );
        })}
        {list.length === 0 ? (
          <Card className="p-5 text-center">
            <p className="text-[12.5px] font-semibold text-ink/70">조건에 맞는 항목이 없습니다.</p>
            <p className="mt-1 text-[11px] text-muted">상태·분류 필터를 풀거나 새 항목을 추가해 보세요.</p>
          </Card>
        ) : null}
      </div>

      <p className="mt-2 px-1 text-[10.5px] leading-relaxed text-muted">
        ※ 지원 사업의 요건·기한·금리는 기관 공고마다 달라집니다. 여기 적힌 항목은 확인용 체크리스트이며, 신청 전
        소상공인시장진흥공단·중진공·신보·기보·지자체 공고의 최신 내용을 확인해 주세요.
      </p>

      <Modal
        open={edit !== null}
        onClose={() => setEdit(null)}
        eyebrow="POLICY ITEM"
        title={edit === "new" ? "지원 항목 추가" : "지원 항목 편집"}
        desc="정책자금·세제·고용·인증 등 챙길 항목을 직접 추가하고 상태를 관리합니다."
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
            <Field label="항목 이름 *">
              <input
                className={`${inputClass} !py-2`}
                value={draft.title}
                maxLength={120}
                placeholder="예: 소상공인 정책자금 — 일반경영안정자금"
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
              />
            </Field>
          </div>
          <Field label="분류">
            <select
              className={`${inputClass} !py-2`}
              value={draft.category}
              onChange={(e) => setDraft({ ...draft, category: e.target.value as PolicyCategory })}
              aria-label="분류"
            >
              {Object.entries(POLICY_CATEGORY_META).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="대상 사업체">
            <select
              className={`${inputClass} !py-2`}
              value={draft.target}
              onChange={(e) => setDraft({ ...draft, target: e.target.value })}
              aria-label="대상 사업체"
            >
              <option value="all">전체 사업체</option>
              {businesses.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="신청 기한">
            <input
              className={`${inputClass} !py-2`}
              value={draft.due}
              maxLength={60}
              placeholder="예: 상시 접수 / 2027-02-28"
              onChange={(e) => setDraft({ ...draft, due: e.target.value })}
            />
          </Field>
          <Field label="상태">
            <select
              className={`${inputClass} !py-2`}
              value={draft.status}
              onChange={(e) => setDraft({ ...draft, status: e.target.value as PolicyStatus })}
              aria-label="상태"
            >
              {STATUS_ORDER.map((s) => (
                <option key={s} value={s}>
                  {POLICY_STATUS_META[s].label}
                </option>
              ))}
            </select>
          </Field>
          <div className="sm:col-span-2">
            <Field label="메모">
              <textarea
                className="w-full resize-y rounded-2xl border border-line bg-white p-2.5 text-[13px] leading-relaxed text-ink outline-none focus:border-rose-300 focus:ring-4 focus:ring-rose-100"
                rows={3}
                maxLength={400}
                value={draft.memo}
                placeholder="준비 서류·담당자·문의처"
                onChange={(e) => setDraft({ ...draft, memo: e.target.value })}
              />
            </Field>
          </div>
        </div>
      </Modal>
    </div>
  );
}
