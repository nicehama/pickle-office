"use client";

export type TabId = "map" | "meeting" | "work" | "biz" | "staff" | "ai" | "memo";

export const TABS: { id: TabId; label: string; icon: string }[] = [
  { id: "map", label: "오피스 맵", icon: "🏢" },
  { id: "meeting", label: "회의실", icon: "💬" },
  { id: "work", label: "작업실", icon: "🗂" },
  { id: "biz", label: "경영·세무", icon: "💼" },
  { id: "staff", label: "비서현황", icon: "👥" },
  { id: "ai", label: "AI한도", icon: "📊" },
  { id: "memo", label: "메모", icon: "📝" },
];

export default function TabNav({
  active,
  onChange,
  urgentRooms = 0,
  openTasks = 0,
}: {
  active: TabId;
  onChange: (t: TabId) => void;
  urgentRooms?: number;
  openTasks?: number;
}) {
  return (
    <nav
      aria-label="비서실 탭"
      className="mt-4 rounded-[26px] border border-white/80 bg-paper/95 p-1.5 shadow-office"
    >
      <div className="grid grid-cols-4 gap-1 sm:grid-cols-7">
        {TABS.map((t) => {
          const isActive = active === t.id;
          const badge = t.id === "meeting" ? urgentRooms : t.id === "work" ? openTasks : 0;
          return (
            <button
              key={t.id}
              type="button"
              aria-pressed={isActive}
              onClick={() => onChange(t.id)}
              className={`relative flex min-h-[54px] flex-col items-center justify-center gap-0.5 rounded-[18px] px-1 py-1 text-[10.5px] font-bold leading-tight transition-all duration-200 sm:min-h-[50px] sm:flex-row sm:gap-1 sm:rounded-[20px] sm:px-1.5 sm:text-[12px] lg:text-[13.5px] ${
                isActive
                  ? "bg-gradient-to-b from-rose-300 to-rose-500 text-white shadow-tab"
                  : "text-ink/65 hover:bg-rose-50/70 hover:text-rose-700"
              }`}
            >
              <span aria-hidden className={`text-[15px] leading-none sm:text-[13px] ${isActive ? "" : "opacity-70"}`}>
                {t.icon}
              </span>
              <span>{t.label}</span>
              {badge > 0 ? (
                <span
                  className={`absolute right-1 top-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9.5px] font-bold sm:static sm:ml-0.5 sm:text-[10px] ${
                    isActive ? "bg-white/30 text-white" : "bg-rose-100 text-rose-700"
                  }`}
                >
                  {badge}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
