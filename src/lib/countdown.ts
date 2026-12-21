export type Countdown =
  | { state: "tba" }
  | { state: "upcoming"; days: number; hours: number; minutes: number; seconds: number }
  | { state: "live" }
  | { state: "ended" };

export function getCountdown(startsAt: Date | null, endsAt: Date | null, now: Date): Countdown {
  if (!startsAt) return { state: "tba" };
  const diff = startsAt.getTime() - now.getTime();
  if (diff > 0) {
    const total = Math.floor(diff / 1000);
    return {
      state: "upcoming",
      days: Math.floor(total / 86400),
      hours: Math.floor((total % 86400) / 3600),
      minutes: Math.floor((total % 3600) / 60),
      seconds: total % 60,
    };
  }
  if (endsAt && now.getTime() > endsAt.getTime()) return { state: "ended" };
  return { state: "live" };
}
