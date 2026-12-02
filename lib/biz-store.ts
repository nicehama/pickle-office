"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  Branch,
  BranchPerf,
  Business,
  MonthlyRecord,
  Owner,
  Partner,
  PayrollEntry,
  PolicyItem,
  PolicyStatus,
  SEED_BRANCH_PERF,
  SEED_BRANCHES,
  SEED_BUSINESSES,
  SEED_MONTHLY,
  SEED_OWNERS,
  SEED_PARTNERS,
  SEED_PAYROLL,
  SEED_POLICIES,
  SEED_TAX_CHECKS,
  TaxCheck,
} from "./biz";
import { CrmInquiry, CrmStage, SEED_CRM, nextStage } from "./crm";

/**
 * 경영·세무·지점·파트너 데이터 저장소.
 *
 * ⚠️ 이 저장소는 오직 브라우저 localStorage(`pickle-office-biz-v1`)에만 기록됩니다.
 *    서버(/api/*)로 보내는 코드가 없으며, 내보내기(JSON)는 사용자가 직접 고른 파일로만 저장됩니다.
 */

export type FilingRecord = { done: boolean; at?: string; memo?: string };

export interface BizState {
  hydrated: boolean;
  owners: Owner[];
  businesses: Business[];
  branches: Branch[];
  branchPerf: BranchPerf[];
  partners: Partner[];
  payroll: PayrollEntry[];
  monthly: MonthlyRecord[];
  policies: PolicyItem[];
  taxChecks: TaxCheck[];
  filings: Record<string, FilingRecord>;
  /** B2B CRM — 고객·현장 작업건·견적 문의. localStorage 전용. */
  crm: CrmInquiry[];

  setHydrated: (v: boolean) => void;

  addOwner: (input: { name: string; role: Owner["role"]; note?: string }) => string;
  updateOwner: (id: string, patch: Partial<Omit<Owner, "id">>) => void;
  deleteOwner: (id: string) => { ok: boolean; reason?: string };

  addBusiness: (input: Omit<Business, "id" | "createdAt" | "sample">) => string;
  updateBusiness: (id: string, patch: Partial<Omit<Business, "id">>) => void;
  deleteBusiness: (id: string) => void;

  addBranch: (input: Omit<Branch, "id" | "createdAt" | "sample">) => string;
  updateBranch: (id: string, patch: Partial<Omit<Branch, "id">>) => void;
  deleteBranch: (id: string) => void;

  setBranchPerf: (branchId: string, month: string, patch: { jobs?: number; revenue?: number; memo?: string }) => void;

  addPartner: (input: Omit<Partner, "id" | "createdAt" | "sample">) => string;
  updatePartner: (id: string, patch: Partial<Omit<Partner, "id">>) => void;
  deletePartner: (id: string) => void;

  setPayroll: (partnerId: string, month: string, patch: { amount?: number; filed?: boolean; memo?: string }) => void;

  setMonthly: (businessId: string, month: string, patch: Partial<Pick<MonthlyRecord, "revenue" | "purchase" | "laborManual" | "memo">>) => void;

  addPolicy: (input: Omit<PolicyItem, "id" | "sample">) => string;
  updatePolicy: (id: string, patch: Partial<Omit<PolicyItem, "id">>) => void;
  setPolicyStatus: (id: string, status: PolicyStatus) => void;
  deletePolicy: (id: string) => void;

  addTaxCheck: (input: Omit<TaxCheck, "id" | "custom" | "done"> & { done?: boolean }) => string;
  updateTaxCheck: (id: string, patch: Partial<Omit<TaxCheck, "id">>) => void;
  toggleTaxCheck: (id: string) => void;
  deleteTaxCheck: (id: string) => void;

  setFiling: (key: string, done: boolean, memo?: string) => void;

  addInquiry: (input: Omit<CrmInquiry, "id" | "stage" | "createdAt" | "updatedAt" | "history" | "sample"> & { ticket?: string }) => string;
  updateInquiry: (id: string, patch: Partial<Omit<CrmInquiry, "id" | "history" | "createdAt">>) => void;
  setInquiryStage: (id: string, stage: CrmStage) => void;
  advanceInquiry: (id: string) => void;
  deleteInquiry: (id: string) => void;
  resetCrmToSamples: () => void;

  exportJSON: () => string;
  importJSON: (raw: string) => { ok: boolean; error?: string };
  resetToSamples: () => void;
}

const uid = (prefix: string) =>
  `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

const clean = (v: unknown, max: number): string => String(v ?? "").trim().slice(0, max);
const money = (v: unknown): number => {
  const n = typeof v === "number" ? v : Number(String(v ?? "").replace(/[^0-9.-]/g, ""));
  return Number.isFinite(n) ? Math.max(0, Math.round(n)) : 0;
};

export const useBiz = create<BizState>()(
  persist(
    (set, get) => ({
      hydrated: false,
      owners: SEED_OWNERS,
      businesses: SEED_BUSINESSES,
      branches: SEED_BRANCHES,
      branchPerf: SEED_BRANCH_PERF,
      partners: SEED_PARTNERS,
      payroll: SEED_PAYROLL,
      monthly: SEED_MONTHLY,
      policies: SEED_POLICIES,
      taxChecks: SEED_TAX_CHECKS,
      filings: {},
      crm: SEED_CRM,

      setHydrated: (v) => set({ hydrated: v }),

      /* ── 대표자 ── */
      addOwner: (input) => {
        const id = uid("own");
        const owner: Owner = {
          id,
          name: clean(input.name, 30) || "대표자 (직접 입력)",
          role: input.role === "self" ? "self" : "partner",
          note: clean(input.note, 200) || undefined,
          createdAt: new Date().toISOString(),
        };
        set((s) => ({ owners: [...s.owners, owner] }));
        return id;
      },
      updateOwner: (id, patch) =>
        set((s) => ({
          owners: s.owners.map((o) =>
            o.id === id
              ? {
                  ...o,
                  ...patch,
                  name: patch.name !== undefined ? clean(patch.name, 30) || o.name : o.name,
                  note: patch.note !== undefined ? clean(patch.note, 200) || undefined : o.note,
                }
              : o,
          ),
        })),
      deleteOwner: (id) => {
        const used = get().businesses.some((b) => b.ownerId === id);
        if (used) return { ok: false, reason: "이 대표자 명의 사업체가 있어 삭제할 수 없습니다. 사업체를 먼저 정리해 주세요." };
        set((s) => ({ owners: s.owners.filter((o) => o.id !== id) }));
        return { ok: true };
      },

      /* ── 사업체 ── */
      addBusiness: (input) => {
        const id = uid("biz");
        const biz: Business = {
          ...input,
          id,
          name: clean(input.name, 40) || "새 사업체",
          color: input.color || "#C9A97C",
          memo: clean(input.memo, 300) || undefined,
          createdAt: new Date().toISOString(),
        };
        set((s) => ({ businesses: [...s.businesses, biz] }));
        return id;
      },
      updateBusiness: (id, patch) =>
        set((s) => ({
          businesses: s.businesses.map((b) =>
            b.id === id
              ? {
                  ...b,
                  ...patch,
                  name: patch.name !== undefined ? clean(patch.name, 40) || b.name : b.name,
                  memo: patch.memo !== undefined ? clean(patch.memo, 300) || undefined : b.memo,
                  openingDate: patch.openingDate !== undefined ? clean(patch.openingDate, 10) || undefined : b.openingDate,
                }
              : b,
          ),
        })),
      deleteBusiness: (id) => {
        // 사업체에 묶인 지점·기사님·지급·월간 집계도 함께 정리합니다.
        const partnerIds = get().partners.filter((p) => p.businessId === id).map((p) => p.id);
        const branchIds = get().branches.filter((b) => b.businessId === id).map((b) => b.id);
        set((s) => ({
          businesses: s.businesses.filter((b) => b.id !== id),
          branches: s.branches.filter((b) => b.businessId !== id),
          branchPerf: s.branchPerf.filter((bp) => !branchIds.includes(bp.branchId)),
          partners: s.partners.filter((p) => p.businessId !== id),
          payroll: s.payroll.filter((p) => !partnerIds.includes(p.partnerId)),
          monthly: s.monthly.filter((m) => m.businessId !== id),
          crm: s.crm.map((c) => (c.businessId === id ? { ...c, businessId: undefined } : c)),
        }));
      },

      /* ── 지점 ── */
      addBranch: (input) => {
        const id = uid("br");
        const branch: Branch = {
          ...input,
          id,
          name: clean(input.name, 40) || "새 지점",
          manager: clean(input.manager, 30) || "담당자 미정",
          region: clean(input.region, 60) || undefined,
          memo: clean(input.memo, 500) || undefined,
          createdAt: new Date().toISOString(),
        };
        set((s) => ({ branches: [...s.branches, branch] }));
        return id;
      },
      updateBranch: (id, patch) =>
        set((s) => ({
          branches: s.branches.map((b) =>
            b.id === id
              ? {
                  ...b,
                  ...patch,
                  name: patch.name !== undefined ? clean(patch.name, 40) || b.name : b.name,
                  manager: patch.manager !== undefined ? clean(patch.manager, 30) || b.manager : b.manager,
                  region: patch.region !== undefined ? clean(patch.region, 60) || undefined : b.region,
                  memo: patch.memo !== undefined ? clean(patch.memo, 500) || undefined : b.memo,
                }
              : b,
          ),
        })),
      deleteBranch: (id) =>
        set((s) => ({
          branches: s.branches.filter((b) => b.id !== id),
          branchPerf: s.branchPerf.filter((p) => p.branchId !== id),
          partners: s.partners.map((p) => (p.branchId === id ? { ...p, branchId: undefined } : p)),
        })),

      setBranchPerf: (branchId, month, patch) =>
        set((s) => {
          const id = `bp-${branchId}-${month}`;
          const found = s.branchPerf.find((p) => p.branchId === branchId && p.month === month);
          if (found) {
            return {
              branchPerf: s.branchPerf.map((p) =>
                p.id === found.id
                  ? {
                      ...p,
                      jobs: patch.jobs !== undefined ? Math.max(0, Math.round(patch.jobs)) : p.jobs,
                      revenue: patch.revenue !== undefined ? money(patch.revenue) : p.revenue,
                      memo: patch.memo !== undefined ? clean(patch.memo, 200) || undefined : p.memo,
                      updatedAt: new Date().toISOString(),
                    }
                  : p,
              ),
            };
          }
          return {
            branchPerf: [
              ...s.branchPerf,
              {
                id,
                branchId,
                month,
                jobs: patch.jobs !== undefined ? Math.max(0, Math.round(patch.jobs)) : 0,
                revenue: money(patch.revenue),
                memo: clean(patch.memo, 200) || undefined,
                updatedAt: new Date().toISOString(),
              },
            ],
          };
        }),

      /* ── 파트너 기사님 ── */
      addPartner: (input) => {
        const id = uid("pt");
        const partner: Partner = {
          ...input,
          id,
          alias: clean(input.alias, 30) || "기사 (직접 입력)",
          memo: clean(input.memo, 300) || undefined,
          createdAt: new Date().toISOString(),
        };
        set((s) => ({ partners: [...s.partners, partner] }));
        return id;
      },
      updatePartner: (id, patch) =>
        set((s) => ({
          partners: s.partners.map((p) =>
            p.id === id
              ? {
                  ...p,
                  ...patch,
                  alias: patch.alias !== undefined ? clean(patch.alias, 30) || p.alias : p.alias,
                  memo: patch.memo !== undefined ? clean(patch.memo, 300) || undefined : p.memo,
                }
              : p,
          ),
        })),
      deletePartner: (id) =>
        set((s) => ({
          partners: s.partners.filter((p) => p.id !== id),
          payroll: s.payroll.filter((p) => p.partnerId !== id),
        })),

      setPayroll: (partnerId, month, patch) =>
        set((s) => {
          const found = s.payroll.find((p) => p.partnerId === partnerId && p.month === month);
          if (found) {
            return {
              payroll: s.payroll.map((p) =>
                p.id === found.id
                  ? {
                      ...p,
                      amount: patch.amount !== undefined ? money(patch.amount) : p.amount,
                      filed: patch.filed !== undefined ? patch.filed : p.filed,
                      memo: patch.memo !== undefined ? clean(patch.memo, 200) || undefined : p.memo,
                      updatedAt: new Date().toISOString(),
                    }
                  : p,
              ),
            };
          }
          return {
            payroll: [
              ...s.payroll,
              {
                id: `pay-${partnerId}-${month}`,
                partnerId,
                month,
                amount: patch.amount !== undefined ? money(patch.amount) : 0,
                filed: Boolean(patch.filed),
                memo: clean(patch.memo, 200) || undefined,
                updatedAt: new Date().toISOString(),
              },
            ],
          };
        }),

      /* ── 월간 매입·매출 ── */
      setMonthly: (businessId, month, patch) =>
        set((s) => {
          const found = s.monthly.find((m) => m.businessId === businessId && m.month === month);
          if (found) {
            return {
              monthly: s.monthly.map((m) =>
                m.id === found.id
                  ? {
                      ...m,
                      revenue: patch.revenue !== undefined ? money(patch.revenue) : m.revenue,
                      purchase: patch.purchase !== undefined ? money(patch.purchase) : m.purchase,
                      laborManual: patch.laborManual !== undefined ? money(patch.laborManual) : m.laborManual,
                      memo: patch.memo !== undefined ? clean(patch.memo, 200) || undefined : m.memo,
                      updatedAt: new Date().toISOString(),
                    }
                  : m,
              ),
            };
          }
          return {
            monthly: [
              ...s.monthly,
              {
                id: `mo-${businessId}-${month}`,
                businessId,
                month,
                revenue: patch.revenue !== undefined ? money(patch.revenue) : 0,
                purchase: patch.purchase !== undefined ? money(patch.purchase) : 0,
                laborManual: patch.laborManual !== undefined ? money(patch.laborManual) : 0,
                memo: clean(patch.memo, 200) || undefined,
                updatedAt: new Date().toISOString(),
              },
            ],
          };
        }),

      /* ── 정책·법인 혜택 ── */
      addPolicy: (input) => {
        const id = uid("pol");
        const item: PolicyItem = {
          ...input,
          id,
          title: clean(input.title, 120) || "새 지원 항목",
          due: clean(input.due, 60) || "기한 미정",
          memo: clean(input.memo, 400) || undefined,
        };
        set((s) => ({ policies: [item, ...s.policies] }));
        return id;
      },
      updatePolicy: (id, patch) =>
        set((s) => ({
          policies: s.policies.map((p) =>
            p.id === id
              ? {
                  ...p,
                  ...patch,
                  title: patch.title !== undefined ? clean(patch.title, 120) || p.title : p.title,
                  due: patch.due !== undefined ? clean(patch.due, 60) || "기한 미정" : p.due,
                  memo: patch.memo !== undefined ? clean(patch.memo, 400) || undefined : p.memo,
                }
              : p,
          ),
        })),
      setPolicyStatus: (id, status) =>
        set((s) => ({ policies: s.policies.map((p) => (p.id === id ? { ...p, status } : p)) })),
      deletePolicy: (id) => set((s) => ({ policies: s.policies.filter((p) => p.id !== id) })),

      /* ── 세무 체크리스트 ── */
      addTaxCheck: (input) => {
        const id = uid("chk");
        const item: TaxCheck = {
          ...input,
          id,
          title: clean(input.title, 120) || "새 체크 항목",
          detail: clean(input.detail, 400) || undefined,
          memo: clean(input.memo, 300) || undefined,
          done: Boolean(input.done),
          custom: true,
        };
        set((s) => ({ taxChecks: [...s.taxChecks, item] }));
        return id;
      },
      updateTaxCheck: (id, patch) =>
        set((s) => ({
          taxChecks: s.taxChecks.map((c) =>
            c.id === id
              ? {
                  ...c,
                  ...patch,
                  title: patch.title !== undefined ? clean(patch.title, 120) || c.title : c.title,
                  detail: patch.detail !== undefined ? clean(patch.detail, 400) || undefined : c.detail,
                  memo: patch.memo !== undefined ? clean(patch.memo, 300) || undefined : c.memo,
                }
              : c,
          ),
        })),
      toggleTaxCheck: (id) =>
        set((s) => ({ taxChecks: s.taxChecks.map((c) => (c.id === id ? { ...c, done: !c.done } : c)) })),
      deleteTaxCheck: (id) => set((s) => ({ taxChecks: s.taxChecks.filter((c) => c.id !== id) })),

      /* ── 신고 여부 ── */
      setFiling: (key, done, memo) =>
        set((s) => ({
          filings: {
            ...s.filings,
            [key]: { done, at: done ? new Date().toISOString() : undefined, memo: memo ?? s.filings[key]?.memo },
          },
        })),

      /* ── B2B CRM ── */
      addInquiry: (input) => {
        const id = uid("crm");
        const now = new Date().toISOString();
        const item: CrmInquiry = {
          ...input,
          id,
          org: clean(input.org, 60) || "이름 없는 고객",
          contact: clean(input.contact, 30) || "담당자 미정",
          phone: clean(input.phone, 20),
          email: clean(input.email, 80) || undefined,
          site: clean(input.site, 60) || undefined,
          ticket: clean(input.ticket, 30) || undefined,
          types: Array.isArray(input.types) ? input.types.slice(0, 5) : [],
          units: Math.max(1, Math.round(Number(input.units) || 1)),
          hopeDate: clean(input.hopeDate, 10) || undefined,
          amount: input.amount !== undefined ? money(input.amount) : undefined,
          message: clean(input.message, 1000) || undefined,
          businessId: input.businessId || undefined,
          stage: "inquiry",
          createdAt: now,
          updatedAt: now,
          history: [{ at: now, from: null, to: "inquiry" }],
        };
        set((s) => ({ crm: [item, ...s.crm] }));
        return id;
      },
      updateInquiry: (id, patch) =>
        set((s) => ({
          crm: s.crm.map((i) =>
            i.id === id
              ? {
                  ...i,
                  ...patch,
                  org: patch.org !== undefined ? clean(patch.org, 60) || i.org : i.org,
                  contact: patch.contact !== undefined ? clean(patch.contact, 30) || i.contact : i.contact,
                  phone: patch.phone !== undefined ? clean(patch.phone, 20) : i.phone,
                  email: patch.email !== undefined ? clean(patch.email, 80) || undefined : i.email,
                  site: patch.site !== undefined ? clean(patch.site, 60) || undefined : i.site,
                  ticket: patch.ticket !== undefined ? clean(patch.ticket, 30) || undefined : i.ticket,
                  hopeDate: patch.hopeDate !== undefined ? clean(patch.hopeDate, 10) || undefined : i.hopeDate,
                  amount: patch.amount !== undefined ? money(patch.amount) : i.amount,
                  message: patch.message !== undefined ? clean(patch.message, 1000) || undefined : i.message,
                  units: patch.units !== undefined ? Math.max(1, Math.round(Number(patch.units) || i.units)) : i.units,
                  updatedAt: new Date().toISOString(),
                }
              : i,
          ),
        })),
      setInquiryStage: (id, stage) =>
        set((s) => {
          const now = new Date().toISOString();
          return {
            crm: s.crm.map((i) =>
              i.id === id && i.stage !== stage
                ? {
                    ...i,
                    stage,
                    updatedAt: now,
                    completedAt: stage === "done" ? now : undefined,
                    history: [...i.history, { at: now, from: i.stage, to: stage }],
                  }
                : i,
            ),
          };
        }),
      advanceInquiry: (id) => {
        const item = get().crm.find((i) => i.id === id);
        const next = item ? nextStage(item.stage) : null;
        if (item && next) get().setInquiryStage(id, next);
      },
      deleteInquiry: (id) => set((s) => ({ crm: s.crm.filter((i) => i.id !== id) })),
      resetCrmToSamples: () => set({ crm: SEED_CRM }),

      /* ── 백업 ── */
      exportJSON: () => {
        const s = get();
        const payload = {
          app: "pickle-office-biz",
          version: 1,
          exportedAt: new Date().toISOString(),
          note: "수호 비서실 경영·세무 데이터 — 이 파일에는 직접 입력한 민감 정보가 들어 있을 수 있습니다. 안전한 곳에 보관하세요.",
          data: {
            owners: s.owners,
            businesses: s.businesses,
            branches: s.branches,
            branchPerf: s.branchPerf,
            partners: s.partners,
            payroll: s.payroll,
            monthly: s.monthly,
            policies: s.policies,
            taxChecks: s.taxChecks,
            filings: s.filings,
            crm: s.crm,
          },
        };
        return JSON.stringify(payload, null, 2);
      },
      importJSON: (raw) => {
        let parsed: any;
        try {
          parsed = JSON.parse(raw);
        } catch {
          return { ok: false, error: "JSON 파일을 읽지 못했습니다. 내보내기한 백업 파일인지 확인해 주세요." };
        }
        const data = parsed?.data ?? parsed;
        if (!data || !Array.isArray(data.businesses) || !Array.isArray(data.owners)) {
          return { ok: false, error: "백업 형식이 아닙니다. 사업체·대표자 목록이 없습니다." };
        }
        const arr = <T,>(v: any): T[] => (Array.isArray(v) ? (v as T[]) : []);
        set({
          owners: arr<Owner>(data.owners),
          businesses: arr<Business>(data.businesses),
          branches: arr<Branch>(data.branches),
          branchPerf: arr<BranchPerf>(data.branchPerf),
          partners: arr<Partner>(data.partners),
          payroll: arr<PayrollEntry>(data.payroll),
          monthly: arr<MonthlyRecord>(data.monthly),
          policies: arr<PolicyItem>(data.policies),
          taxChecks: arr<TaxCheck>(data.taxChecks),
          filings: data.filings && typeof data.filings === "object" ? (data.filings as Record<string, FilingRecord>) : {},
          crm: Array.isArray(data.crm) ? (data.crm as CrmInquiry[]) : get().crm,
        });
        return { ok: true };
      },
      resetToSamples: () =>
        set({
          owners: SEED_OWNERS,
          businesses: SEED_BUSINESSES,
          branches: SEED_BRANCHES,
          branchPerf: SEED_BRANCH_PERF,
          partners: SEED_PARTNERS,
          payroll: SEED_PAYROLL,
          monthly: SEED_MONTHLY,
          policies: SEED_POLICIES,
          taxChecks: SEED_TAX_CHECKS,
          filings: {},
          crm: SEED_CRM,
        }),
    }),
    {
      name: "pickle-office-biz-v1",
      version: 1,
      skipHydration: true,
      partialize: (s) => ({
        owners: s.owners,
        businesses: s.businesses,
        branches: s.branches,
        branchPerf: s.branchPerf,
        partners: s.partners,
        payroll: s.payroll,
        monthly: s.monthly,
        policies: s.policies,
        taxChecks: s.taxChecks,
        filings: s.filings,
        crm: s.crm,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHydrated(true);
      },
    },
  ),
);
