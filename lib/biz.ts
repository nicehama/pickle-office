"use client";

/**
 * 경영·세무·지점·파트너 관리 데이터 모델과 샘플 시드.
 *
 * ⚠️ 보안 원칙
 * - 이 파일에는 실제 지점 주소, 실제 기사님 실명·연락처, 실제 매출·계좌, 비공개 거래처·단가를
 *   절대 넣지 않습니다. 화면에 보이는 값은 모두 `[샘플]`이 붙은 예시입니다.
 * - 사용자가 입력한 값은 브라우저 localStorage(lib/biz-store.ts)에만 저장되고
 *   어떤 서버 API로도 전송하지 않습니다.
 */

/* ────────────────────────── 대표자 / 사업체 ────────────────────────── */

export type OwnerRole = "self" | "partner";

export interface Owner {
  id: string;
  name: string;
  role: OwnerRole;
  note?: string;
  sample?: boolean;
  createdAt: string;
}

export type EntityKind = "corp" | "personal" | "academy" | "other";
export type VatMode = "general" | "simplified" | "exempt";

export const ENTITY_KIND_META: Record<EntityKind, { label: string; short: string; icon: string }> = {
  corp: { label: "법인", short: "법인", icon: "🏛" },
  personal: { label: "개인사업자", short: "개인", icon: "🧑‍💼" },
  academy: { label: "학원", short: "학원", icon: "🎓" },
  other: { label: "기타 사업체", short: "기타", icon: "📁" },
};

export const VAT_MODE_META: Record<VatMode, { label: string; short: string }> = {
  general: { label: "일반과세 (부가세 4회 신고)", short: "일반과세" },
  simplified: { label: "간이과세 (연 1회 신고)", short: "간이과세" },
  exempt: { label: "면세 (부가세 면세)", short: "면세" },
};

export interface Business {
  id: string;
  name: string;
  ownerId: string;
  kind: EntityKind;
  vatMode: VatMode;
  /** 개업일(YYYY-MM-DD). 없으면 빈 값 */
  openingDate?: string;
  color: string;
  memo?: string;
  sample?: boolean;
  createdAt: string;
}

export const BIZ_COLORS = ["#8FAE85", "#C9A97C", "#5F86A0", "#C98B97", "#9B8AA6", "#7FA7A0"];

/* ────────────────────────── 지점 ────────────────────────── */

export interface Branch {
  id: string;
  name: string;
  businessId: string;
  manager: string;
  region?: string;
  memo?: string;
  active: boolean;
  sample?: boolean;
  createdAt: string;
}

export interface BranchPerf {
  id: string;
  branchId: string;
  /** YYYY-MM */
  month: string;
  jobs: number;
  revenue: number;
  memo?: string;
  updatedAt: string;
}

/* ────────────────────────── 파트너 기사님 · 인건비 ────────────────────────── */

export type SettlementType = "business33" | "daily" | "employee";

export const SETTLEMENT_META: Record<
  SettlementType,
  { label: string; short: string; tone: "sand" | "rose" | "sage" | "sky" | "plain"; note: string }
> = {
  business33: {
    label: "3.3% 사업소득 (프리랜서)",
    short: "3.3% 사업소득",
    tone: "sand",
    note: "지급액의 3.3%(소득세 3% + 지방소득세 0.3%)를 원천징수해 매월 10일 신고합니다.",
  },
  daily: {
    label: "일용직 (일급)",
    short: "일용직",
    tone: "sky",
    note: "일용근로소득 지급명세서를 다음 달 10일까지 제출합니다.",
  },
  employee: {
    label: "4대보험 직원",
    short: "4대보험 직원",
    tone: "sage",
    note: "근로소득 원천세·4대보험료를 매월 10일 신고·납부합니다.",
  },
};

export interface Partner {
  id: string;
  /** 별칭으로 관리 — 실제 실명은 직접 입력하되 이 기기에만 저장됩니다. */
  alias: string;
  businessId: string;
  branchId?: string;
  settlement: SettlementType;
  active: boolean;
  memo?: string;
  sample?: boolean;
  createdAt: string;
}

export interface PayrollEntry {
  id: string;
  partnerId: string;
  /** YYYY-MM */
  month: string;
  /** 세전 지급액 */
  amount: number;
  /** 원천세 신고 여부 */
  filed: boolean;
  memo?: string;
  updatedAt: string;
}

/* ────────────────────────── 매입·매출·인건비 월간 집계 ────────────────────────── */

export interface MonthlyRecord {
  id: string;
  businessId: string;
  month: string;
  revenue: number;
  purchase: number;
  /** 기사님 지급액 외 기타 인건비(급여·4대보험 회사부담 등) */
  laborManual: number;
  memo?: string;
  updatedAt: string;
}

/* ────────────────────────── 법인 혜택·정책 ────────────────────────── */

export type PolicyStatus = "unknown" | "preparing" | "applied" | "na";
export type PolicyCategory = "fund" | "tax" | "hire" | "cert" | "ip" | "etc";

export const POLICY_STATUS_META: Record<PolicyStatus, { label: string; tone: "plain" | "sand" | "sage" | "sky"; icon: string }> = {
  unknown: { label: "미확인", tone: "plain", icon: "○" },
  preparing: { label: "준비중", tone: "sand", icon: "◐" },
  applied: { label: "신청완료", tone: "sage", icon: "●" },
  na: { label: "해당없음", tone: "sky", icon: "—" },
};

export const POLICY_CATEGORY_META: Record<PolicyCategory, { label: string; icon: string }> = {
  fund: { label: "정책자금", icon: "💰" },
  tax: { label: "세제 혜택", icon: "🧾" },
  hire: { label: "고용 지원", icon: "🤝" },
  cert: { label: "인증·확인서", icon: "📜" },
  ip: { label: "지식재산", icon: "💡" },
  etc: { label: "기타 지원", icon: "📌" },
};

export interface PolicyItem {
  id: string;
  title: string;
  category: PolicyCategory;
  /** 대상 사업체 id 또는 "all" */
  target: string;
  due: string;
  status: PolicyStatus;
  memo?: string;
  sample?: boolean;
}

/* ────────────────────────── 세무 체크리스트 ────────────────────────── */

export type TaxCheckGroup = "combined" | "corp" | "academy" | "evidence" | "vehicle" | "credit";

export const TAX_CHECK_GROUPS: Record<TaxCheckGroup, { label: string; icon: string; desc: string }> = {
  combined: {
    label: "개인 2곳 합산과세",
    icon: "🧮",
    desc: "개인 쾌적하마 + 최정예홈케어아카데미는 같은 대표자의 종합소득으로 합산 과세됩니다.",
  },
  corp: {
    label: "법인 분리·절세",
    icon: "🏛",
    desc: "(주)쾌적하마는 법인세로 분리되고, 대표이사 급여·경비 배분이 절세 포인트입니다.",
  },
  academy: {
    label: "학원 면세·과세",
    icon: "🎓",
    desc: "학원은 부가세 면세사업자 — 면세수입과 과세수입을 구분해 신고해야 합니다.",
  },
  evidence: {
    label: "적격증빙",
    icon: "🧾",
    desc: "사업체 간 거래도 세금계산서·계산서·카드 등 적격증빙이 있어야 비용으로 인정됩니다.",
  },
  vehicle: {
    label: "차량·경비",
    icon: "🚚",
    desc: "업무용 차량 비용, 사무실·창고 경비의 사업체 귀속을 정리합니다.",
  },
  credit: {
    label: "세액공제",
    icon: "💎",
    desc: "고용·연구·설비 투자 세액공제와 감면 요건을 챙깁니다.",
  },
};

export interface TaxCheck {
  id: string;
  group: TaxCheckGroup;
  title: string;
  detail?: string;
  /** 관련 사업체 id 또는 "all" */
  target: string;
  done: boolean;
  memo?: string;
  custom?: boolean;
}

/* ────────────────────────── 세금 일정 ────────────────────────── */

export type TaxEventType = "vat" | "corp" | "corpPre" | "income" | "withholding" | "academy";

export interface TaxEvent {
  key: string;
  type: TaxEventType;
  date: string; // YYYY-MM-DD
  title: string;
  detail: string;
  businessId: string;
}

export const TAX_TYPE_META: Record<TaxEventType, { label: string; color: string; icon: string }> = {
  vat: { label: "부가세", color: "#5F86A0", icon: "🧾" },
  corp: { label: "법인세", color: "#8F5863", icon: "🏛" },
  corpPre: { label: "법인세 중간예납", color: "#B2717D", icon: "🏛" },
  income: { label: "종합소득세", color: "#8A6A3A", icon: "🧑‍💼" },
  withholding: { label: "원천세·인건비", color: "#5F7C58", icon: "👷" },
  academy: { label: "학원 사업장현황", color: "#9B8AA6", icon: "🎓" },
};

/* ────────────────────────── 계산 도우미 ────────────────────────── */

export const won = (n: number): string => `${Math.round(n).toLocaleString("ko-KR")}원`;

export const wonShort = (n: number): string => {
  const abs = Math.abs(n);
  if (abs >= 100000000) return `${(n / 100000000).toFixed(abs >= 1000000000 ? 0 : 1)}억`;
  if (abs >= 10000) return `${Math.round(n / 10000).toLocaleString("ko-KR")}만`;
  return n.toLocaleString("ko-KR");
};

export const num = (v: number): string => Math.round(v).toLocaleString("ko-KR");

export function monthLabel(month: string): string {
  // "2026-11" → "2026년 11월"
  const [y, m] = month.split("-");
  return `${y}년 ${Number(m)}월`;
}

export function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function recentMonths(count: number, endMonth?: string): string[] {
  const end = endMonth ?? todayMonth();
  return Array.from({ length: count }, (_, i) => shiftMonth(end, -(count - 1 - i)));
}

export function todayISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function todayMonth(): string {
  return todayISO().slice(0, 7);
}

/** 오늘 기준 남은 일수 (양수 = 남음, 0 = 오늘, 음수 = 지남) */
export function dday(dateISO: string, base = todayISO()): number {
  const a = new Date(`${dateISO}T00:00:00`);
  const b = new Date(`${base}T00:00:00`);
  return Math.round((a.getTime() - b.getTime()) / 86400000);
}

export function ddayLabel(dateISO: string, base = todayISO()): string {
  const n = dday(dateISO, base);
  if (n === 0) return "D-day";
  if (n > 0) return `D-${n}`;
  return `${Math.abs(n)}일 지남`;
}

export function settlementTax(amount: number, type: SettlementType): number {
  // 3.3% 사업소득 원천징수 추정액 (소득세 3% + 지방소득세 0.3%). 일용직·직원은 별도 계산.
  if (type !== "business33") return 0;
  return Math.round(amount * 0.033);
}

/* ────────────────────────── 세금 일정 생성 ────────────────────────── */

/**
 * 사업체·기사님 등록 상태로 연간 세무 일정을 만듭니다.
 * - 부가세: 일반과세·법인 1/4/7/10월 25일, 간이과세 1월 25일, 면세 없음
 * - 법인세: 3/31 (12월 결산), 중간예납 8/31
 * - 종합소득세: 5/31 (개인·학원)
 * - 원천세: 기사님·직원이 등록된 사업체마다 매월 10일
 * - 학원 면세사업자 사업장현황신고: 다음 해 2/10
 */
export function buildTaxEvents(businesses: Business[], partners: Partner[], year: number): TaxEvent[] {
  const events: TaxEvent[] = [];
  const withPayroll = new Set(partners.filter((p) => p.active).map((p) => p.businessId));

  for (const b of businesses) {
    const opening = b.openingDate ? new Date(`${b.openingDate}T00:00:00`) : null;
    const notYetOpen = (dateISO: string) => (opening ? new Date(`${dateISO}T00:00:00`) < opening : false);
    const push = (type: TaxEventType, date: string, title: string, detail: string) => {
      if (notYetOpen(date)) return;
      events.push({ key: `${type}:${b.id}:${date}`, type, date, title, detail, businessId: b.id });
    };

    if (b.vatMode === "general") {
      ["01-25", "04-25", "07-25", "10-25"].forEach((md) => {
        const date = `${year}-${md}`;
        push("vat", date, "부가세 신고·납부", "직전 과세기간 매출·매입 세금계산서 합계로 신고 (전자신고 시 1~2일 연장)");
      });
    } else if (b.vatMode === "simplified") {
      push("vat", `${year}-01-25`, "간이과세 부가세 신고", "직전 연도 연간 매출·매입으로 1회 신고");
    }

    if (b.kind === "corp") {
      push("corp", `${year}-03-31`, "법인세 신고·납부", "12월 결산 법인 — 직전 사업연도 법인세 신고");
      push("corpPre", `${year}-08-31`, "법인세 중간예납", "직전 사업연도 법인세의 1/2 또는 가결산 기준");
    }

    if (b.kind === "personal" || b.kind === "academy") {
      push(
        "income",
        `${year}-05-31`,
        "종합소득세 신고",
        b.kind === "academy"
          ? "학원(면세) 사업소득 + 다른 개인사업체 소득을 합산해 신고"
          : "같은 대표자의 개인사업체 소득을 모두 합산해 신고",
      );
    }

    if (b.kind === "academy") {
      push(
        "academy",
        `${year}-02-10`,
        "면세사업자 사업장현황신고",
        "직전 연도 면세수입(수강료 등)과 과세수입을 구분해 신고",
      );
    }

    if (withPayroll.has(b.id)) {
      for (let m = 1; m <= 12; m += 1) {
        const date = `${year}-${String(m).padStart(2, "0")}-10`;
        push("withholding", date, "원천세·인건비 신고", "기사님·직원 지급 내역 원천세 신고·납부 및 지급명세서 제출");
      }
    }
  }

  return events.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

/** 세무 보고용 요약 문구 — 복사 버튼으로 클립보드에 담깁니다. */
export function buildTaxReport({
  scopeLabel,
  month,
  rows,
  withholding,
}: {
  scopeLabel: string;
  month: string;
  rows: { name: string; revenue: number; purchase: number; labor: number; payable: number }[];
  withholding: number;
}): string {
  const total = rows.reduce(
    (a, r) => ({
      revenue: a.revenue + r.revenue,
      purchase: a.purchase + r.purchase,
      labor: a.labor + r.labor,
      payable: a.payable + r.payable,
    }),
    { revenue: 0, purchase: 0, labor: 0, payable: 0 },
  );
  const lines = [
    `[수호 비서실 세무 보고] ${monthLabel(month)} · ${scopeLabel}`,
    "",
    ...rows.map((r) => `· ${r.name}: 매출 ${won(r.revenue)} / 매입 ${won(r.purchase)} / 인건비 ${won(r.labor)}`),
    "",
    `합계 매출 ${won(total.revenue)}`,
    `합계 매입 ${won(total.purchase)}`,
    `합계 인건비 ${won(total.labor)}`,
    `영업이익(매출-매입-인건비) ${won(total.payable)}`,
    `3.3% 원천세 예상(등록 기사님 지급액 기준) ${won(withholding)}`,
    "",
    "※ 이 기기(브라우저)에 입력한 값 기준의 요약입니다. 신고 전 세무대리인 확인이 필요합니다.",
  ];
  return lines.join("\n");
}

/* ────────────────────────── 샘플 시드 ────────────────────────── */

const NOW = "2026-11-30T00:00:00.000Z";

export const SEED_OWNERS: Owner[] = [
  { id: "own-suho", name: "이수호", role: "self", note: "본인 명의 사업체 3곳", createdAt: NOW },
  {
    id: "own-partner-a",
    name: "파트너 대표 A (직접 입력)",
    role: "partner",
    note: "[샘플] 다른 대표자 명의 개인사업체 관리 예시 — 이름·상호를 직접 입력하세요.",
    sample: true,
    createdAt: NOW,
  },
];

export const SEED_BUSINESSES: Business[] = [
  {
    id: "biz-corp",
    name: "(주)쾌적하마",
    ownerId: "own-suho",
    kind: "corp",
    vatMode: "general",
    openingDate: "2026-12-01",
    color: "#8FAE85",
    memo: "2026-12-01 개업 법인 · 법인세 분리",
    sample: false,
    createdAt: NOW,
  },
  {
    id: "biz-personal",
    name: "개인 쾌적하마",
    ownerId: "own-suho",
    kind: "personal",
    vatMode: "general",
    color: "#C9A97C",
    memo: "개인사업자 · 종합소득세 합산",
    sample: false,
    createdAt: NOW,
  },
  {
    id: "biz-academy",
    name: "최정예홈케어아카데미",
    ownerId: "own-suho",
    kind: "academy",
    vatMode: "exempt",
    color: "#5F86A0",
    memo: "학원(면세사업자) · 사업장현황신고 대상",
    sample: false,
    createdAt: NOW,
  },
  {
    id: "biz-partner-a",
    name: "[샘플] 파트너 사업체 A",
    ownerId: "own-partner-a",
    kind: "personal",
    vatMode: "general",
    color: "#9B8AA6",
    memo: "[샘플] 다른 대표자 명의 사업체 예시 — 실제 상호로 수정하거나 삭제하세요.",
    sample: true,
    createdAt: NOW,
  },
];

export const SEED_BRANCHES: Branch[] = [
  {
    id: "br-sample-1",
    name: "[샘플] 동부 지점",
    businessId: "biz-personal",
    manager: "지점장 A",
    region: "서울 동부",
    memo: "[샘플] 실제 지점명·주소는 직접 입력하세요. 이 기기에만 저장됩니다.",
    active: true,
    sample: true,
    createdAt: NOW,
  },
  {
    id: "br-sample-2",
    name: "[샘플] 남부 지점",
    businessId: "biz-corp",
    manager: "지점장 B",
    region: "경기 남부",
    memo: "[샘플] 법인 개업 후 이관할 지점 예시",
    active: true,
    sample: true,
    createdAt: NOW,
  },
];

export const SEED_BRANCH_PERF: BranchPerf[] = [
  { id: "bp-1", branchId: "br-sample-1", month: "2026-10", jobs: 0, revenue: 0, memo: "[샘플] 0으로 시작 — 실제 실적을 입력하세요", updatedAt: NOW },
  { id: "bp-2", branchId: "br-sample-2", month: "2026-10", jobs: 0, revenue: 0, updatedAt: NOW },
];

export const SEED_PARTNERS: Partner[] = [
  {
    id: "pt-sample-1",
    alias: "[샘플] 기사 A",
    businessId: "biz-personal",
    branchId: "br-sample-1",
    settlement: "business33",
    active: true,
    memo: "[샘플] 별칭으로 관리 — 실명·연락처는 직접 입력하며 기기에만 저장됩니다.",
    sample: true,
    createdAt: NOW,
  },
  {
    id: "pt-sample-2",
    alias: "[샘플] 기사 B",
    businessId: "biz-corp",
    branchId: "br-sample-2",
    settlement: "daily",
    active: true,
    memo: "[샘플] 법인 소속 일용직 정산 예시",
    sample: true,
    createdAt: NOW,
  },
];

export const SEED_PAYROLL: PayrollEntry[] = [
  { id: "pay-1", partnerId: "pt-sample-1", month: "2026-10", amount: 0, filed: false, memo: "[샘플] 지급액을 입력하세요", updatedAt: NOW },
  { id: "pay-2", partnerId: "pt-sample-2", month: "2026-10", amount: 0, filed: false, updatedAt: NOW },
];

export const SEED_MONTHLY: MonthlyRecord[] = [
  {
    id: "mo-biz-corp-2026-10",
    businessId: "biz-corp",
    month: "2026-10",
    revenue: 0,
    purchase: 0,
    laborManual: 0,
    memo: "[샘플] 개업 전(2026-12-01) — 실제 수치는 직접 입력",
    updatedAt: NOW,
  },
  {
    id: "mo-biz-personal-2026-10",
    businessId: "biz-personal",
    month: "2026-10",
    revenue: 0,
    purchase: 0,
    laborManual: 0,
    memo: "[샘플] 실제 매출·매입을 입력하세요",
    updatedAt: NOW,
  },
  {
    id: "mo-biz-academy-2026-10",
    businessId: "biz-academy",
    month: "2026-10",
    revenue: 0,
    purchase: 0,
    laborManual: 0,
    memo: "[샘플] 수강료 매출·교재 매입을 입력하세요",
    updatedAt: NOW,
  },
];

export const SEED_POLICIES: PolicyItem[] = [
  {
    id: "pol-1",
    title: "소상공인 정책자금 (소진공) — 일반경영안정자금",
    category: "fund",
    target: "biz-corp",
    due: "상시 접수 (예산 소진 시 마감)",
    status: "unknown",
    memo: "업력 7년 미만 창업기업 우대 트랙 확인. 사업자등록증·매출 증빙 준비.",
    sample: true,
  },
  {
    id: "pol-2",
    title: "중소벤처기업진흥공단 창업기반지원자금",
    category: "fund",
    target: "biz-corp",
    due: "분기별 공고",
    status: "unknown",
    memo: "시설·운전자금 구분, 융자 한도·금리 공고 확인 필요.",
    sample: true,
  },
  {
    id: "pol-3",
    title: "신용보증기금·기술보증기금 보증부 대출",
    category: "fund",
    target: "biz-corp",
    due: "상시",
    status: "unknown",
    memo: "신보 '창업기업 보증', 기보 '기술혁신형 보증' 중 업종 적합도 확인.",
    sample: true,
  },
  {
    id: "pol-4",
    title: "창업중소기업 세액감면 (수도권과밀억제권역 외 50~100%)",
    category: "tax",
    target: "biz-corp",
    due: "개업 후 최초 신고 시 적용",
    status: "preparing",
    memo: "2026-12-01 개업 — 감면 신청서를 첫 법인세 신고에 함께 제출. 사업장 소재지 요건 확인.",
    sample: true,
  },
  {
    id: "pol-5",
    title: "청년일자리도약장려금 등 고용장려금",
    category: "hire",
    target: "biz-corp",
    due: "공고별 (연중)",
    status: "unknown",
    memo: "신규 채용 시 1년 이상 고용 유지 조건. 취업지원 프로그램 확인.",
    sample: true,
  },
  {
    id: "pol-6",
    title: "두루누리 사회보험료 지원 (10인 미만)",
    category: "hire",
    target: "biz-corp",
    due: "상시 (예산 소진 시 마감)",
    status: "unknown",
    memo: "4대보험 직원 채용 시 국민연금·고용보험료 80% 지원 대상 여부 확인.",
    sample: true,
  },
  {
    id: "pol-7",
    title: "소상공인 확인서 발급 (소진공)",
    category: "cert",
    target: "biz-personal",
    due: "상시",
    status: "unknown",
    memo: "정책자금·공공입찰 가점에 활용. 매출 규모 요건 확인.",
    sample: true,
  },
  {
    id: "pol-8",
    title: "벤처기업 인증 (기술보증기금·중진공)",
    category: "cert",
    target: "biz-corp",
    due: "상시 신청",
    status: "unknown",
    memo: "혁신성 평가형·연구개발 유형 검토. 인증 시 세액감면·정책자금 우대.",
    sample: true,
  },
  {
    id: "pol-9",
    title: "특허·지식재산 지원 (IP 나래 프로그램 등)",
    category: "ip",
    target: "biz-corp",
    due: "공고별",
    status: "unknown",
    memo: "세척 장비·공정 관련 특허 출원 비용 지원. 아이디어 단계부터 신청 가능.",
    sample: true,
  },
  {
    id: "pol-10",
    title: "학원 시설·교육 지원 사업 (지자체·직업능력개발)",
    category: "etc",
    target: "biz-academy",
    due: "공고별",
    status: "unknown",
    memo: "직업능력개발 훈련기관 인증, 지자체 교육 지원 공고 확인.",
    sample: true,
  },
];

export const SEED_TAX_CHECKS: TaxCheck[] = [
  {
    id: "chk-1",
    group: "combined",
    title: "개인 2곳 소득 합산 신고 준비",
    detail: "개인 쾌적하마 + 최정예홈케어아카데미 소득을 합산해 5월 종합소득세 신고. 사업장별 장부와 합계표를 함께 준비.",
    target: "own-suho",
    done: false,
  },
  {
    id: "chk-2",
    group: "combined",
    title: "사업체 간 인건비·경비 귀속 정리",
    detail: "같은 대표자 사업체라도 비용은 실제 발생 사업체에 귀속해야 합니다. 인건비 대장을 사업체별로 분리.",
    target: "all",
    done: false,
  },
  {
    id: "chk-3",
    group: "corp",
    title: "대표이사 급여 책정 및 원천세 신고",
    detail: "법인 이익을 급여로 배분하면 법인세와 종합소득세 부담을 조정할 수 있습니다. 급여는 매월 원천세 신고 대상.",
    target: "biz-corp",
    done: false,
  },
  {
    id: "chk-4",
    group: "corp",
    title: "법인 비용·개인 사용분 구분",
    detail: "법인 카드·차량의 사적 사용분은 손금 불산입. 대표자 가지급금으로 남기지 않도록 정리.",
    target: "biz-corp",
    done: false,
  },
  {
    id: "chk-5",
    group: "corp",
    title: "법인 설립 초기 비용·자산 등록",
    detail: "설립비용, 장비·차량 구입은 자산으로 등록하고 감가상각 개시. 개업일 2026-12-01 기준.",
    target: "biz-corp",
    done: false,
  },
  {
    id: "chk-6",
    group: "academy",
    title: "학원 면세수입·과세수입 구분",
    detail: "수강료 등 교육용역은 부가세 면세, 교재 판매·대관 등은 과세. 과세·면세 겸업 시 신고서를 분리.",
    target: "biz-academy",
    done: false,
  },
  {
    id: "chk-7",
    group: "academy",
    title: "면세사업자 사업장현황신고 (2월 10일)",
    detail: "직전 연도 면세수입과 과세수입을 사업장별로 신고. 학원은 매년 대상.",
    target: "biz-academy",
    done: false,
  },
  {
    id: "chk-8",
    group: "evidence",
    title: "사업체 간 거래 적격증빙 확인",
    detail: "법인 ↔ 개인사업체 거래도 세금계산서·계산서·현금영수증·카드 매출전표가 있어야 비용 인정.",
    target: "all",
    done: false,
  },
  {
    id: "chk-9",
    group: "evidence",
    title: "지출증빙 없는 비용 정리",
    detail: "간이영수증·계좌이체만 있는 지출은 3만원 초과 시 증빙 불비로 손금 불산입될 수 있습니다.",
    target: "all",
    done: false,
  },
  {
    id: "chk-10",
    group: "vehicle",
    title: "업무용 차량 비용·운행기록",
    detail: "차량 구입·유류·보험·수리비를 업무용으로 처리하려면 운행기록과 사업체 귀속이 필요합니다.",
    target: "all",
    done: false,
  },
  {
    id: "chk-11",
    group: "vehicle",
    title: "사무실·창고 임차료·관리비 배분",
    detail: "공용 사무실을 여러 사업체가 쓰면 면적·사용 비율로 나눠 귀속.",
    target: "all",
    done: false,
  },
  {
    id: "chk-12",
    group: "credit",
    title: "고용증대·통합고용 세액공제 검토",
    detail: "상시근로자 증가 시 1인당 공제. 두루누리·고용장려금과 중복 여부 확인.",
    target: "biz-corp",
    done: false,
  },
  {
    id: "chk-13",
    group: "credit",
    title: "연구·인력개발비 세액공제",
    detail: "교육 과정 개발·교재 연구비, 장비 개선 R&D 비용의 공제 대상 여부 확인.",
    target: "all",
    done: false,
  },
  {
    id: "chk-14",
    group: "credit",
    title: "노란우산공제·연금계좌 납입",
    detail: "개인사업자 소득공제(노란우산 최대 500만원)와 연금저축·IRP 세액공제 한도 확인.",
    target: "own-suho",
    done: false,
  },
];

/* ────────────────────────── 사업체 라벨 도우미 ────────────────────────── */

export function businessLabel(b: Business): string {
  const kind = ENTITY_KIND_META[b.kind].short;
  const open = b.openingDate ? ` · ${b.openingDate} 개업` : "";
  return `${b.name} (${kind}${open})`;
}
