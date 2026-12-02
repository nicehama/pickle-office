"use client";

import { useMemo, useState } from "react";
import { Business, won, wonShort } from "@/lib/biz";
import { useBiz } from "@/lib/biz-store";
import {
  CRM_STAGES,
  CRM_TYPES,
  CrmInquiry,
  CrmStage,
  crmDate,
  nextStage,
  prevStage,
  stageIndex,
  stageMeta,
} from "@/lib/crm";
import { Card, Chip, Field, GhostButton, PrimaryButton, inputClass } from "../ui";
import { DeleteButton, Modal, MoneyInput, SampleBadge, StatTile } from "./common";

type Draft = {
  org: string;
  contact: string;
  phone: string;
  email: string;
  ticket: string;
  site: string;
  types: string[];
  units: string;
  hopeDate: string;
  amount: number;
  businessId: string;
  message: string;
};

const emptyDraft: Draft = {
  org: "",
  contact: "",
  phone: "",
  email: "",
  ticket: "",
  site: "",
  types: [],
  units: "",
  hopeDate: "",
  amount: 0,
  businessId: "",
  message: "",
};

const sortNew = (a: CrmInquiry, b: CrmInquiry) => (a.updatedAt < b.updatedAt ? 1 : -1);

export default function CrmCenter({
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
  const crm = useBiz((s) => s.crm);
  const addInquiry = useBiz((s) => s.addInquiry);
  const updateInquiry = useBiz((s) => s.updateInquiry);
  const setInquiryStage = useBiz((s) => s.setInquiryStage);
  const advanceInquiry = useBiz((s) => s.advanceInquiry);
  const deleteInquiry = useBiz((s) => s.deleteInquiry);
  const resetCrmToSamples = useBiz((s) => s.resetCrmToSamples);

  const [filter, setFilter] = useState<CrmStage | "all">("all");
  const [view, setView] = useState<"stage" | "customer">("stage");
  const [orgFilter, setOrgFilter] = useState<string | null>(null);
  const [modalId, setModalId] = useState<string | "new" | null>(null);
  const [draft, setDraft] = useState<Draft>(emptyDraft);

  const scoped = useMemo(
    () =>
      crm
        .filter((c) => !c.businessId || visibleIds.includes(c.businessId))
        .filter((c) => !orgFilter || c.org === orgFilter)
        .sort(sortNew),
    [crm, visibleIds, orgFilter],
  );

  const counts = useMemo(
    () =>
      CRM_STAGES.reduce<Record<CrmStage, number>>(
        (acc, s) => ({ ...acc, [s.id]: scoped.filter((c) => c.stage === s.id).length }),
        { inquiry: 0, quoted: 0, scheduled: 0, done: 0 },
      ),
    [scoped],
  );

  const thisMonth = new Date().toISOString().slice(0, 7);
  const doneThisMonth = scoped.filter((c) => c.stage === "done" && (c.completedAt ?? c.updatedAt).slice(0, 7) === thisMonth).length;
  const pipeline = scoped.filter((c) => c.stage !== "done");
  const quotedAmount = pipeline.reduce((a, c) => a + (c.amount ?? 0), 0);

  const customers = useMemo(() => {
    const map = new Map<
      string,
      { org: string; contact: string; phone: string; sites: Set<string>; units: number; count: number; latest: CrmInquiry }
    >();
    for (const c of scoped) {
      const cur = map.get(c.org);
      if (!cur) {
        map.set(c.org, {
          org: c.org,
          contact: c.contact,
          phone: c.phone,
          sites: new Set(c.site ? [c.site] : []),
          units: c.units,
          count: 1,
          latest: c,
        });
      } else {
        cur.units += c.units;
        cur.count += 1;
        if (c.site) cur.sites.add(c.site);
        if (stageIndex(c.stage) > stageIndex(cur.latest.stage)) cur.latest = c;
      }
    }
    return [...map.values()].sort((a, b) => (a.latest.updatedAt < b.latest.updatedAt ? 1 : -1));
  }, [scoped]);

  const openNew = () => {
    setDraft({ ...emptyDraft, businessId: visibleIds[0] ?? "" });
    setModalId("new");
  };

  const openEdit = (c: CrmInquiry) => {
    setDraft({
      org: c.org,
      contact: c.contact,
      phone: c.phone,
      email: c.email ?? "",
      ticket: c.ticket ?? "",
      site: c.site ?? "",
      types: c.types,
      units: String(c.units),
      hopeDate: c.hopeDate ?? "",
      amount: c.amount ?? 0,
      businessId: c.businessId ?? "",
      message: c.message ?? "",
    });
    setModalId(c.id);
  };

  const current = modalId && modalId !== "new" ? crm.find((c) => c.id === modalId) ?? null : null;

  const toggleType = (t: string) =>
    setDraft((d) => ({ ...d, types: d.types.includes(t) ? d.types.filter((x) => x !== t) : [...d.types, t] }));

  const save = () => {
    if (!draft.org.trim() || draft.org.trim().length < 2) return onToast("기관·기업명을 2자 이상 입력해 주세요");
    if (!draft.contact.trim()) return onToast("담당자명을 입력해 주세요");
    if (!/^0\d{1,2}-?\d{3,4}-?\d{4}$/.test(draft.phone.replace(/\s/g, ""))) return onToast("연락처를 정확히 입력해 주세요 (예: 010-1234-5678)");
    if (draft.types.length === 0) return onToast("세척 기종을 하나 이상 선택해 주세요");
    const units = Number(draft.units);
    if (!Number.isInteger(units) || units < 1 || units > 999) return onToast("대수를 1~999 사이로 입력해 주세요");

    const payload = {
      org: draft.org,
      contact: draft.contact,
      phone: draft.phone.replace(/\s/g, ""),
      email: draft.email || undefined,
      ticket: draft.ticket || undefined,
      site: draft.site || undefined,
      types: draft.types,
      units,
      hopeDate: draft.hopeDate || undefined,
      amount: draft.amount,
      businessId: draft.businessId || undefined,
      message: draft.message || undefined,
    };

    if (modalId === "new") {
      addInquiry(payload);
      onToast("견적 문의를 등록했습니다 · 이 기기에만 저장됩니다");
    } else if (current) {
      updateInquiry(current.id, payload);
      onToast("고객·현장 정보를 수정했습니다");
    }
    setModalId(null);
  };

  const stageChip = (s: CrmStage) => {
    const m = stageMeta(s);
    return <span className={`inline-flex shrink-0 items-center rounded-full px-2 py-[3px] text-[10px] font-bold ${m.tone}`}>{m.label}</span>;
  };

  const card = (c: CrmInquiry) => {
    const next = nextStage(c.stage);
    const prev = prevStage(c.stage);
    return (
      <Card key={c.id} as="article" className="p-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1">
              {stageChip(c.stage)}
              {c.sample ? <SampleBadge /> : null}
              {c.ticket ? <span className="text-[10px] font-semibold text-muted">{c.ticket}</span> : null}
            </div>
            <h3 className="mt-1 truncate text-[14.5px] font-bold text-ink">{c.org}</h3>
            <p className="mt-0.5 truncate text-[11.5px] text-muted">
              {c.contact} · {c.phone}
            </p>
          </div>
          <span className="shrink-0 text-[10px] text-muted">갱신 {crmDate(c.updatedAt)}</span>
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-1">
          <Chip tone="sand">{c.types.join(" · ") || "기종 미정"}</Chip>
          <Chip tone="plain">{c.units}대</Chip>
          {c.hopeDate ? <Chip tone="rose">희망 {crmDate(c.hopeDate)}</Chip> : null}
          {c.amount ? <Chip tone="sage">{wonShort(c.amount)}원</Chip> : null}
        </div>

        {c.site ? <p className="mt-2 truncate text-[11px] text-ink/60">현장 · {c.site}</p> : null}
        {c.message ? <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-muted">{c.message}</p> : null}

        <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-line/60 pt-2">
          <button
            type="button"
            onClick={() => openEdit(c)}
            className="min-h-[32px] rounded-full border border-line bg-white px-2.5 text-[10.5px] font-bold text-ink/70 hover:border-rose-200 hover:text-rose-700"
          >
            상세·수정
          </button>
          {prev ? (
            <button
              type="button"
              onClick={() => {
                setInquiryStage(c.id, prev);
                onToast(`${stageMeta(prev).label} 단계로 되돌렸습니다`);
              }}
              className="min-h-[32px] rounded-full px-2 text-[10.5px] font-semibold text-muted hover:text-ink"
            >
              ← {stageMeta(prev).short}
            </button>
          ) : null}
          {next ? (
            <button
              type="button"
              onClick={() => {
                advanceInquiry(c.id);
                onToast(`${stageMeta(next).label} 단계로 이동했습니다`);
              }}
              className={`min-h-[32px] rounded-full px-2.5 text-[10.5px] font-bold ${
                c.stage === "scheduled"
                  ? "bg-sage-500 text-white hover:bg-sage-700"
                  : "bg-ink text-white hover:bg-ink/90"
              }`}
            >
              {stageMeta(next).label} →
            </button>
          ) : (
            <span className="text-[10.5px] font-semibold text-sage-700">완료됨</span>
          )}
          <DeleteButton
            label="삭제"
            className="ml-auto"
            onDelete={() => {
              deleteInquiry(c.id);
              onToast("문의를 삭제했습니다");
            }}
          />
        </div>
      </Card>
    );
  };

  const shown = filter === "all" ? scoped : scoped.filter((c) => c.stage === filter);

  return (
    <div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <StatTile label="진행 중" value={`${pipeline.length}건`} hint={`${scopeName} · 완료 제외`} tone="rose" />
        <StatTile label="신규 문의" value={`${counts.inquiry}건`} hint="문의접수 단계" />
        <StatTile label="일정 확정" value={`${counts.scheduled}건`} hint="작업 일정 조율 완료" tone="sand" />
        <StatTile label="이번 달 완료" value={`${doneThisMonth}건`} hint="완료 처리 기준" tone="sage" />
      </div>

      <Card className="mt-2 p-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <PrimaryButton onClick={openNew}>
            <span aria-hidden>＋</span> 견적 문의 등록
          </PrimaryButton>
          <div className="flex rounded-full border border-line bg-white p-0.5">
            {[
              { id: "stage" as const, label: "단계별" },
              { id: "customer" as const, label: "고객·현장" },
            ].map((v) => (
              <button
                key={v.id}
                type="button"
                aria-pressed={view === v.id}
                onClick={() => setView(v.id)}
                className={`min-h-[34px] rounded-full px-3 text-[11.5px] font-bold transition ${
                  view === v.id ? "bg-ink text-white" : "text-ink/60 hover:text-ink"
                }`}
              >
                {v.label}
              </button>
            ))}
          </div>
          <div className="ml-auto flex items-center gap-1.5">
            <span className="text-[10.5px] text-muted">진행 견적 {won(quotedAmount)}원</span>
            <DeleteButton
              label="샘플 초기화"
              onDelete={() => {
                resetCrmToSamples();
                setOrgFilter(null);
                onToast("CRM을 샘플 상태로 초기화했습니다");
              }}
            />
          </div>
        </div>

        <p className="mt-2 border-t border-line/60 pt-2 text-[10.5px] leading-relaxed text-muted">
          🔒 실제 고객 정보는 이 기기 브라우저에만 저장됩니다. 서버(공개 DB)로 보내지 않으며, 상단 <b>💾 백업</b>에 CRM도 함께 담깁니다.
          홈페이지 간편 견적의 접수번호(<b>NH-…</b>)를 적어 두면 대조하기 쉽습니다.
        </p>
      </Card>

      {orgFilter ? (
        <div className="mt-2 flex items-center gap-1.5 px-1 text-[11px]">
          <Chip tone="rose">고객 필터</Chip>
          <span className="font-semibold text-ink">{orgFilter}</span>
          <button type="button" onClick={() => setOrgFilter(null)} className="min-h-[28px] rounded-full px-2 text-[10.5px] font-bold text-muted hover:text-rose-700">
            해제 ✕
          </button>
        </div>
      ) : null}

      {view === "stage" ? (
        <>
          <div className="mt-2 flex flex-wrap gap-1 px-1">
            <button
              type="button"
              aria-pressed={filter === "all"}
              onClick={() => setFilter("all")}
              className={`min-h-[32px] rounded-full px-3 text-[11px] font-bold transition ${
                filter === "all" ? "bg-ink text-white" : "border border-line bg-white text-ink/65 hover:border-rose-200"
              }`}
            >
              전체 {scoped.length}
            </button>
            {CRM_STAGES.map((s) => (
              <button
                key={s.id}
                type="button"
                aria-pressed={filter === s.id}
                onClick={() => setFilter(s.id)}
                className={`min-h-[32px] rounded-full px-3 text-[11px] font-bold transition ${
                  filter === s.id ? "bg-ink text-white" : "border border-line bg-white text-ink/65 hover:border-rose-200"
                }`}
              >
                {s.label} {counts[s.id]}
              </button>
            ))}
          </div>

          {filter === "all" ? (
            <div className="mt-2 space-y-4">
              {CRM_STAGES.map((s) => {
                const list = scoped.filter((c) => c.stage === s.id);
                if (list.length === 0) return null;
                return (
                  <section key={s.id}>
                    <div className="mb-1.5 flex items-center gap-2 px-1">
                      <h3 className="text-[12px] font-bold text-ink">{s.label}</h3>
                      <span className="text-[10.5px] font-semibold text-muted">{list.length}건</span>
                      <span className="h-px flex-1 bg-line/70" aria-hidden />
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {list.map(card)}
                    </div>
                  </section>
                );
              })}
              {scoped.length === 0 ? (
                <Card className="p-6 text-center text-[12px] text-muted">등록된 견적 문의가 없습니다. ＋ 견적 문의 등록으로 시작하세요.</Card>
              ) : null}
            </div>
          ) : (
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {shown.map(card)}
              {shown.length === 0 ? (
                <Card className="p-6 text-center text-[12px] text-muted sm:col-span-2">이 단계에 있는 문의가 없습니다.</Card>
              ) : null}
            </div>
          )}
        </>
      ) : (
        <div className="mt-2 space-y-2">
          {customers.map((cu) => (
            <Card key={cu.org} className="p-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1">
                    {stageChip(cu.latest.stage)}
                    {cu.latest.sample ? <SampleBadge /> : null}
                  </div>
                  <h3 className="mt-1 truncate text-[14.5px] font-bold text-ink">{cu.org}</h3>
                  <p className="mt-0.5 text-[11.5px] text-muted">
                    {cu.contact} · {cu.phone}
                  </p>
                </div>
                <div className="flex flex-wrap gap-1">
                  <Chip tone="plain">현장 {cu.sites.size || 1}곳</Chip>
                  <Chip tone="sand">누적 {cu.units}대</Chip>
                  <Chip tone="rose">문의 {cu.count}건</Chip>
                </div>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-1.5 border-t border-line/60 pt-2 text-[10.5px] text-muted">
                <span>최근 {stageMeta(cu.latest.stage).label} · {crmDate(cu.latest.updatedAt)}</span>
                {cu.latest.hopeDate ? <span>· 희망 {crmDate(cu.latest.hopeDate)}</span> : null}
                <button
                  type="button"
                  onClick={() => {
                    setOrgFilter(cu.org);
                    setView("stage");
                    setFilter("all");
                  }}
                  className="ml-auto min-h-[30px] rounded-full border border-line bg-white px-2.5 text-[10.5px] font-bold text-ink/70 hover:border-rose-200 hover:text-rose-700"
                >
                  이 고객 문의 보기 →
                </button>
              </div>
            </Card>
          ))}
          {customers.length === 0 ? (
            <Card className="p-6 text-center text-[12px] text-muted">등록된 고객이 없습니다.</Card>
          ) : null}
        </div>
      )}

      <Modal
        open={modalId !== null}
        onClose={() => setModalId(null)}
        eyebrow={modalId === "new" ? "NEW INQUIRY" : "CUSTOMER · SITE"}
        title={modalId === "new" ? "견적 문의 등록" : current?.org ?? "고객·현장"}
        desc="직접 입력한 정보는 이 기기 브라우저에만 저장됩니다. 샘플과 실제 정보를 구분해 관리하세요."
        wide
        footer={
          <>
            <GhostButton className="flex-1" onClick={() => setModalId(null)}>
              닫기
            </GhostButton>
            <PrimaryButton className="flex-1" onClick={save}>
              {modalId === "new" ? "등록" : "저장"}
            </PrimaryButton>
          </>
        }
      >
        {current ? (
          <div className="mb-3 rounded-2xl border border-line bg-white p-2.5">
            <p className="text-[11px] font-bold text-ink">진행 단계</p>
            <div className="mt-1.5 grid grid-cols-4 gap-1">
              {CRM_STAGES.map((s) => {
                const on = current.stage === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => {
                      setInquiryStage(current.id, s.id);
                      onToast(`${s.label} 단계로 변경했습니다`);
                    }}
                    className={`min-h-[38px] rounded-xl text-[10.5px] font-bold transition ${
                      on ? "bg-ink text-white" : "border border-line bg-white text-ink/60 hover:border-rose-200"
                    }`}
                  >
                    {s.label}
                  </button>
                );
              })}
            </div>
            {current.history.length > 0 ? (
              <p className="mt-1.5 text-[10px] leading-relaxed text-muted">
                최근 이력 · {current.history.slice(-3).map((h) => `${crmDate(h.at)} ${stageMeta(h.to).label}`).join(" → ")}
              </p>
            ) : null}
          </div>
        ) : null}

        <div className="grid gap-2.5 sm:grid-cols-2">
          <Field label="기관·기업명 *">
            <input className={inputClass} value={draft.org} maxLength={60} onChange={(e) => setDraft({ ...draft, org: e.target.value })} placeholder="예) 판교 IT 기업 A사" />
          </Field>
          <Field label="담당자명 *">
            <input className={inputClass} value={draft.contact} maxLength={30} onChange={(e) => setDraft({ ...draft, contact: e.target.value })} placeholder="예) 김담당" />
          </Field>
          <Field label="연락처 *">
            <input className={inputClass} value={draft.phone} maxLength={20} inputMode="tel" onChange={(e) => setDraft({ ...draft, phone: e.target.value })} placeholder="010-0000-0000" />
          </Field>
          <Field label="이메일">
            <input className={inputClass} value={draft.email} maxLength={80} inputMode="email" onChange={(e) => setDraft({ ...draft, email: e.target.value })} placeholder="name@company.co.kr" />
          </Field>
          <Field label="현장명" hint="동·층·호수 등 상세 주소는 적지 마세요">
            <input className={inputClass} value={draft.site} maxLength={60} onChange={(e) => setDraft({ ...draft, site: e.target.value })} placeholder="예) 본관 3~5층" />
          </Field>
          <Field label="홈페이지 접수번호">
            <input className={inputClass} value={draft.ticket} maxLength={30} onChange={(e) => setDraft({ ...draft, ticket: e.target.value })} placeholder="예) NH-20261202-1234" />
          </Field>
        </div>

        <div className="mt-2.5">
          <span className="mb-1 block text-[12px] font-semibold text-muted">세척 기종 *</span>
          <div className="flex flex-wrap gap-1">
            {CRM_TYPES.map((t) => {
              const on = draft.types.includes(t);
              return (
                <button
                  key={t}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggleType(t)}
                  className={`min-h-[34px] rounded-full px-3 text-[11.5px] font-bold transition ${
                    on ? "bg-rose-500 text-white" : "border border-line bg-white text-ink/65 hover:border-rose-200"
                  }`}
                >
                  {t}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-2.5 grid gap-2.5 sm:grid-cols-3">
          <Field label="대수 *">
            <input className={inputClass} value={draft.units} inputMode="numeric" maxLength={3} onChange={(e) => setDraft({ ...draft, units: e.target.value.replace(/[^0-9]/g, "") })} placeholder="예) 12" />
          </Field>
          <Field label="희망 일정">
            <input type="date" className={inputClass} value={draft.hopeDate} onChange={(e) => setDraft({ ...draft, hopeDate: e.target.value })} />
          </Field>
          <Field label="견적 금액 (VAT 별도)">
            <MoneyInput label="견적 금액" value={draft.amount} onChange={(n) => setDraft({ ...draft, amount: n })} />
          </Field>
        </div>

        <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
          <Field label="연결 사업체">
            <select className={inputClass} value={draft.businessId} onChange={(e) => setDraft({ ...draft, businessId: e.target.value })}>
              <option value="">연결 안 함</option>
              {businesses
                .filter((b) => visibleIds.includes(b.id))
                .map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
            </select>
          </Field>
          <Field label="문의 내용">
            <textarea className={`${inputClass} min-h-[42px] resize-y`} rows={1} value={draft.message} maxLength={1000} onChange={(e) => setDraft({ ...draft, message: e.target.value })} placeholder="작업 조건·특이사항 (상세 주소 제외)" />
          </Field>
        </div>
      </Modal>
    </div>
  );
}
