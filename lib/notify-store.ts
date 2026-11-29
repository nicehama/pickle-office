"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { clientId } from "./client-id";

export type PushState =
  | "unknown" // 아직 확인 전
  | "on" // 이 기기에서 알림 켜짐
  | "off" // 꺼짐(켤 수 있음)
  | "unsupported" // 이 브라우저는 웹 푸시 미지원
  | "ios-install" // 아이폰: 홈 화면에 추가한 뒤에만 가능
  | "blocked" // 브라우저 설정에서 알림 차단
  | "no-key" // 서버 VAPID 키 없음
  | "error";

function isIOS(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent;
  return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

export function isStandalone(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as any).standalone === true ||
    (window.navigator as any).standalone === true
  );
}

/** 이 브라우저에서 푸시를 켤 수 있는 상태인지 먼저 판단합니다. */
export function pushSupport(): "ok" | "unsupported" | "ios-install" {
  if (typeof window === "undefined") return "unsupported";
  const supported = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
  if (isIOS()) {
    if (!isStandalone()) return "ios-install";
    if (!supported) return "unsupported"; // iOS 16.4 미만
  }
  return supported ? "ok" : "unsupported";
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = window.atob(base64);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) out[i] = raw.charCodeAt(i);
  return out;
}

async function ensureRegistration(): Promise<ServiceWorkerRegistration> {
  await navigator.serviceWorker.register("/sw.js", { scope: "/" });
  return navigator.serviceWorker.ready;
}

interface NotifyState {
  soundOn: boolean;
  unread: number;
  push: PushState;
  busy: boolean;
  message: string | null;
  setSound: (v: boolean) => void;
  toggleSound: () => void;
  bump: (n: number) => void;
  clearUnread: () => void;
  refreshPush: () => Promise<void>;
  enablePush: () => Promise<void>;
  disablePush: () => Promise<void>;
  testPush: () => Promise<void>;
  setMessage: (m: string | null) => void;
}

export const useNotify = create<NotifyState>()(
  persist(
    (set, get) => ({
      soundOn: true,
      unread: 0,
      push: "unknown",
      busy: false,
      message: null,
      setSound: (v) => set({ soundOn: v }),
      toggleSound: () => set((s) => ({ soundOn: !s.soundOn })),
      bump: (n) => set((s) => ({ unread: Math.max(0, s.unread + n) })),
      clearUnread: () => set((s) => (s.unread === 0 ? s : { unread: 0 })),
      setMessage: (m) => set({ message: m }),
      refreshPush: async () => {
        if (typeof window === "undefined") return;
        const support = pushSupport();
        if (support !== "ok") {
          set({ push: support });
          return;
        }
        if (Notification.permission === "denied") {
          set({ push: "blocked" });
          return;
        }
        try {
          const reg = await navigator.serviceWorker.getRegistration("/");
          const sub = reg ? await reg.pushManager.getSubscription() : null;
          set({ push: sub && Notification.permission === "granted" ? "on" : "off" });
        } catch {
          set({ push: "off" });
        }
      },
      enablePush: async () => {
        if (get().busy) return;
        set({ busy: true, message: null });
        try {
          const support = pushSupport();
          if (support !== "ok") {
            set({ push: support });
            return;
          }
          // 사용자 터치(버튼 클릭) 안에서 곧바로 권한을 묻습니다.
          const permission =
            Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
          if (permission !== "granted") {
            set({
              push: "blocked",
              message:
                permission === "denied"
                  ? "브라우저가 알림을 차단했습니다. 주소창 왼쪽 자물쇠(또는 iPhone 설정 > 알림)에서 이 사이트 알림을 허용해 주세요."
                  : "알림 권한을 허용하지 않았습니다. 다시 눌러 '허용'을 선택해 주세요.",
            });
            return;
          }

          const cfgRes = await fetch("/api/push/vapid", { cache: "no-store" });
          const cfg = await cfgRes.json().catch(() => null);
          if (!cfg?.configured || !cfg.publicKey) {
            set({
              push: "no-key",
              message: "서버에 VAPID 키가 아직 없습니다. Vercel 환경변수에 VAPID_PUBLIC_KEY·VAPID_PRIVATE_KEY를 넣으면 켜집니다.",
            });
            return;
          }

          const reg = await ensureRegistration();
          let sub = await reg.pushManager.getSubscription();
          if (!sub) {
            sub = await reg.pushManager.subscribe({
              userVisibleOnly: true,
              applicationServerKey: urlBase64ToUint8Array(String(cfg.publicKey)),
            });
          }

          const saveRes = await fetch("/api/push/subscribe", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            cache: "no-store",
            body: JSON.stringify({
              subscription: sub.toJSON(),
              clientId: clientId(),
              owner: "suho",
            }),
          });
          const saved = await saveRes.json().catch(() => null);
          if (!saved?.ok) throw new Error(saved?.error || "subscribe_failed");

          set({
            push: "on",
            message: saved.configured
              ? "이 기기로 알림을 보냅니다. 홈 화면의 앱을 닫아도 새 소식을 받습니다."
              : "구독은 저장했지만 서버 VAPID 키가 없어 실제 발송은 꺼져 있습니다.",
          });
        } catch (e: any) {
          set({
            push: "error",
            message: `알림을 켜지 못했습니다 (${String(e?.message || e).slice(0, 80)}). 잠시 뒤 다시 시도해 주세요.`,
          });
        } finally {
          set({ busy: false });
        }
      },
      disablePush: async () => {
        if (get().busy) return;
        set({ busy: true, message: null });
        try {
          const reg = await navigator.serviceWorker.getRegistration("/");
          const sub = reg ? await reg.pushManager.getSubscription() : null;
          if (sub) {
            await fetch("/api/push/unsubscribe", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              cache: "no-store",
              body: JSON.stringify({ endpoint: sub.endpoint }),
            }).catch(() => null);
            await sub.unsubscribe().catch(() => false);
          }
          set({ push: "off", message: "이 기기로 오는 알림을 껐습니다." });
        } catch {
          set({ push: "off" });
        } finally {
          set({ busy: false });
        }
      },
      testPush: async () => {
        set({ busy: true, message: null });
        try {
          const res = await fetch("/api/push/test", {
            method: "POST",
            headers: { "Content-Type": "application/json", "x-office-client": clientId() },
            cache: "no-store",
            body: JSON.stringify({ clientId: clientId() }),
          });
          const data = await res.json().catch(() => null);
          if (data?.ok) {
            set({ message: "시험 알림을 보냈습니다. 알림 센터를 확인해 주세요." });
          } else if (data?.error === "vapid_not_configured") {
            set({ push: "no-key", message: "서버에 VAPID 키가 없어 시험 알림을 보낼 수 없습니다." });
          } else {
            set({ message: String(data?.hint || "시험 알림을 보내지 못했습니다.") });
          }
        } catch {
          set({ message: "시험 알림을 보내지 못했습니다. 연결을 확인해 주세요." });
        } finally {
          set({ busy: false });
        }
      },
    }),
    {
      name: "pickle-office-notify-v1",
      version: 1,
      partialize: (s) => ({ soundOn: s.soundOn }),
    },
  ),
);
