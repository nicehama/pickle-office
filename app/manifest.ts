import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "수호 비서실",
    short_name: "수호 비서실",
    description: "이수호 대표님 전용 · AI 비서 10명이 함께하는 클레이 3D 사내 협업 공간",
    start_url: "/",
    scope: "/",
    lang: "ko",
    display: "standalone",
    background_color: "#F7F1E6",
    theme_color: "#F7F1E6",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
