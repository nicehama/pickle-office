const TIME_ZONE = "Asia/Seoul";

const timeFmt = new Intl.DateTimeFormat("ko-KR", {
  timeZone: TIME_ZONE,
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

const clockFmt = new Intl.DateTimeFormat("ko-KR", {
  timeZone: TIME_ZONE,
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: false,
});

const dateFmt = new Intl.DateTimeFormat("ko-KR", {
  timeZone: TIME_ZONE,
  month: "long",
  day: "numeric",
  weekday: "short",
});

export function fmtTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return timeFmt.format(d);
}

export function fmtClock(d: Date): string {
  return clockFmt.format(d);
}

export function fmtDateLong(d: Date): string {
  return dateFmt.format(d).replace(/\s+/g, " ").trim();
}

export function fmtShortDate(d: Date): string {
  return new Intl.DateTimeFormat("ko-KR", { timeZone: TIME_ZONE, month: "numeric", day: "numeric" })
    .format(d)
    .replace(/\s/g, "");
}

export function isSameDate(a: Date, b: Date): boolean {
  const f = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" });
  return f.format(a) === f.format(b);
}
