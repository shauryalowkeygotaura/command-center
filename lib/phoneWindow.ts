// When Shaurya actually has his phone (told 2026-12-03):
//   normal days      14:00-17:00 IST
//   Sunday, Wednesday 14:00-19:30 IST
// Times are computed in Asia/Kolkata so the chip is right on any device clock.

const LONG_DAYS = new Set([0, 3]); // Sun, Wed (JS getDay numbering)
const START_MIN = 14 * 60;

function istParts(now: Date): { day: number; minutes: number } {
  const ist = new Date(now.toLocaleString("en-US", { timeZone: "Asia/Kolkata" }));
  return { day: ist.getDay(), minutes: ist.getHours() * 60 + ist.getMinutes() };
}

function endFor(day: number): number {
  return LONG_DAYS.has(day) ? 19 * 60 + 30 : 17 * 60;
}

function hhmm(min: number): string {
  return `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
}

export interface PhoneWindow {
  open: boolean;
  label: string; // e.g. "phone time · till 17:00" or "phone at 14:00"
}

export function phoneWindow(now: Date = new Date()): PhoneWindow {
  const { day, minutes } = istParts(now);
  const end = endFor(day);
  if (minutes >= START_MIN && minutes < end) {
    return { open: true, label: `phone time · till ${hhmm(end)}` };
  }
  if (minutes < START_MIN) return { open: false, label: `phone at ${hhmm(START_MIN)}` };
  return { open: false, label: "phone tmrw 14:00" };
}
