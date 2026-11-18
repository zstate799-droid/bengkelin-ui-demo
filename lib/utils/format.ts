const TZ = "Asia/Jakarta";

const rupiah = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

/** 154000 → "Rp154.000" */
export function formatRupiah(value: number): string {
  return rupiah.format(value).replace(/\u00a0/g, "");
}

/** "17 Nov 2026, 17.00 WIB" — format recommended by the engine docs (bab 7). */
export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  const date = d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: TZ });
  const time = d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: TZ });
  return `${date}, ${time} WIB`;
}

/** "Rabu, 19 November 2026" from YYYY-MM-DD or ISO. */
export function formatLongDate(value: string): string {
  const d = value.length === 10 ? new Date(`${value}T12:00:00+07:00`) : new Date(value);
  return d.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: TZ });
}

/** "19 Nov" */
export function formatShortDate(value: string): string {
  const d = value.length === 10 ? new Date(`${value}T12:00:00+07:00`) : new Date(value);
  return d.toLocaleDateString("id-ID", { day: "numeric", month: "short", timeZone: TZ });
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} menit`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h} jam ${m} menit` : `${h} jam`;
}

/** mm:ss countdown */
export function formatCountdown(ms: number): string {
  if (ms <= 0) return "00:00";
  const total = Math.floor(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

/** Today in WIB as YYYY-MM-DD, optionally offset by days. */
export function wibDate(offsetDays = 0): string {
  const d = new Date(Date.now() + offsetDays * 86_400_000);
  return d.toLocaleDateString("en-CA", { timeZone: TZ });
}

export function greeting(): string {
  const hour = Number(new Date().toLocaleTimeString("en-GB", { hour: "2-digit", hour12: false, timeZone: TZ }));
  if (hour < 11) return "Selamat pagi";
  if (hour < 15) return "Selamat siang";
  if (hour < 18) return "Selamat sore";
  return "Selamat malam";
}
