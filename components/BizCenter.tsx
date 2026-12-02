"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useBiz } from "@/lib/biz-store";
import { SectionHead, Card, Chip, GhostButton } from "./ui";
import { DeleteButton, Modal, Scope, ScopeBar, scopeBusinessIds, scopeLabel } from "./biz/common";
import BizManageModal from "./biz/BizManageModal";
import PolicyCenter from "./biz/PolicyCenter";
import TaxCenter from "./biz/TaxCenter";
import BranchManager from "./biz/BranchManager";
import PartnerPayroll from "./biz/PartnerPayroll";
import CrmCenter from "./biz/CrmCenter";

type SectionId = "policy" | "tax" | "crm" | "branch" | "partner";

const SECTIONS: { id: SectionId; label: string; icon: string; hint: string }[] = [
  { id: "policy", label: "법인 혜택·정책", icon: "🏛️", hint: "정책자금·세액감면·고용지원·인증" },
  { id: "tax", label: "세무·절세·매입매출", icon: "🧾", hint: "세무 일정·절세 점검·월간 집계" },
  { id: "crm", label: "고객·수주 CRM", icon: "🤝", hint: "문의 → 견적 → 일정 → 완료" },
  { id: "branch", label: "지점 관리", icon: "🏢", hint: "지점 현황·실적·운영 메모" },
  { id: "partner", label: "기사님 & 인건비", icon: "👷", hint: "정산 유형·지급액·원천세 신고" },
];

export default function BizCenter({ onToast }: { onToast: (m: string) => void }) {
  const hydrated = useBiz((s) => s.hydrated);
  const owners = useBiz((s) => s.owners);
  const businesses = useBiz((s) => s.businesses);
  const exportJSON = useBiz((s) => s.exportJSON);
  const importJSON = useBiz((s) => s.importJSON);
  const resetToSamples = useBiz((s) => s.resetToSamples);

  const [scope, setScope] = useState<Scope>({ mode: "all" });
  const [section, setSection] = useState<SectionId>("tax");
  const navRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const [manageOpen, setManageOpen] = useState(false);
  const [backupOpen, setBackupOpen] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    void useBiz.persist.rehydrate();
  }, []);

  // 저장본에서 지워진 사업체·대표자를 가리키는 범위는 전체로 되돌립니다.
  useEffect(() => {
    if (scope.mode === "business" && scope.businessId && !businesses.some((b) => b.id === scope.businessId)) {
      setScope({ mode: "all" });
    }
    if (scope.mode === "owner" && scope.ownerId && !owners.some((o) => o.id === scope.ownerId)) {
      setScope({ mode: "all" });
    }
  }, [businesses, owners, scope]);

  const visibleIds = useMemo(() => scopeBusinessIds(scope, businesses), [scope, businesses]);
  const scopeName = scopeLabel(scope, businesses, owners);

  const download = () => {
    const stamp = new Date().toISOString().slice(0, 10);
    const blob = new Blob([exportJSON()], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `수호비서실-경영세무-백업-${stamp}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onToast("백업 파일을 내려받았습니다 · 안전한 곳에 보관하세요");
  };

  return (
    <div>
      <SectionHead
        title="경영·세무"
        desc="쾌적하마 법인·개인사업체·아카데미와 파트너 대표 사업체를 한곳에서 봅니다. 법인 혜택, 세무 일정·절세, 고객·수주 CRM, 지점, 기사님 인건비까지 연결됩니다."
        right={
          <div className="flex flex-wrap gap-1.5">
            <GhostButton className="!min-h-[38px] !px-3 !text-[11.5px]" onClick={() => setManageOpen(true)}>
              <span aria-hidden>＋</span> 사업체 관리
            </GhostButton>
            <GhostButton className="!min-h-[38px] !px-3 !text-[11.5px]" onClick={() => setBackupOpen(true)}>
              <span aria-hidden>💾</span> 백업
            </GhostButton>
          </div>
        }
      />

      {/* 프라이버시 안내 */}
      <Card className="mb-2 border-sage-300/70 bg-sage-100/50 p-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-[3px] text-[10.5px] font-bold text-sage-700">
            🔒 입력 데이터는 이 기기(브라우저)에만 안전하게 저장됩니다
          </span>
          <span className="text-[10px] leading-relaxed text-muted">
            서버로 전송하지 않습니다 · <b>[샘플]</b> 표시는 예시이며 실제 정보가 아닙니다 · 필요할 때 JSON으로 백업하세요
          </span>
        </div>
      </Card>

      <ScopeBar scope={scope} onChange={setScope} owners={owners} businesses={businesses} onManage={() => setManageOpen(true)} />

      {/* 섹션 전환 */}
      <div ref={navRef} className="sticky top-0 z-20 -mx-1 mt-2 bg-cream/85 px-1 py-1.5 shadow-[0_12px_18px_-18px_rgba(63,58,51,0.55)] backdrop-blur">
        <div className="grid grid-cols-2 gap-1.5 rounded-[22px] border border-white/80 bg-paper/95 p-1.5 shadow-office sm:grid-cols-5">
          {SECTIONS.map((s, si) => {
            const on = section === s.id;
            return (
              <button
                key={s.id}
                type="button"
                aria-pressed={on}
                onClick={() => {
                  setSection(s.id);
                  const el = contentRef.current;
                  if (el) {
                    const y = el.getBoundingClientRect().top + window.scrollY - 62;
                    window.scrollTo({ top: Math.max(0, y), behavior: "smooth" });
                  }
                }}
                className={`min-h-[52px] rounded-2xl px-2 py-1.5 text-left transition ${
                  si === SECTIONS.length - 1 ? "col-span-2 sm:col-span-1" : ""
                } ${
                  on ? "bg-gradient-to-b from-rose-300 to-rose-500 text-white shadow-tab" : "hover:bg-rose-50/70"
                }`}
              >
                <span className={`block text-[11.5px] font-bold ${on ? "text-white" : "text-ink/75"}`}>
                  <span aria-hidden className="mr-1">
                    {s.icon}
                  </span>
                  {s.label}
                </span>
                <span className={`mt-0.5 block truncate text-[9.5px] ${on ? "text-white/85" : "text-muted"}`}>{s.hint}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-1.5 flex flex-wrap items-center gap-1.5 px-1 text-[10.5px] text-muted">
        <Chip tone="rose">지금 범위</Chip>
        <span className="font-semibold text-ink/70">{scopeName}</span>
        <span aria-hidden>·</span>
        <span>사업체 {visibleIds.length}곳</span>
        {!hydrated ? <span className="text-[10px] text-rose-600">저장본 불러오는 중…</span> : null}
      </div>

      <div ref={contentRef} className="mt-2">
        {section === "policy" ? (
          <PolicyCenter businesses={businesses} visibleIds={visibleIds} scopeName={scopeName} onToast={onToast} />
        ) : null}
        {section === "tax" ? (
          <TaxCenter businesses={businesses} owners={owners} visibleIds={visibleIds} scopeName={scopeName} onToast={onToast} />
        ) : null}
        {section === "crm" ? (
          <CrmCenter businesses={businesses} visibleIds={visibleIds} scopeName={scopeName} onToast={onToast} />
        ) : null}
        {section === "branch" ? (
          <BranchManager businesses={businesses} visibleIds={visibleIds} scopeName={scopeName} onToast={onToast} />
        ) : null}
        {section === "partner" ? (
          <PartnerPayroll businesses={businesses} visibleIds={visibleIds} scopeName={scopeName} onToast={onToast} />
        ) : null}
      </div>

      <BizManageModal open={manageOpen} onClose={() => setManageOpen(false)} onToast={onToast} />

      <Modal
        open={backupOpen}
        onClose={() => setBackupOpen(false)}
        eyebrow="BACKUP"
        title="기기 내 데이터 백업"
        desc="경영·세무 데이터는 이 브라우저에만 있습니다. 브라우저 저장을 지우거나 기기를 바꾸기 전에 JSON으로 내려받아 두세요."
      >
        <div className="space-y-2">
          <div className="rounded-2xl border border-line bg-[#FCF8F1] p-2.5">
            <p className="text-[12px] font-bold text-ink">내보내기</p>
            <p className="mt-0.5 text-[10.5px] leading-relaxed text-muted">
              대표자·사업체·지점·기사님·지급·매입매출·체크리스트·B2B CRM(고객·견적 문의)을 한 파일로 저장합니다. 파일에는 직접 입력한 민감 정보가
              들어 있을 수 있으니 안전한 곳에 보관하세요.
            </p>
            <button
              type="button"
              onClick={download}
              className="mt-2 inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-ink px-3.5 text-[11.5px] font-bold text-white transition hover:bg-ink/90"
            >
              <span aria-hidden>⬇</span> JSON 백업 내려받기
            </button>
          </div>

          <div className="rounded-2xl border border-line bg-white p-2.5">
            <p className="text-[12px] font-bold text-ink">불러오기</p>
            <p className="mt-0.5 text-[10.5px] leading-relaxed text-muted">
              백업 파일을 선택하면 지금 이 기기의 경영·세무 데이터를 그 내용으로 바꿉니다.
            </p>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              aria-label="백업 파일 선택"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const text = await file.text();
                const r = importJSON(text);
                e.target.value = "";
                onToast(r.ok ? "백업을 불러왔습니다" : r.error ?? "불러오지 못했습니다");
                if (r.ok) setBackupOpen(false);
              }}
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="mt-2 inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-line bg-white px-3.5 text-[11.5px] font-bold text-ink/75 transition hover:border-rose-200 hover:text-rose-700"
            >
              <span aria-hidden>⬆</span> JSON 파일 선택
            </button>
          </div>

          <div className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-2.5">
            <div className="min-w-0 flex-1">
              <p className="text-[12px] font-bold text-rose-700">샘플로 초기화</p>
              <p className="mt-0.5 text-[10.5px] leading-relaxed text-muted">
                직접 입력한 내용을 지우고 처음 샘플 상태로 되돌립니다. 먼저 백업을 받아 두세요.
              </p>
            </div>
            <DeleteButton
              label="초기화"
              onDelete={() => {
                resetToSamples();
                setBackupOpen(false);
                onToast("샘플 상태로 초기화했습니다");
              }}
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}
