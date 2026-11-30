"use client";

import { useState } from "react";
import { BIZ_COLORS, Business, ENTITY_KIND_META, EntityKind, Owner, VatMode, VAT_MODE_META } from "@/lib/biz";
import { useBiz } from "@/lib/biz-store";
import { Chip, Field, GhostButton, PrimaryButton, inputClass } from "../ui";
import { DeleteButton, Modal } from "./common";

type OwnerDraft = { name: string; role: Owner["role"]; note: string };
type BizDraft = {
  name: string;
  ownerId: string;
  kind: EntityKind;
  vatMode: VatMode;
  openingDate: string;
  color: string;
  memo: string;
};

const emptyOwner: OwnerDraft = { name: "", role: "partner", note: "" };

export default function BizManageModal({
  open,
  onClose,
  onToast,
}: {
  open: boolean;
  onClose: () => void;
  onToast: (m: string) => void;
}) {
  const owners = useBiz((s) => s.owners);
  const businesses = useBiz((s) => s.businesses);
  const addOwner = useBiz((s) => s.addOwner);
  const updateOwner = useBiz((s) => s.updateOwner);
  const deleteOwner = useBiz((s) => s.deleteOwner);
  const addBusiness = useBiz((s) => s.addBusiness);
  const updateBusiness = useBiz((s) => s.updateBusiness);
  const deleteBusiness = useBiz((s) => s.deleteBusiness);

  const [ownerEdit, setOwnerEdit] = useState<string | null>(null); // "new" | owner id
  const [ownerDraft, setOwnerDraft] = useState<OwnerDraft>(emptyOwner);
  const [bizEdit, setBizEdit] = useState<string | null>(null); // "new" | business id
  const [bizDraft, setBizDraft] = useState<BizDraft>({
    name: "",
    ownerId: owners[0]?.id ?? "",
    kind: "personal",
    vatMode: "general",
    openingDate: "",
    color: BIZ_COLORS[1],
    memo: "",
  });
  const [error, setError] = useState<string | null>(null);

  const startOwner = (o?: Owner) => {
    setError(null);
    if (o) {
      setOwnerEdit(o.id);
      setOwnerDraft({ name: o.name, role: o.role, note: o.note ?? "" });
    } else {
      setOwnerEdit("new");
      setOwnerDraft(emptyOwner);
    }
  };

  const startBiz = (b?: Business) => {
    setError(null);
    if (b) {
      setBizEdit(b.id);
      setBizDraft({
        name: b.name,
        ownerId: b.ownerId,
        kind: b.kind,
        vatMode: b.vatMode,
        openingDate: b.openingDate ?? "",
        color: b.color,
        memo: b.memo ?? "",
      });
    } else {
      setBizEdit("new");
      setBizDraft({
        name: "",
        ownerId: owners[0]?.id ?? "",
        kind: "personal",
        vatMode: "general",
        openingDate: "",
        color: BIZ_COLORS[Math.min(businesses.length, BIZ_COLORS.length - 1)],
        memo: "",
      });
    }
  };

  const saveOwner = () => {
    if (!ownerDraft.name.trim()) {
      setError("대표자명을 입력해 주세요. (파트너 대표는 '파트너 대표 A'처럼 별칭으로도 됩니다)");
      return;
    }
    if (ownerEdit === "new") {
      addOwner({ name: ownerDraft.name, role: ownerDraft.role, note: ownerDraft.note });
      onToast("대표자를 추가했습니다 · 이 기기에만 저장됩니다");
    } else if (ownerEdit) {
      updateOwner(ownerEdit, { name: ownerDraft.name, role: ownerDraft.role, note: ownerDraft.note });
      onToast("대표자 정보를 수정했습니다");
    }
    setOwnerEdit(null);
    setError(null);
  };

  const saveBiz = () => {
    if (!bizDraft.name.trim()) {
      setError("사업체 이름을 입력해 주세요.");
      return;
    }
    if (!bizDraft.ownerId) {
      setError("대표자를 먼저 선택해 주세요.");
      return;
    }
    if (bizEdit === "new") {
      addBusiness({
        name: bizDraft.name,
        ownerId: bizDraft.ownerId,
        kind: bizDraft.kind,
        vatMode: bizDraft.kind === "corp" ? "general" : bizDraft.vatMode,
        openingDate: bizDraft.openingDate || undefined,
        color: bizDraft.color,
        memo: bizDraft.memo,
      });
      onToast("사업체를 추가했습니다 · 필터·세무 일정에 바로 반영됩니다");
    } else if (bizEdit) {
      updateBusiness(bizEdit, {
        name: bizDraft.name,
        ownerId: bizDraft.ownerId,
        kind: bizDraft.kind,
        vatMode: bizDraft.kind === "corp" ? "general" : bizDraft.vatMode,
        openingDate: bizDraft.openingDate || undefined,
        color: bizDraft.color,
        memo: bizDraft.memo,
      });
      onToast("사업체 정보를 수정했습니다");
    }
    setBizEdit(null);
    setError(null);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      wide
      eyebrow="OWNERS & BUSINESSES"
      title="대표자 · 사업체 관리"
      desc="대표자를 나누고 사업체를 자유롭게 추가·수정·삭제합니다. 대표자가 다르면 종합소득세 합산 범위가 달라지므로, 세무·매입매출·인건비·지점 집계가 대표자별로 나뉩니다."
    >
      {/* 대표자 */}
      <section className="rounded-2xl border border-line bg-[#FCF8F1] p-3">
        <div className="flex items-center gap-2">
          <h3 className="text-[13px] font-bold text-ink">대표자</h3>
          <span className="text-[10.5px] text-muted">{owners.length}명</span>
          <button
            type="button"
            onClick={() => startOwner()}
            className="ml-auto inline-flex min-h-[30px] items-center gap-1 rounded-full border border-rose-200 bg-white px-2.5 text-[10.5px] font-bold text-rose-700"
          >
            <span aria-hidden>＋</span> 대표자 추가
          </button>
        </div>

        <div className="mt-2 space-y-1.5">
          {owners.map((o) => (
            <div key={o.id} className="flex flex-wrap items-center gap-1.5 rounded-xl border border-line bg-white px-2.5 py-1.5">
              <span className="text-[12px] font-bold text-ink">{o.name}</span>
              <Chip tone={o.role === "self" ? "rose" : "sand"}>{o.role === "self" ? "본인" : "파트너 대표"}</Chip>
              <span className="text-[10.5px] text-muted">
                사업체 {businesses.filter((b) => b.ownerId === o.id).length}곳
              </span>
              {o.note ? <span className="hidden min-w-0 truncate text-[10px] text-muted/80 sm:inline">{o.note}</span> : null}
              <span className="ml-auto flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => startOwner(o)}
                  className="min-h-[30px] rounded-full border border-line bg-white px-2.5 text-[10.5px] font-bold text-ink/70 hover:border-rose-200 hover:text-rose-700"
                >
                  편집
                </button>
                <DeleteButton
                  label="삭제"
                  onDelete={() => {
                    const r = deleteOwner(o.id);
                    onToast(r.ok ? "대표자를 삭제했습니다" : r.reason ?? "삭제하지 못했습니다");
                  }}
                />
              </span>
            </div>
          ))}
        </div>

        {ownerEdit ? (
          <div className="mt-2 rounded-xl border border-rose-200 bg-white p-2.5">
            <p className="mb-1.5 text-[11.5px] font-bold text-rose-700">
              {ownerEdit === "new" ? "새 대표자" : "대표자 편집"}
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <Field label="대표자명 *">
                <input
                  className={`${inputClass} !py-2`}
                  value={ownerDraft.name}
                  maxLength={30}
                  placeholder="예: 이수호 / 파트너 대표 A"
                  onChange={(e) => setOwnerDraft({ ...ownerDraft, name: e.target.value })}
                />
              </Field>
              <Field label="구분">
                <select
                  className={`${inputClass} !py-2`}
                  value={ownerDraft.role}
                  onChange={(e) => setOwnerDraft({ ...ownerDraft, role: e.target.value as Owner["role"] })}
                  aria-label="대표자 구분"
                >
                  <option value="self">본인</option>
                  <option value="partner">파트너 대표</option>
                </select>
              </Field>
              <div className="sm:col-span-2">
                <Field label="메모 (선택)">
                  <input
                    className={`${inputClass} !py-2`}
                    value={ownerDraft.note}
                    maxLength={200}
                    placeholder="예: 파트너 대표 명의 개인사업체 — 별도 합산"
                    onChange={(e) => setOwnerDraft({ ...ownerDraft, note: e.target.value })}
                  />
                </Field>
              </div>
            </div>
            <div className="mt-2 flex justify-end gap-1.5">
              <GhostButton className="!min-h-[36px] !px-3 !text-[11.5px]" onClick={() => setOwnerEdit(null)}>
                취소
              </GhostButton>
              <PrimaryButton className="!min-h-[36px] !px-3 !text-[11.5px]" onClick={saveOwner}>
                저장
              </PrimaryButton>
            </div>
          </div>
        ) : null}
      </section>

      {/* 사업체 */}
      <section className="mt-3 rounded-2xl border border-line bg-[#FCF8F1] p-3">
        <div className="flex items-center gap-2">
          <h3 className="text-[13px] font-bold text-ink">사업체</h3>
          <span className="text-[10.5px] text-muted">{businesses.length}곳</span>
          <button
            type="button"
            onClick={() => startBiz()}
            className="ml-auto inline-flex min-h-[30px] items-center gap-1 rounded-full border border-rose-200 bg-white px-2.5 text-[10.5px] font-bold text-rose-700"
          >
            <span aria-hidden>＋</span> 사업체 추가
          </button>
        </div>

        <div className="mt-2 space-y-1.5">
          {businesses.map((b) => {
            const owner = owners.find((o) => o.id === b.ownerId);
            return (
              <div key={b.id} className="flex flex-wrap items-center gap-1.5 rounded-xl border border-line bg-white px-2.5 py-1.5">
                <span aria-hidden className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: b.color }} />
                <span className="text-[12px] font-bold text-ink">{b.name}</span>
                <Chip tone="plain">{ENTITY_KIND_META[b.kind].label}</Chip>
                <span className="text-[10.5px] text-muted">
                  {owner?.name ?? "대표자 미지정"} · {VAT_MODE_META[b.kind === "corp" ? "general" : b.vatMode].short}
                  {b.openingDate ? ` · ${b.openingDate} 개업` : ""}
                </span>
                <span className="ml-auto flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => startBiz(b)}
                    className="min-h-[30px] rounded-full border border-line bg-white px-2.5 text-[10.5px] font-bold text-ink/70 hover:border-rose-200 hover:text-rose-700"
                  >
                    편집
                  </button>
                  <DeleteButton
                    label="삭제"
                    onDelete={() => {
                      deleteBusiness(b.id);
                      onToast("사업체와 소속 지점·기사님·집계를 함께 정리했습니다");
                    }}
                  />
                </span>
              </div>
            );
          })}
          {businesses.length === 0 ? (
            <p className="rounded-xl bg-white p-2.5 text-[11px] text-muted">등록된 사업체가 없습니다. 사업체를 추가해 주세요.</p>
          ) : null}
        </div>

        {bizEdit ? (
          <div className="mt-2 rounded-xl border border-rose-200 bg-white p-2.5">
            <p className="mb-1.5 text-[11.5px] font-bold text-rose-700">
              {bizEdit === "new" ? "새 사업체" : "사업체 편집"}
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Field label="사업체 이름 *">
                  <input
                    className={`${inputClass} !py-2`}
                    value={bizDraft.name}
                    maxLength={40}
                    placeholder="예: (주)쾌적하마 / 파트너 사업체 A"
                    onChange={(e) => setBizDraft({ ...bizDraft, name: e.target.value })}
                  />
                </Field>
              </div>
              <Field label="대표자 *">
                <select
                  className={`${inputClass} !py-2`}
                  value={bizDraft.ownerId}
                  onChange={(e) => setBizDraft({ ...bizDraft, ownerId: e.target.value })}
                  aria-label="대표자 선택"
                >
                  {owners.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="사업체 구분">
                <select
                  className={`${inputClass} !py-2`}
                  value={bizDraft.kind}
                  onChange={(e) => {
                    const kind = e.target.value as EntityKind;
                    setBizDraft({
                      ...bizDraft,
                      kind,
                      vatMode: kind === "corp" ? "general" : kind === "academy" ? "exempt" : bizDraft.vatMode,
                    });
                  }}
                  aria-label="사업체 구분"
                >
                  {Object.entries(ENTITY_KIND_META).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v.label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="과세유형" hint={bizDraft.kind === "corp" ? "법인은 부가세 4회 신고가 기본입니다." : undefined}>
                <select
                  className={`${inputClass} !py-2 disabled:bg-[#F3EDE2] disabled:text-muted`}
                  value={bizDraft.kind === "corp" ? "general" : bizDraft.vatMode}
                  disabled={bizDraft.kind === "corp"}
                  onChange={(e) => setBizDraft({ ...bizDraft, vatMode: e.target.value as VatMode })}
                  aria-label="과세유형"
                >
                  {Object.entries(VAT_MODE_META).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v.label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="개업일 (선택)">
                <input
                  type="date"
                  className={`${inputClass} !py-2`}
                  value={bizDraft.openingDate}
                  onChange={(e) => setBizDraft({ ...bizDraft, openingDate: e.target.value })}
                />
              </Field>
              <div className="sm:col-span-2">
                <Field label="메모 (선택)">
                  <input
                    className={`${inputClass} !py-2`}
                    value={bizDraft.memo}
                    maxLength={300}
                    placeholder="예: 법인세 분리 · 대표이사 급여 계좌"
                    onChange={(e) => setBizDraft({ ...bizDraft, memo: e.target.value })}
                  />
                </Field>
              </div>
              <div className="sm:col-span-2">
                <span className="mb-1 block text-[12px] font-semibold text-muted">색상</span>
                <div className="flex flex-wrap gap-1.5">
                  {BIZ_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      aria-pressed={bizDraft.color === c}
                      aria-label={`색상 ${c}`}
                      onClick={() => setBizDraft({ ...bizDraft, color: c })}
                      className={`h-8 w-8 rounded-full border-2 transition ${
                        bizDraft.color === c ? "border-ink" : "border-white"
                      }`}
                      style={{ background: c }}
                    />
                  ))}
                </div>
              </div>
            </div>
            <div className="mt-2 flex justify-end gap-1.5">
              <GhostButton className="!min-h-[36px] !px-3 !text-[11.5px]" onClick={() => setBizEdit(null)}>
                취소
              </GhostButton>
              <PrimaryButton className="!min-h-[36px] !px-3 !text-[11.5px]" onClick={saveBiz}>
                저장
              </PrimaryButton>
            </div>
          </div>
        ) : null}
      </section>

      {error ? (
        <p role="alert" className="mt-2 rounded-xl bg-rose-50 px-2.5 py-1.5 text-[11.5px] font-semibold text-rose-700">
          {error}
        </p>
      ) : null}

      <p className="mt-3 rounded-xl bg-[#F3EDE2]/70 px-2.5 py-2 text-[10.5px] leading-relaxed text-muted">
        🔒 여기서 입력한 대표자·사업체 정보는 이 기기(브라우저)에만 저장되고 서버로 전송되지 않습니다. 사업체를 삭제하면
        소속 지점·기사님·지급 내역·월간 집계도 함께 삭제됩니다.
      </p>
    </Modal>
  );
}
