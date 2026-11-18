# Bengkelin — Web Demo

Demo web responsif aplikasi **Bengkelin**: cari bengkel, booking servis, bayar dengan dana
diamankan (escrow via Zerostate Payment Engine), dan pantau pengerjaan sampai selesai.

> Dua mode: **mock** (default, semua berjalan di browser, tanpa backend) dan **real** (server Bengkelin di
> `app/api/*` + Postgres, terhubung ke Zerostate Payment Engine → Xendit test mode).
> Status per fitur: [`docs/DEMO_API_STATUS.md`](docs/DEMO_API_STATUS.md).

## Menjalankan

```bash
npm install
npm run dev          # http://localhost:3000
```

Build produksi: `npm run build && npm start`. Konfigurasi opsional: salin `.env.example` ke `.env.local`.

**Mode API asli** (butuh Payment Engine berjalan): isi `.env.local` sesuai `.env.example`
(`NEXT_PUBLIC_API_MODE=real`, `PAYMENT_ENGINE_URL`, `PAYMENT_ENGINE_API_KEY`, `PAYMENT_ENGINE_WEBHOOK_SECRET`).
Tanpa `DATABASE_URL`, data lokal disimpan di Postgres tertanam (PGlite) di `.data/`. Cek koneksi: `/api/health`.

Deploy ke Vercel dan integrasi ke Payment Engine: [`docs/DEPLOY_VERCEL.md`](docs/DEPLOY_VERCEL.md).

**Akun demo:** `rina@demo.bengkelin.id` / `demo1234` (tombol "Isi otomatis akun demo" ada di halaman login).

## Skenario demo (± 3 menit)

1. **Login** → Beranda (kendaraan, kategori, pesanan aktif, bengkel terdekat).
2. **Bengkel** → pilih *AutoCare Kemang* → centang *Servis Berkala 10.000 km* → **Lanjut booking**.
3. Pilih kendaraan, tanggal, dan jam → **Buat booking** → halaman **Checkout**.
4. **Bayar sekarang** → halaman pembayaran simulasi (pengganti Xendit) → pilih *BCA VA* → **Bayar**.
5. Halaman status menampilkan *Memverifikasi pembayaran…* (polling) → **Pembayaran berhasil**.
6. **Lihat pesanan** → buka **Demo Mode** (tombol kuning) → *Bengkel mulai kerjakan* → *Bengkel tandai selesai*.
7. Tutup panel → **Pesanan diterima** → status *Selesai*, pembayaran *Lunas* (dana diteruskan ke bengkel).

Skenario lain:

| Skenario | Cara |
|---|---|
| Pembayaran gagal | Di halaman pembayaran simulasi: **Simulasikan pembayaran gagal** → *Coba bayar lagi* |
| Pending | **Tutup tanpa bayar** → status *Menunggu pembayaran* dengan hitung mundur |
| Kedaluwarsa | Demo Mode → **Kedaluwarsa** pada pesanan yang menunggu pembayaran |
| Batal + refund | Pesanan *Terjadwal* (data awal BKL-2026-000115) → **Batalkan pesanan** |
| Komplain | Pesanan *Sedang dikerjakan / Menunggu konfirmasi* → **Ajukan komplain** → Demo Mode: tolak / refund |
| Auto-release | Demo Mode → **Lewati masa tahan** |
| Reset | Demo Mode atau Profil → **Reset data demo** |

## Stack

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · shadcn/ui (Base UI) · Lucide ·
TanStack Query · Zustand · React Hook Form + Zod · Sonner.

## Struktur

```
app/
  api/               server Bengkelin (mode real): bookings, pay, payment status, cancel/confirm/disputes,
                     payment-events (webhook engine), demo actions, health
  (main)/            halaman ber-login: beranda, bengkel, booking/baru, checkout, pembayaran, pesanan, kendaraan, profil
  login/             login demo
  bayar/[orderId]/   [SIMULATED] pengganti halaman Xendit Checkout
components/
  ui/                shadcn/ui
  shared/            shell & navigasi, header, badge status, dialog, panel demo
  features/          kartu bengkel/pesanan, ringkasan biaya, timeline, form kendaraan
hooks/               TanStack Query hooks (fetching, polling, mutation)
services/            satu-satunya titik ganti mock ↔ API asli (interface per domain)
mocks/               data demo, "database" localStorage, lifecycle status, handler mock
lib/                 api client, config env, konstanta status, format Rupiah/WIB, katalog statis
lib/server/          server-only: klien Payment Engine, database (Postgres/PGlite), use-case booking
store/               sesi login demo (Zustand)
types/               tipe domain (objek payment meniru order Payment Engine)
docs/                DEMO_API_STATUS.md
```

## Arsitektur pembayaran

```
Frontend ──► Backend Bengkelin ──► Zerostate Payment Engine ──► Xendit
   ▲               ▲  event order.paid / expired / released / refunded  │
   └─ polling ─────┘                                                     │
   └──────────── user membayar di payment_url (Xendit) ◄─────────────────┘
```

- Frontend **tidak pernah** memanggil Payment Engine (API key engine = rahasia server).
- Status bayar selalu diambil dari backend (polling), bukan dari redirect sukses.
- Mode real: "Backend Bengkelin" = Route Handler `app/api/*` (server-only, memegang API key engine).
- Mode mock: perannya dimainkan `mocks/handlers.ts` di browser.

## Desain

Desain Figma Bengkelin belum bisa diakses saat pengembangan (butuh login Figma). UI saat ini
memakai tema sementara: biru Bengkelin + aksen amber, font Plus Jakarta Sans, gaya mobile-first.
Semua warna dan radius ada di token CSS `app/globals.css` (`:root`), jadi penyesuaian ke Figma
cukup di sana plus penyesuaian layout per halaman. Cover bengkel masih placeholder gradien
(`components/shared/workshop-cover.tsx`, `TODO(DESIGN)`).
