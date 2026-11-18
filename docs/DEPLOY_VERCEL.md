# Deploy ke Vercel + Integrasi ke Zerostate Payment Engine

- **Bagian A — Mode demo (mock).** Tanpa backend, tanpa database. Cocok untuk presentasi UI.
- **Bagian B — Mode API asli.** Booking & pembayaran lewat server Bengkelin (Route Handler `app/api/*`
  di repo ini) → Payment Engine Anda → Xendit test mode. **Sudah diimplementasikan.**

---

## Aturan penting

1. **API key engine hanya ada di server.** Env `PAYMENT_ENGINE_*` dan `DATABASE_URL` **tidak boleh** diberi
   awalan `NEXT_PUBLIC_` (awalan itu membuat nilainya terkirim ke browser).
2. Browser hanya memanggil `/api/*` milik aplikasi ini; Route Handler (serverless function di Vercel) yang
   memanggil engine dengan `X-Api-Key` dan menerima event engine.
3. Engine harus bisa dijangkau dari internet — Vercel tidak bisa mengakses `localhost` PC Anda. Pakai domain
   ngrok tetap (repo engine: `docs/SELF_HOSTING.md`, `docs/NGROK.md`) atau Render (`docs/DEPLOY.md`).

---

## Bagian A — Deploy demo (mode mock)

1. [vercel.com](https://vercel.com) → **Continue with GitHub**.
2. **Add New… → Project** → **Import** repo `bengkelin-ui-demo`
   (jika tidak muncul: *Adjust GitHub App Permissions* → beri akses ke repo).
3. Framework Preset **Next.js**, Root Directory `./`, Build/Install command default.
4. Environment variables: tidak wajib (default = mode mock). Boleh isi `NEXT_PUBLIC_API_MODE=mock`.
5. **Deploy** → buka `https://<project>.vercel.app` → login akun demo `rina@demo.bengkelin.id` / `demo1234`.

Data mock tersimpan di `localStorage` browser masing-masing penonton. Setiap `git push` ke `main` deploy ulang otomatis.

---

## Bagian B — Mode API asli (integrasi Payment Engine)

### Arsitektur

```
Browser ──/api/bookings/{id}/pay──► Route Handler (Vercel) ──X-Api-Key──► Payment Engine ──► Xendit
   ▲                                   │  ▲                                    │
   │ polling /api/bookings/{id}/payment│  └── POST /api/payment-events (HMAC) ─┘  event order.*
   └───────────────────────────────────┘
        Database Bengkelin (Neon Postgres): bookings, vehicles, workshop_partners, processed_events
```

| Endpoint aplikasi | Fungsi | Panggilan ke engine |
|---|---|---|
| `GET/POST /api/vehicles`, `DELETE /api/vehicles/{id}` | Kendaraan user | — |
| `GET/POST /api/bookings`, `GET /api/bookings/{id}` | Booking (detail ikut menyegarkan status dari engine) | `GET /api/v1/orders/{id}` |
| `POST /api/bookings/{id}/pay` | Buat tagihan, kembalikan `payment_url`; mitra bengkel didaftarkan otomatis saat pertama kali | `POST /api/v1/partners`, `POST /api/v1/orders` (Idempotency-Key disimpan di booking) |
| `GET /api/bookings/{id}/payment?hasil=` | Status untuk halaman pembayaran; jika masih PENDING > 1 menit setelah redirect sukses → sync | `GET /orders/{id}`, `POST /orders/{id}/sync` |
| `POST /api/bookings/{id}/cancel` · `/confirm` · `/disputes` | Batal+refund · pesanan diterima · komplain | `/cancel` · `/confirm` · `/disputes` |
| `POST /api/payment-events` | Penerima event engine: verifikasi HMAC, tolak timestamp > 300 dtk, idempotent per `event_id` | `GET /orders/{id}` (ambil snapshot terbaru) |
| `POST /api/demo/bookings/{id}/{start\|complete\|resolve-release\|resolve-refund}` | [SIMULATED] aksi bengkel & admin | `/complete`, `/disputes/resolve` |
| `GET /api/health` | Cek database & koneksi engine (tanpa membuka secret) | `/actuator/health/liveness` |

### B1. Jalankan engine dengan URL publik
- PC + ngrok: repo engine → `.\scripts\server.ps1 start` → `status` → catat `https://<domain>.ngrok-free.dev`.
- Atau Render: `https://<nama>.onrender.com`.

Cek di browser: `<ENGINE_URL>/actuator/health` → `{"status":"UP"}`.
Selama demo, PC dan ngrok harus tetap menyala.

### B2. Daftarkan Bengkelin sebagai client di engine
Di `.env` engine (atau Environment Render), lalu restart engine:

```env
PAYMENT_CLIENTS=marketplace,bengkelin
CLIENT_BENGKELIN_API_KEY=<string acak ≥ 32 karakter>
CLIENT_BENGKELIN_WEBHOOK_URL=https://<project>.vercel.app/api/payment-events
CLIENT_BENGKELIN_WEBHOOK_SECRET=<string acak lain>
```

String acak (PowerShell):
```powershell
[Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Maximum 256 }))
```

- Redirect sukses/gagal **tidak perlu** diisi di engine: server Bengkelin mengirim
  `success_redirect_url = https://<project>.vercel.app/pembayaran/<bookingId>?hasil=sukses` (dan `hasil=gagal`) per order.
- Opsional: aturan biaya `POST /api/v1/fee-rules` dengan API key `bengkelin`, mis.
  `{ "fee_kind": "CUSTOMER_SERVICE_FEE", "percent": 2, "flat_amount": 1000 }`. Tanpa aturan, biaya layanan = Rp0
  (preview di checkout tetap tampil, nominal akhir mengikuti engine).
- Webhook Xendit (Invoices paid/expired) harus mengarah ke `<ENGINE_URL>/webhooks/xendit/invoice`.

> Mitra bengkel (`partner_id`) **tidak perlu didaftarkan manual**: server mendaftarkannya otomatis
> (`external_ref` = id bengkel, mis. `ws-jaya-motor`) saat bengkel itu pertama kali menerima pembayaran.

### B3. Buat database di Vercel
Project → **Storage → Create Database → Neon (Postgres)** → *Connect* ke project (Production + Preview).
Vercel menambahkan `DATABASE_URL` otomatis. Tabel dibuat otomatis saat request pertama (`CREATE TABLE IF NOT EXISTS`).

### B4. Environment variables di Vercel
*Settings → Environment Variables* (centang Production, dan Preview bila perlu):

| Nama | Nilai | Rahasia |
|---|---|---|
| `NEXT_PUBLIC_API_MODE` | `real` | — |
| `PAYMENT_ENGINE_URL` | `https://<domain>.ngrok-free.dev` / `https://<nama>.onrender.com` (tanpa `/` di akhir) | — |
| `PAYMENT_ENGINE_API_KEY` | = `CLIENT_BENGKELIN_API_KEY` | **ya** |
| `PAYMENT_ENGINE_WEBHOOK_SECRET` | = `CLIENT_BENGKELIN_WEBHOOK_SECRET` | **ya** |
| `DATABASE_URL` | otomatis dari Neon | **ya** |
| `APP_BASE_URL` | `https://<project>.vercel.app` (disarankan; dipakai untuk redirect dari Xendit) | — |
| `PAYMENT_EXPIRES_IN_SECONDS` | `3600` (batas bayar 1 jam) | — |
| `NEXT_PUBLIC_DEMO_PANEL` | `true` (tombol simulasi bengkel/admin) atau `false` | — |
| `DEMO_ACTIONS_ENABLED` | `true` / `false` (mematikan endpoint `/api/demo/*`) | — |

`NEXT_PUBLIC_*` dibaca saat build → setelah mengubahnya: **Deployments → … → Redeploy**.

### B5. Deploy & cek
1. Redeploy. Buka `https://<project>.vercel.app/api/health` → harus
   `{"status":"UP","database":"postgres","databaseStatus":"UP","engineStatus":"UP",...}`.
2. Login → pilih bengkel & layanan → **Buat booking** → **Bayar sekarang** → diarahkan ke halaman Xendit (test mode).
3. Bayar dengan metode simulasi Xendit → kembali ke `/pembayaran/<id>?hasil=sukses` → *Memverifikasi…* →
   **Pembayaran berhasil** (setelah event `order.paid` diterima, atau lewat fallback polling ke engine).
4. **Demo Mode** → *Bengkel mulai kerjakan* → *Bengkel tandai selesai* (engine `/complete`, masa tahan 3 hari) →
   **Pesanan diterima** (engine `/confirm`) → status *Selesai*.
5. Skenario lain: batal sebelum servis dimulai (engine `/cancel` → refund; di Xendit refund masih manual →
   status *Pengembalian dana diproses* sampai admin konfirmasi di engine), komplain → Demo Mode tolak/refund.

Di mode API asli, panel Demo **tidak** punya tombol "pembayaran berhasil/gagal/kedaluwarsa" — hasil bayar
datang dari Xendit. Kedaluwarsa terjadi otomatis setelah `PAYMENT_EXPIRES_IN_SECONDS`.

### B6. Menjalankan mode API asli di lokal
```bash
cp .env.example .env.local      # lalu isi:
# NEXT_PUBLIC_API_MODE=real
# PAYMENT_ENGINE_URL=http://localhost:8080
# PAYMENT_ENGINE_API_KEY=<API key client di engine>
# PAYMENT_ENGINE_WEBHOOK_SECRET=<webhook secret client>
npm run dev
```
Tanpa `DATABASE_URL`, data disimpan di Postgres tertanam (PGlite) di folder `.data/` (di-ignore git).
Event engine hanya sampai ke laptop jika webhook URL client engine mengarah ke alamat publik laptop (mis. ngrok
ke port 3000); tanpa itu status tetap terbarui lewat polling ke engine.

### B7. Troubleshooting
| Gejala | Penyebab & solusi |
|---|---|
| `/api/health` → `engineStatus: DOWN` | Engine/ngrok mati atau `PAYMENT_ENGINE_URL` salah |
| Toast "Konfigurasi API key payment engine tidak valid" | `PAYMENT_ENGINE_API_KEY` ≠ `CLIENT_BENGKELIN_API_KEY`, atau `bengkelin` belum ada di `PAYMENT_CLIENTS` (restart engine setelah mengubah `.env`) |
| `SERVER_NOT_CONFIGURED` | Env server belum diisi; pesan error menyebut nama env-nya |
| `DATABASE_URL wajib diisi di Vercel` | Langkah B3 belum dilakukan |
| Status tetap "Memverifikasi" lama | Event engine tidak sampai: cek `CLIENT_BENGKELIN_WEBHOOK_URL` & secret, dan Vercel → Logs `/api/payment-events`. Setelah ±1 menit server memanggil `/sync` ke engine sebagai cadangan |
| `/api/payment-events` 401 `INVALID_SIGNATURE` | Secret di Vercel ≠ `CLIENT_BENGKELIN_WEBHOOK_SECRET` |
| `/api/payment-events` 401 `STALE_TIMESTAMP` | Jam server engine meleset > 5 menit |
| Halaman Xendit "Sorry, this wasn't supposed to happen" | Terlihat saat dibuka lewat browser otomatis/headless; buka di browser biasa. Jika tetap muncul, cek invoice di dashboard Xendit |
| Error 409 `DUPLICATE_MERCHANT_ORDER_REF` | Nomor booking bentrok di engine (sangat jarang; kode booking acak). Buat booking baru |
