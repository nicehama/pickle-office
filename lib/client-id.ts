"use client";

/** 이 브라우저(설치된 PWA 포함)를 가리키는 익명 id. 자기 자신에게 보낸 알림을 거르는 데 씁니다. */
const KEY = "pickle-office-client";

export function clientId(): string {
  if (typeof window === "undefined") return "";
  try {
    let id = window.localStorage.getItem(KEY);
    if (!id) {
      const rand =
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `c-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
      id = rand;
      window.localStorage.setItem(KEY, id);
    }
    return id;
  } catch {
    return "";
  }
}
