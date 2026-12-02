/**
 * B2B CRM 최소판 — 고객·현장 작업건·견적 문의 데이터.
 *
 * ⚠️ 실제 고객 실명·연락처·주소·매출은 서버·공개 DB로 보내지 않습니다.
 *    모든 값은 `pickle-office-biz-v1` localStorage에만 저장되고,
 *    백업은 사용자가 직접 내려받는 JSON 파일로만 나갑니다.
 *    아래 SEED는 전부 가상의 샘플입니다.
 */

export type CrmStage = "inquiry" | "quoted" | "scheduled" | "done";

export const CRM_STAGES: { id: CrmStage; label: string; short: string; tone: string }[] = [
  { id: "inquiry", label: "문의접수", short: "문의", tone: "bg-[#F3EDE2] text-[#8A6A3A]" },
  { id: "quoted", label: "견적발송", short: "견적", tone: "bg-rose-100 text-rose-700" },
  { id: "scheduled", label: "일정확정", short: "일정", tone: "bg-sand-100 text-[#7A5A24]" },
  { id: "done", label: "완료", short: "완료", tone: "bg-sage-100 text-sage-700" },
];

export const stageIndex = (s: CrmStage) => CRM_STAGES.findIndex((x) => x.id === s);
export const stageMeta = (s: CrmStage) => CRM_STAGES[stageIndex(s)] ?? CRM_STAGES[0];

export const CRM_TYPES = ["벽걸이", "스탠드", "4way 시스템", "원형 360", "매립덕트"] as const;

export type CrmHistory = { at: string; from: CrmStage | null; to: CrmStage };

export type CrmInquiry = {
  id: string;
  ticket?: string;
  org: string;
  contact: string;
  phone: string;
  email?: string;
  site?: string;
  types: string[];
  units: number;
  hopeDate?: string;
  amount?: number;
  businessId?: string;
  message?: string;
  stage: CrmStage;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
  sample?: boolean;
  history: CrmHistory[];
};

const iso = (d: string) => `${d}T09:00:00.000Z`;

/** 전부 가상 샘플 — 실제 고객 정보가 아닙니다. */
export const SEED_CRM: CrmInquiry[] = [
  {
    id: "crm-sample-1",
    ticket: "NH-SAMPLE-1001",
    org: "판교 IT 기업 A사",
    contact: "김담당",
    phone: "010-0000-0001",
    email: "sample-a@example.com",
    site: "본관 3~5층",
    types: ["4way 시스템"],
    units: 12,
    hopeDate: "2026-12-15",
    message: "주말 작업 희망, 서버실 인근 무진동 요청. 샘플 데이터입니다.",
    stage: "inquiry",
    createdAt: iso("2026-12-01"),
    updatedAt: iso("2026-12-01"),
    sample: true,
    history: [{ at: iso("2026-12-01"), from: null, to: "inquiry" }],
  },
  {
    id: "crm-sample-2",
    ticket: "NH-SAMPLE-1002",
    org: "공공기관 B",
    contact: "이총무",
    phone: "010-0000-0002",
    site: "민원동 전체",
    types: ["매립덕트"],
    units: 10,
    hopeDate: "2026-12-20",
    amount: 3000000,
    message: "S2B 계약 절차 문의. 야간 작업 가능 여부 확인 요청. 샘플 데이터입니다.",
    stage: "quoted",
    createdAt: iso("2026-11-29"),
    updatedAt: iso("2026-12-01"),
    sample: true,
    history: [
      { at: iso("2026-11-29"), from: null, to: "inquiry" },
      { at: iso("2026-12-01"), from: "inquiry", to: "quoted" },
    ],
  },
  {
    id: "crm-sample-3",
    ticket: "NH-SAMPLE-1003",
    org: "대형 입시학원 C",
    contact: "박실장",
    phone: "010-0000-0003",
    site: "강의동 2~4층",
    types: ["4way 시스템", "스탠드"],
    units: 16,
    hopeDate: "2026-12-14",
    amount: 2600000,
    message: "일요일 하루 작업 희망, 개강 전 완료 필요. 샘플 데이터입니다.",
    stage: "scheduled",
    createdAt: iso("2026-11-26"),
    updatedAt: iso("2026-12-02"),
    sample: true,
    history: [
      { at: iso("2026-11-26"), from: null, to: "inquiry" },
      { at: iso("2026-11-28"), from: "inquiry", to: "quoted" },
      { at: iso("2026-12-02"), from: "quoted", to: "scheduled" },
    ],
  },
  {
    id: "crm-sample-4",
    ticket: "NH-SAMPLE-1004",
    org: "요양병원 D",
    contact: "최과장",
    phone: "010-0000-0004",
    site: "3~4병동",
    types: ["벽걸이"],
    units: 22,
    hopeDate: "2026-11-28",
    amount: 1980000,
    message: "병동별 순차 작업, 감염관리 담당자 입회. 샘플 데이터입니다.",
    stage: "done",
    createdAt: iso("2026-11-18"),
    updatedAt: iso("2026-11-28"),
    completedAt: iso("2026-11-28"),
    sample: true,
    history: [
      { at: iso("2026-11-18"), from: null, to: "inquiry" },
      { at: iso("2026-11-19"), from: "inquiry", to: "quoted" },
      { at: iso("2026-11-21"), from: "quoted", to: "scheduled" },
      { at: iso("2026-11-28"), from: "scheduled", to: "done" },
    ],
  },
  {
    id: "crm-sample-5",
    org: "물류센터 E",
    contact: "정담당",
    phone: "010-0000-0005",
    site: "사무동",
    types: ["4way 시스템", "벽걸이"],
    units: 15,
    message: "층고가 높아 고소작업 필요. 샘플 데이터입니다.",
    stage: "inquiry",
    createdAt: iso("2026-12-02"),
    updatedAt: iso("2026-12-02"),
    sample: true,
    history: [{ at: iso("2026-12-02"), from: null, to: "inquiry" }],
  },
];

export const crmDate = (v?: string) => (v ? v.slice(0, 10).replace(/-/g, ".") : "");
export const crmDay = (v?: string) => (v ? v.slice(5, 10).replace("-", ".") : "");

export const crmStageCounts = (list: CrmInquiry[]) =>
  CRM_STAGES.reduce<Record<CrmStage, number>>(
    (acc, s) => ({ ...acc, [s.id]: list.filter((i) => i.stage === s.id).length }),
    { inquiry: 0, quoted: 0, scheduled: 0, done: 0 },
  );

export const nextStage = (s: CrmStage): CrmStage | null =>
  s === "inquiry" ? "quoted" : s === "quoted" ? "scheduled" : s === "scheduled" ? "done" : null;
export const prevStage = (s: CrmStage): CrmStage | null =>
  s === "done" ? "scheduled" : s === "scheduled" ? "quoted" : s === "quoted" ? "inquiry" : null;
