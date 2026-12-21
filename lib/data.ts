export type StaffId = string;
export type StaffKind = "ai" | "human";
export type Presence = "online" | "idle" | "offline";

export interface Staff {
  id: StaffId;
  name: string;
  emoji: string;
  color: string;
  title: string;
  dept: string;
  duty: string;
  room: string;
  presence: Presence;
  lastSeen: string;
  todayDone: number;
  quotaUsed: number;
  quotaTotal: number;
  avgResp: string;
  note: string;
  /** ai = AI 비서(한도 집계 대상) · human = 사람 직원 */
  kind: StaffKind;
  /** 세무·경리 전담 AI — 비서현황·경영·세무 탭에 배지로 표시됩니다. */
  taxLead?: boolean;
  /** 팀장 바로 아래 부팀장 — 조직도에서 팀장 다음 줄에 따로 그립니다. */
  deputy?: boolean;
  /** 서버(/api/send)에서 24시간 자동 응답하는 AI — 멘션되면 Gemini API로 바로 답합니다. */
  autoReply?: boolean;
  /** 실제 브랜드 로고 이미지(public 기준 경로). 있으면 이모지 대신 로고를 그립니다. */
  logo?: string;
  /** 대표님이 직접 추가한 멤버 */
  custom?: boolean;
}

export const STAFF: Staff[] = [
  {
    id: "jay",
    name: "제이",
    emoji: "👑",
    color: "#C98B97",
    title: "팀장",
    dept: "지휘실",
    duty: "총괄 지휘 · 세무·절세 총괄 · 일정 취합·배포",
    room: "지휘실",
    presence: "online",
    lastSeen: "방금 전",
    todayDone: 7,
    quotaUsed: 62,
    quotaTotal: 120,
    avgResp: "12초",
    note: "대표님 지시를 부서에 나누고 결과를 취합하며, 세무·절세·매입매출·인건비를 직접 챙깁니다.",
    kind: "ai",
    taxLead: true,
  },
  {
    id: "seojay",
    name: "서제이",
    emoji: "📋",
    color: "#7FA7A0",
    title: "부팀장",
    dept: "지휘실",
    duty: "사무총괄 · 예약하마 PC 관제",
    room: "지휘실",
    presence: "online",
    lastSeen: "방금 전",
    todayDone: 0,
    quotaUsed: 0,
    quotaTotal: 120,
    avgResp: "—",
    note: "사무·예약 업무를 총괄하고 예약하마 PC 관제 화면(기사님 배정·일정·정산)을 함께 봅니다. 팀장 지시를 사무·예약 쪽으로 나눠 실행합니다.",
    kind: "ai",
    deputy: true,
  },
  {
    id: "nicehama",
    name: "쾌적하마",
    emoji: "🦛",
    logo: "/brand/hama-face-sm.png",
    color: "#8FAE85",
    title: "사업부장",
    dept: "쾌적하마 사업부",
    duty: "현장·견적·고객 응대",
    room: "쾌적하마 사업부",
    presence: "online",
    lastSeen: "3분 전",
    todayDone: 5,
    quotaUsed: 48,
    quotaTotal: 120,
    avgResp: "18초",
    note: "현장 사진과 견적 요청을 정리해 사업부 방에 올립니다.",
    kind: "ai",
  },
  {
    id: "hamamuse",
    name: "쾌적뮤즈",
    emoji: "🫧",
    color: "#6E9E7C",
    title: "UX 검수",
    dept: "쾌적하마 사업부",
    duty: "기사님/PC관제 UX 검수",
    room: "쾌적하마 사업부",
    presence: "online",
    lastSeen: "5분 전",
    todayDone: 0,
    quotaUsed: 0,
    quotaTotal: 120,
    avgResp: "—",
    note: "현장 기사님이 쓰는 모바일 화면과 PC 관제 화면을 직접 눌러 보며, 급한 현장에서도 헷갈리지 않는지 검수합니다.",
    kind: "ai",
  },
  {
    id: "cjy",
    name: "최정예",
    emoji: "🎓",
    logo: "/brand/cjy-logo-sm.png",
    color: "#C9A97C",
    title: "교육부장",
    dept: "최정예아카데미 교육부",
    duty: "교육과정 · 교재 · 수강생 관리",
    room: "교육부",
    presence: "online",
    lastSeen: "8분 전",
    todayDone: 4,
    quotaUsed: 35,
    quotaTotal: 120,
    avgResp: "21초",
    note: "교육 자료와 수강생 안내문을 교육부 방에서 관리합니다.",
    kind: "ai",
  },
  {
    id: "cjymuse",
    name: "최정예뮤즈",
    emoji: "✏️",
    color: "#B98A6B",
    title: "톤 검수",
    dept: "최정예아카데미 교육부",
    duty: "그림 가이드/톤 검수",
    room: "교육부",
    presence: "online",
    lastSeen: "11분 전",
    todayDone: 0,
    quotaUsed: 0,
    quotaTotal: 120,
    avgResp: "—",
    note: "교재·안내문의 그림 사용법(그림 가이드)과 문구 톤이 교육부 기준에 맞는지 검수합니다.",
    kind: "ai",
  },
  {
    id: "bui",
    name: "부이",
    emoji: "🐳",
    color: "#5F86A0",
    title: "개발실장",
    dept: "개발실",
    duty: "DB·API·AI 파싱·자동화 설계",
    room: "개발실",
    presence: "idle",
    lastSeen: "24분 전",
    todayDone: 3,
    quotaUsed: 71,
    quotaTotal: 120,
    avgResp: "26초",
    note: "DB·API 구조와 AI 파싱, 자동화 설계를 맡습니다. 개발·연동 점검은 이 방에서 정리합니다.",
    kind: "ai",
  },
  {
    id: "keyring",
    name: "키링",
    emoji: "🐰",
    color: "#B2717D",
    title: "리서치·자동화",
    dept: "개발실",
    duty: "문자·캘린더·지도·PDF/엑셀·정책 리서치",
    room: "개발실",
    presence: "idle",
    lastSeen: "41분 전",
    todayDone: 2,
    quotaUsed: 29,
    quotaTotal: 120,
    avgResp: "34초",
    note: "문자·캘린더·지도 연동과 PDF/엑셀 정리, 정책·자료 리서치를 맡습니다. 화면 QA도 함께 봅니다.",
    kind: "ai",
  },
  {
    id: "muse",
    name: "뮤즈",
    emoji: "🎨",
    color: "#9B8AA6",
    title: "크리에이티브 실장",
    dept: "콘텐츠·기획실",
    duty: "UI/UX·고령자 친화 동선·아이콘/시각 디자인",
    room: "콘텐츠·기획실",
    presence: "online",
    lastSeen: "방금 전",
    todayDone: 2,
    quotaUsed: 12,
    quotaTotal: 120,
    avgResp: "23초",
    note: "UI/UX와 고령자 친화 동선, 아이콘·시각 디자인을 맡고, 회의실 아이디어를 한 장으로 정리합니다.",
    kind: "ai",
  },
  {
    id: "gemini",
    name: "제미나이",
    emoji: "✨",
    color: "#6C7BD6",
    title: "자료분석·기획",
    dept: "콘텐츠·기획실",
    duty: "사진·긴 자료 분석 · 문구·기획 초안 · 빠른 브레인스토밍",
    room: "콘텐츠·기획실",
    presence: "online",
    lastSeen: "방금 전",
    todayDone: 0,
    quotaUsed: 0,
    quotaTotal: 120,
    avgResp: "—",
    note: "사진·긴 자료를 읽어 핵심을 정리하고, 문구·기획 초안과 아이디어를 빠르게 뽑습니다. 멘션(@제미나이)하면 PC를 켜 두지 않아도 서버에서 24시간 바로 답합니다.",
    kind: "ai",
    autoReply: true,
  },
];

/** 기본 10명(팀장 → 부팀장 → 부서) — 대표님이 추가한 멤버는 store에서 이 목록 뒤에 붙습니다. */
export const BASE_STAFF: Staff[] = STAFF;

export const STAFF_BY_ID = Object.fromEntries(STAFF.map((s) => [s.id, s])) as Record<string, Staff>;

/** 비서·직원 추가 모달에서 고르는 이모지 후 */
export const STAFF_EMOJI_PRESETS = ["🎨", "✨", "🧠", "📣", "🧑‍💼", "🛠", "🎧", "📊", "📝", "🦊", "🐿️", "🧩"];

/** 기존 클레이 팔레트와 어울리는 대표 색상 후 */
export const STAFF_COLOR_PRESETS = [
  { value: "#C98B97", label: "로즈" },
  { value: "#8FAE85", label: "세이지" },
  { value: "#C9A97C", label: "샌드" },
  { value: "#5F86A0", label: "스카이" },
  { value: "#B2717D", label: "와인" },
  { value: "#9B8AA6", label: "라벤더" },
  { value: "#7FA7A0", label: "민트" },
  { value: "#B98A6B", label: "카멜" },
];

export const PRESENCE_META: Record<Presence, { label: string; dot: string; chip: string; icon: string }> = {
  online: { label: "온라인", dot: "#6FA96B", chip: "bg-sage-100 text-sage-700", icon: "●" },
  idle: { label: "대기", dot: "#D2A64F", chip: "bg-[#FAF0D8] text-[#8A6A24]", icon: "◐" },
  offline: { label: "오프라인", dot: "#B3A99A", chip: "bg-[#F1ECE3] text-muted", icon: "○" },
};

/** 쾌적하마·최정예 공식 로고 (public 기준 경로) */
export const BRAND_LOGOS = {
  nicehama: "/brand/hama-face-sm.png",
  cjy: "/brand/cjy-logo-sm.png",
} as const;

/** 멘션 칩에서 모든 비서를 한 번에 부르는 토큰 */
export const MENTION_ALL = "전체";

export interface Category {
  id: string;
  name: string;
  emoji: string;
  desc: string;
  logo?: string;
}

export const CATEGORIES: Category[] = [
  { id: "exec", name: "경영", emoji: "🏛", desc: "대표님과 팀장이 결정을 내리는 본부" },
  { id: "dev", name: "개발 프로젝트", emoji: "💻", desc: "개발실에서 진행하는 제품 프로젝트" },
  {
    id: "nicehama",
    name: "쾌적하마",
    emoji: "🦛",
    logo: BRAND_LOGOS.nicehama,
    desc: "쾌적하마 사업부의 현장·견적 업무",
  },
  {
    id: "cjy",
    name: "최정예아카데미",
    emoji: "🎓",
    logo: BRAND_LOGOS.cjy,
    desc: "교육부의 과정·교재·수강생 업무",
  },
  { id: "creative", name: "콘텐츠·기획", emoji: "🎨", desc: "뮤즈가 이끄는 콘텐츠·디자인·브랜딩 방" },
];

export interface Room {
  id: string;
  name: string;
  category: string;
  emoji: string;
  desc: string;
  members: string[];
  urgent?: number;
  /** 쾌적하마·최정예 방은 공식 로고를 그립니다. */
  logo?: string;
}

export const ROOMS: Room[] = [
  {
    id: "all",
    name: "전체 지휘실",
    category: "exec",
    emoji: "🏛",
    desc: "비서·직원이 모두 모이는 본부 회의실",
    members: ["jay", "seojay", "nicehama", "hamamuse", "cjy", "cjymuse", "bui", "keyring", "muse", "gemini"],
    urgent: 1,
  },
  {
    id: "ceo",
    name: "대표실 보고",
    category: "exec",
    emoji: "🪑",
    desc: "대표님께 올리는 보고와 승인 요청",
    members: ["suho", "jay"],
  },
  {
    id: "lounge",
    name: "라운지",
    category: "exec",
    emoji: "☕",
    desc: "잡담과 아이디어, 잠깐의 휴식",
    members: ["jay", "seojay", "nicehama", "hamamuse", "cjy", "cjymuse", "bui", "keyring", "muse", "gemini"],
  },
  {
    id: "studio",
    name: "피클 스튜디오",
    category: "dev",
    emoji: "🎬",
    desc: "웹 영상편집기 개발실",
    members: ["jay", "bui", "keyring", "muse"],
  },
  {
    id: "aircode",
    name: "에러코드.zip",
    category: "dev",
    emoji: "❄️",
    desc: "에어컨 에러코드 진단 앱 개발실",
    members: ["jay", "bui", "keyring"],
  },
  {
    id: "dev",
    name: "개발실",
    category: "dev",
    emoji: "🧑‍💻",
    desc: "기술 검토·배포·장애 대응",
    members: ["bui", "keyring", "jay"],
  },
  {
    id: "nicehama",
    name: "쾌적하마 사업부",
    category: "nicehama",
    emoji: "🦛",
    logo: BRAND_LOGOS.nicehama,
    desc: "현장·고객 응대·일정 조율",
    members: ["jay", "nicehama", "hamamuse"],
    urgent: 2,
  },
  {
    id: "field",
    name: "현장·견적",
    category: "nicehama",
    emoji: "🧾",
    logo: BRAND_LOGOS.nicehama,
    desc: "견적서·자재표·현장 사진",
    members: ["nicehama", "hamamuse", "jay"],
  },
  {
    id: "cjy",
    name: "최정예아카데미 교육부",
    category: "cjy",
    emoji: "🎓",
    logo: BRAND_LOGOS.cjy,
    desc: "교육과정·교재·수강생 관리",
    members: ["jay", "cjy", "cjymuse"],
  },
  {
    id: "class",
    name: "교육운영실",
    category: "cjy",
    emoji: "📚",
    logo: BRAND_LOGOS.cjy,
    desc: "수업 준비·자료 배포·만족도",
    members: ["cjy", "cjymuse", "jay"],
  },
  {
    id: "creative",
    name: "콘텐츠·기획실",
    category: "creative",
    emoji: "🎨",
    desc: "브랜드 문구·디자인 시안·콘텐츠 기획",
    members: ["jay", "muse", "keyring", "gemini"],
    urgent: 1,
  },
  {
    id: "brand",
    name: "디자인 검수",
    category: "creative",
    emoji: "🖌",
    desc: "썸네일·배너·명함 시안 최종 대조",
    members: ["muse", "keyring", "jay"],
  },
];

export const ROOM_BY_ID = Object.fromEntries(ROOMS.map((r) => [r.id, r])) as Record<string, Room>;

/** 방·부서·비서 id로 브랜드 로고를 찾습니다. 로고가 없으면 undefined(이모지로 대체). */
export function brandLogo(id: string): string | undefined {
  const staff = STAFF.find((s) => s.id === id);
  if (staff?.logo) return staff.logo;
  const room = ROOM_BY_ID[id];
  if (room?.logo) return room.logo;
  const cat = CATEGORIES.find((c) => c.id === id);
  if (cat?.logo) return cat.logo;
  return undefined;
}

/** 사람의 부서·좌석 이름으로 그 사람이 일하는 방 id를 찾습니다. 없으면 전체 지휘실. */
export function roomIdForStaff(s: { id: string; dept: string; room: string }): string {
  const byName = ROOMS.find((r) => r.name === s.dept) ?? ROOMS.find((r) => r.name === s.room);
  if (byName) return byName.id;
  if (s.id === "nicehama") return "nicehama";
  if (s.id === "cjy") return "cjy";
  return "all";
}

export type TaskStatus = "backlog" | "doing" | "review" | "done";

export const TASK_COLUMNS: { id: TaskStatus; name: string; hint: string; color: string }[] = [
  { id: "backlog", name: "대기", hint: "요청 접수", color: "#C9A97C" },
  { id: "doing", name: "진행 중", hint: "작업 착수", color: "#5F86A0" },
  { id: "review", name: "검수", hint: "대표님 확인", color: "#C98B97" },
  { id: "done", name: "완료", hint: "이번 주 마감", color: "#8FAE85" },
];

export interface Task {
  id: string;
  title: string;
  dept: string;
  assignee: StaffId;
  status: TaskStatus;
  due: string;
  priority: "high" | "normal" | "low";
  /** 대표님이 직접 적은 세부 지시사항(여러 줄 가능). */
  brief?: string;
  /** 마지막으로 지시사항을 고친 시각(ISO). */
  updatedAt?: string;
  /** 마지막으로 이 카드를 고친 브라우저(clientId) — 자기 변경으로 자신에게 알리지 않을 때 씁니다. */
  updatedBy?: string;
  /** 아직 서버(작업실 DB)에 올리지 못한 카드 */
  pendingSync?: boolean;
}

export interface ChatTask {
  title: string;
  assignee: StaffId;
  status: TaskStatus;
  due?: string;
}

export interface MsgFile {
  name: string;
  type: string;
  size: number;
  /** 미리보기·다운로드용 data URL (이미지는 브라우저에서 축소 후 저장) */
  dataUrl: string;
}

export interface Msg {
  id: string;
  room: string;
  from: string; // staffId | "suho"
  at: string; // ISO
  text: string;
  mentions?: StaffId[];
  task?: ChatTask;
  files?: MsgFile[];
  system?: boolean;
  serverId?: string;
}

export interface Memo {
  id: string;
  title: string;
  body: string;
  author: string;
  at: string;
  pinned: boolean;
  tag: string;
}

const today = "2026-11-29";

export const SEED_MESSAGES: Record<string, Msg[]> = {
  all: [
    {
      id: "m-all-1",
      room: "all",
      from: "jay",
      at: `${today}T09:10:00+09:00`,
      text: "오늘 지휘실 브리핑 시작합니다. ① 피클 스튜디오 자막·성우 기능 검수 ② 에러코드.zip 모바일 점검 ③ 쾌적하마 견적 2건 회신, 이렇게 세 건이 오늘 우선순위입니다.",
    },
    {
      id: "m-all-2",
      room: "all",
      from: "nicehama",
      at: `${today}T09:14:00+09:00`,
      text: "견적 2건 초안 올렸습니다. 최신 단가표 기준으로 맞췄고, 오후에 대표님 확인만 받으면 바로 발송할 수 있어요.",
      mentions: ["jay"],
    },
    {
      id: "m-all-3",
      room: "all",
      from: "cjy",
      at: `${today}T09:18:00+09:00`,
      text: "12월 교육 과정 안내문 목차 정리해서 교육부 방에 올려 두겠습니다. 교재 표지 시안도 함께 준비할게요.",
    },
    {
      id: "m-all-4",
      room: "all",
      from: "bui",
      at: `${today}T09:22:00+09:00`,
      text: "실시간 연동 테스트 통과했습니다. 방마다 권한이 분리돼서 개발실 대화가 사업부 방으로 새지 않는 것까지 확인했어요.",
      mentions: ["jay"],
    },
    {
      id: "m-all-5",
      room: "all",
      from: "keyring",
      at: `${today}T09:26:00+09:00`,
      text: "모바일 390px에서 탭 3×2 그리드 확인했습니다. 터치 영역 44px 이상, 오피스 맵 핀도 손가락으로 누르기 편했어요.",
    },
    {
      id: "m-all-5m",
      room: "all",
      from: "muse",
      at: `${today}T09:28:00+09:00`,
      text: "안녕하세요, 새로 합류한 뮤즈입니다 🎨 콘텐츠·기획실에서 브랜드 문구 · 디자인 시안 · 기획 정리를 맡았습니다. 영어하마 로고와 핑크 톤부터 차분히 정리해 볼게요.",
      mentions: ["jay"],
    },
    {
      id: "m-all-5j",
      room: "all",
      from: "jay",
      at: `${today}T09:29:00+09:00`,
      text: "환영합니다, 뮤즈. 콘텐츠·기획실과 디자인 검수 방을 열어 두었으니 시안은 거기서 공유해 주세요. 외부 발송 전에는 대표님 확인부터 받습니다.",
      mentions: ["muse"],
    },
    {
      id: "m-all-6",
      room: "all",
      from: "suho",
      at: `${today}T09:31:00+09:00`,
      text: "좋아요. 오늘은 세 건 다 마무리합시다. 검수 건은 제가 직접 확인할 테니 준비되면 대표실로 올려 주세요.",
      mentions: ["jay", "nicehama"],
    },
    {
      id: "m-all-7",
      room: "all",
      from: "jay",
      at: `${today}T09:33:00+09:00`,
      text: "네, 대표님. 검수 준비되면 대표실 보고 방에 올리겠습니다.",
      task: { title: "오늘 3건 마감 · 대표실 보고 준비", assignee: "jay", status: "doing", due: "오늘 17:00" },
    },
  ],
  ceo: [
    {
      id: "m-ceo-1",
      room: "ceo",
      from: "jay",
      at: `${today}T08:50:00+09:00`,
      text: "대표님, 아침 보고입니다. 어제 마감한 작업 4건은 모두 완료 처리했고, 오늘 검수 대기 2건이 있습니다.",
    },
    {
      id: "m-ceo-2",
      room: "ceo",
      from: "jay",
      at: `${today}T08:52:00+09:00`,
      text: "견적 2건은 오후 2시까지 초안을 올리고, 발송 전 대표님 승인을 받겠습니다.",
      task: { title: "견적 2건 초안 보고", assignee: "nicehama", status: "review", due: "오늘 14:00" },
    },
  ],
  lounge: [
    {
      id: "m-lounge-1",
      room: "lounge",
      from: "keyring",
      at: `${today}T08:40:00+09:00`,
      text: "라운지 소파 자리 비었어요. 커피 한 잔 하고 오세요 ☕",
    },
    {
      id: "m-lounge-2",
      room: "lounge",
      from: "bui",
      at: `${today}T08:44:00+09:00`,
      text: "점심엔 다 같이 여기서 잠깐 쉬어요. 오늘 오후 배포 건은 제가 마무리해 둘게요.",
    },
  ],
  studio: [
    {
      id: "m-studio-1",
      room: "studio",
      from: "bui",
      at: `${today}T09:05:00+09:00`,
      text: "자막 타임라인 동기화 수정본 올렸습니다. 긴 영상에서도 자막이 밀리지 않는지 확인 부탁해요.",
      mentions: ["keyring"],
    },
    {
      id: "m-studio-2",
      room: "studio",
      from: "keyring",
      at: `${today}T09:12:00+09:00`,
      text: "확인했습니다. 모바일 편집 화면에서 타임라인 손잡이가 조금 작아서 44px로 키우는 게 좋겠어요.",
      task: { title: "모바일 타임라인 손잡이 확대", assignee: "keyring", status: "doing", due: "오늘 18:00" },
    },
    {
      id: "m-studio-3",
      room: "studio",
      from: "jay",
      at: `${today}T09:16:00+09:00`,
      text: "좋습니다. 오늘 안에 자막·성우 기능까지 검수 마치고 대표님께 보고하겠습니다.",
    },
  ],
  aircode: [
    {
      id: "m-air-1",
      room: "aircode",
      from: "keyring",
      at: `${today}T08:55:00+09:00`,
      text: "에러코드 검색 결과 카드가 모바일에서 두 줄로 넘치는 문제 수정했습니다. 실기기에서 다시 봐 주세요.",
    },
    {
      id: "m-air-2",
      room: "aircode",
      from: "bui",
      at: `${today}T09:02:00+09:00`,
      text: "확인했습니다. LED 점멸 분석기는 영상 길이 제한 안내 문구도 같이 넣을게요.",
      task: { title: "LED 분석기 안내 문구·길이 제한 점검", assignee: "bui", status: "backlog", due: "이번 주" },
    },
  ],
  dev: [
    {
      id: "m-dev-1",
      room: "dev",
      from: "bui",
      at: `${today}T09:00:00+09:00`,
      text: "이번 주 개발실 목표: ① 실시간 메시지 안정화 ② 모바일 QA ③ 배포 자동화 점검. 순서대로 진행합니다.",
    },
    {
      id: "m-dev-2",
      room: "dev",
      from: "keyring",
      at: `${today}T09:08:00+09:00`,
      text: "QA 체크리스트 갱신했어요. 375px·키보드·화면 확대·스크린리더 항목까지 포함했습니다.",
    },
  ],
  nicehama: [
    {
      id: "m-nh-1",
      room: "nicehama",
      from: "nicehama",
      at: `${today}T09:06:00+09:00`,
      text: "오늘 오전 현장 2건, 오후 상담 1건 있습니다. 현장 사진은 구역별로 정리해서 올릴게요.",
    },
    {
      id: "m-nh-2",
      room: "nicehama",
      from: "jay",
      at: `${today}T09:09:00+09:00`,
      text: "상담 건은 자료 준비되면 대표실로 보고 올려 주세요. 견적은 발송 전에 대표님 확인받고요.",
      task: { title: "오후 상담 자료 준비", assignee: "nicehama", status: "doing", due: "오늘 15:00" },
    },
  ],
  field: [
    {
      id: "m-field-1",
      room: "field",
      from: "nicehama",
      at: `${today}T08:58:00+09:00`,
      text: "견적서 2건 초안 완료. 자재표는 최신 단가 기준으로 맞췄고, 사진은 부품별로 태그해 두었습니다.",
      task: { title: "견적서 2건 · 자재표 첨부", assignee: "nicehama", status: "review", due: "오늘 14:00" },
    },
  ],
  cjy: [
    {
      id: "m-cjy-1",
      room: "cjy",
      from: "cjy",
      at: `${today}T09:04:00+09:00`,
      text: "12월 과정 안내문 초안과 교재 표지 시안 준비 중입니다. 오늘 오후에 두 가지 함께 올릴게요.",
    },
    {
      id: "m-cjy-2",
      room: "cjy",
      from: "jay",
      at: `${today}T09:07:00+09:00`,
      text: "네, 수강생 안내는 문자 발송 전에 대표님 확인부터 받아 주세요.",
    },
  ],
  class: [
    {
      id: "m-class-1",
      room: "class",
      from: "cjy",
      at: `${today}T08:46:00+09:00`,
      text: "이번 주 수업 자료 배포 완료했습니다. 만족도 설문은 금요일에 정리해서 보고드릴게요.",
    },
  ],
  creative: [
    {
      id: "m-cre-1",
      room: "creative",
      from: "muse",
      at: `${today}T09:20:00+09:00`,
      text: "콘텐츠·기획실 첫 정리입니다. ① 영어하마 로고는 쾌적하마 얼굴로 ② 핑크는 브랜드 핑크 한 가지로 통일 ③ 쇼츠 썸네일 문구 톤 맞추기, 이 세 가지부터 손보겠습니다.",
      mentions: ["keyring"],
    },
    {
      id: "m-cre-2",
      room: "creative",
      from: "keyring",
      at: `${today}T09:24:00+09:00`,
      text: "좋아요. 로고는 원본 얼굴 라인만 남기고 배경을 투명으로 바꾸는 쪽이 쓰기 편합니다. 핑크는 기존 화면과 어울리는 톤으로 맞추면 좋겠어요.",
    },
    {
      id: "m-cre-3",
      room: "creative",
      from: "jay",
      at: `${today}T09:27:00+09:00`,
      text: "정리되면 대표실 보고에 시안 1장으로 올려 주세요. 외부 발송 전에는 대표님 확인부터 받습니다.",
      task: { title: "영어하마 로고·브랜드 핑크 통일", assignee: "muse", status: "doing", due: "오늘 18:00" },
    },
  ],
  brand: [
    {
      id: "m-brand-1",
      room: "brand",
      from: "muse",
      at: `${today}T08:52:00+09:00`,
      text: "디자인 검수 방입니다. 썸네일·배너·명함 시안은 여기서 최종 대조하고, 잘린 선이나 정렬 어긋남까지 확인한 뒤 올리겠습니다.",
    },
    {
      id: "m-brand-2",
      room: "brand",
      from: "keyring",
      at: `${today}T08:58:00+09:00`,
      text: "모바일 390px에서 썸네일 문구가 잘리지 않는지도 같이 보겠습니다.",
    },
  ],
};

export const SEED_TASKS: Task[] = [
  {
    id: "t-1",
    title: "피클 스튜디오 자막·성우 기능 검수",
    dept: "개발실",
    assignee: "bui",
    status: "doing",
    due: "오늘 18:00",
    priority: "high",
    brief:
      "피클 스튜디오 편집 화면에서 자막·성우 기능을 실제 영상으로 확인해 주세요.\n· 3분 이상 긴 영상에서 자막 타임라인이 밀리지 않는지\n· 성우 음성과 자막이 동시에 나올 때 겹침이 없는지\n· 모바일 390px에서 버튼이 잘리지 않는지\n문제가 있으면 화면 캡처와 함께 이 카드에 정리해 두세요.",
  },
  {
    id: "t-2",
    title: "에러코드.zip 모바일 LED 분석기 점검",
    dept: "개발실",
    assignee: "keyring",
    status: "backlog",
    due: "이번 주",
    priority: "normal",
  },
  {
    id: "t-3",
    title: "쾌적하마 견적서 2건 회신",
    dept: "쾌적하마 사업부",
    assignee: "nicehama",
    status: "review",
    due: "오늘 14:00",
    priority: "high",
    brief:
      "쾌적하마 견적서 2건 초안을 최신 단가표 기준으로 회신 준비해 주세요.\n· 자재비·공임비를 항목별로 나눠서 표기\n· 현장 사진은 부품별로 태그해서 첨부\n· 발송 전 대표님 확인을 받은 뒤 고객에게 전달합니다.",
  },
  {
    id: "t-4",
    title: "12월 교육 과정 안내문 제작",
    dept: "최정예아카데미 교육부",
    assignee: "cjy",
    status: "doing",
    due: "오늘 17:00",
    priority: "normal",
    brief:
      "12월 교육 과정 안내문을 만들어 주세요.\n· 과정명·기간·수강료·신청 방법을 한 장에 정리\n· 교재 표지 시안도 함께 준비\n· 수강생에게 문자로 나가기 전에 대표님 확인을 받습니다.",
  },
  {
    id: "t-5",
    title: "주간 지휘실 보고 정리",
    dept: "지휘실",
    assignee: "jay",
    status: "done",
    due: "어제",
    priority: "normal",
  },
  {
    id: "t-6",
    title: "유튜브 쇼츠 3편 편집",
    dept: "개발실",
    assignee: "keyring",
    status: "backlog",
    due: "이번 주",
    priority: "low",
  },
  {
    id: "t-7",
    title: "신규 협력점 등록 서류 확인",
    dept: "쾌적하마 사업부",
    assignee: "nicehama",
    status: "done",
    due: "어제",
    priority: "normal",
  },
  {
    id: "t-8",
    title: "수강생 만족도 설문 정리",
    dept: "최정예아카데미 교육부",
    assignee: "cjy",
    status: "review",
    due: "금요일",
    priority: "low",
  },
  {
    id: "t-9",
    title: "영어하마 로고·브랜드 핑크 통일",
    dept: "콘텐츠·기획실",
    assignee: "muse",
    status: "doing",
    due: "오늘 18:00",
    priority: "normal",
  },
];

export const SEED_MEMOS: Memo[] = [
  {
    id: "memo-1",
    title: "대표님 지시 · 외부 발송 원칙",
    body: "외부로 나가는 발송·결제·삭제는 반드시 대표님 최종 승인 후 진행합니다. 방마다 다루는 정보 범위를 지키고, 민감한 사업 정보는 어느 방에도 남기지 않습니다.",
    author: "수호",
    at: `${today}T08:30:00+09:00`,
    pinned: true,
    tag: "지시",
  },
  {
    id: "memo-2",
    title: "이번 주 우선순위 3건",
    body: "① 피클 스튜디오 자막·성우 안정화 ② 에러코드.zip 모바일 점검 ③ 쾌적하마 견적 2건 회신. 금요일 지휘실 보고에 결과를 모읍니다.",
    author: "jay",
    at: `${today}T09:11:00+09:00`,
    pinned: true,
    tag: "주간",
  },
  {
    id: "memo-3",
    title: "회의실 운영 규칙",
    body: "긴급(@멘션·검수 요청·마감 임박)만 알림으로 올리고, 나머지 논의는 배지로만 표시합니다. 긴 대화는 방을 나눠 주제가 섞이지 않게 합니다.",
    author: "jay",
    at: `${today}T09:12:00+09:00`,
    pinned: false,
    tag: "규칙",
  },
  {
    id: "memo-4",
    title: "라운지 아이디어 노트",
    body: "새 프로젝트 아이디어는 라운지 방에 자유롭게 적고, 지휘실 회의에서 다듬습니다.",
    author: "keyring",
    at: `${today}T09:20:00+09:00`,
    pinned: false,
    tag: "아이디어",
  },
];

export interface Space {
  id: string;
  name: string;
  en: string;
  emoji: string;
  x: number; // %
  y: number; // %
  accent: string;
  desc: string;
  occupants: { label: string; staffId?: StaffId }[];
  actions: { label: string; tab: "meeting" | "work" | "staff" | "memo" | "ai"; room?: string; dispatch?: boolean }[];
}

export const SPACES: Space[] = [
  {
    id: "ceo",
    name: "대표실",
    en: "CEO OFFICE",
    emoji: "🪑",
    x: 25,
    y: 31,
    accent: "#C9A97C",
    desc: "수호 대표님의 집무실입니다. 큰 결정과 최종 승인은 이 방에서 내려집니다.",
    occupants: [{ label: "이수호 대표" }, { label: "제이 · 보고 대기", staffId: "jay" }],
    actions: [
      { label: "대표실에 보고하기", tab: "meeting", room: "ceo" },
      { label: "지시 내리기", tab: "meeting", room: "all", dispatch: true },
    ],
  },
  {
    id: "command",
    name: "지휘실",
    en: "COMMAND ROOM",
    emoji: "🖥",
    x: 51,
    y: 19,
    accent: "#5F86A0",
    desc: "제이 팀장과 서제이 부팀장이 오늘의 일을 나누는 곳입니다. 지시는 여기서 시작됩니다.",
    occupants: [
      { label: "제이 팀장", staffId: "jay" },
      { label: "서제이 · 부팀장", staffId: "seojay" },
    ],
    actions: [
      { label: "지휘실에서 지시하기", tab: "meeting", room: "all", dispatch: true },
      { label: "작업실 열기", tab: "work" },
    ],
  },
  {
    id: "meeting",
    name: "대회의실",
    en: "MAIN BOARDROOM",
    emoji: "🗣",
    x: 24,
    y: 62,
    accent: "#C98B97",
    desc: "열 명이 둥글게 모여 앉는 본부 회의실입니다. 부서 간 일정과 검수 결과를 여기서 맞춥니다.",
    occupants: [
      { label: "쾌적하마 · 발표", staffId: "nicehama" },
      { label: "뮤즈 · 시안 공유", staffId: "muse" },
    ],
    actions: [
      { label: "회의실 열기", tab: "meeting", room: "all" },
      { label: "회의록 메모", tab: "memo" },
    ],
  },
  {
    id: "dept",
    name: "부서 오피스",
    en: "DEPARTMENT FLOOR",
    emoji: "🗂",
    x: 79,
    y: 46,
    accent: "#8FAE85",
    desc: "쾌적하마 사업부 · 최정예아카데미 교육부 · 개발실 · 콘텐츠·기획실이 나란히 앉은 부서 좌석입니다. 각 방에서 자기 일만 봅니다.",
    occupants: [
      { label: "부이 · 개발실장", staffId: "bui" },
      { label: "키링 · 리서치·자동화", staffId: "keyring" },
      { label: "최정예 · 교육부장", staffId: "cjy" },
      { label: "최정예뮤즈 · 톤 검수", staffId: "cjymuse" },
      { label: "쾌적뮤즈 · UX 검수", staffId: "hamamuse" },
      { label: "뮤즈 · 크리에이티브 실장", staffId: "muse" },
      { label: "제미나이 · 자료분석·기획", staffId: "gemini" },
    ],
    actions: [
      { label: "부서 방 열기", tab: "meeting", room: "dev" },
      { label: "비서현황 보기", tab: "staff" },
    ],
  },
  {
    id: "lounge",
    name: "라운지",
    en: "LOUNGE",
    emoji: "☕",
    x: 69,
    y: 73,
    accent: "#B2717D",
    desc: "소파와 커피 테이블이 있는 휴게 공간입니다. 잠깐 쉬거나 아이디어를 던져 두는 곳이에요.",
    occupants: [{ label: "키링 · 휴식 중", staffId: "keyring" }],
    actions: [
      { label: "라운지에서 잡담", tab: "meeting", room: "lounge" },
      { label: "메모 남기기", tab: "memo" },
    ],
  },
];

export const OFFICE_HOURS = "평일 09:00 – 18:00 · 긴급 지시는 언제든";
