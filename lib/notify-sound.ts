"use client";

/** 알림음 — 외부 mp3 없이 Web Audio 로 짧고 깔끔한 두 음짜리 차임을 만듭니다. */
let ctx: AudioContext | null = null;

function audioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctor = window.AudioContext || (window as any).webkitAudioContext;
  if (!Ctor) return null;
  if (!ctx) {
    try {
      ctx = new Ctor();
    } catch {
      return null;
    }
  }
  return ctx;
}

/** iOS·사파리는 사용자 터치 뒤에만 소리를 냅니다. 첫 터치에서 오디오를 깨워 둡니다. */
export function primeAudio(): void {
  const c = audioContext();
  if (!c) return;
  if (c.state === "suspended") void c.resume();
}

/** 짧은 알림음(높은 음 두 개). 브라우저가 막으면 조용히 넘어갑니다. */
export function playChime(): void {
  const c = audioContext();
  if (!c) return;
  if (c.state === "suspended") void c.resume();
  const start = c.currentTime + 0.01;
  const notes = [
    { freq: 987.77, at: 0, dur: 0.16, gain: 0.09 }, // B5
    { freq: 1318.51, at: 0.12, dur: 0.26, gain: 0.075 }, // E6
  ];
  for (const note of notes) {
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(note.freq, start + note.at);
    gain.gain.setValueAtTime(0.0001, start + note.at);
    gain.gain.exponentialRampToValueAtTime(note.gain, start + note.at + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + note.at + note.dur);
    osc.connect(gain).connect(c.destination);
    osc.start(start + note.at);
    osc.stop(start + note.at + note.dur + 0.02);
  }
}
