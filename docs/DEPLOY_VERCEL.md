# Deploy ke Vercel + Integrasi ke Zerostate Payment Engine

Dokumen ini punya dua bagian:

- **Bagian A — Deploy demo (bisa sekarang).** Web berjalan penuh dengan mock, tanpa backend.
- **Bagian B — Integrasi ke Payment Engine.** Pembayaran sungguhan (Xendit test mode) lewat engine Anda.
  Bagian ini butuh **lapisan server Bengkelin** yang **belum dibuat**; langkah dan isinya dijelaskan di bawah.

---

## Aturan penting sebelum mulai

1. **API key engine tidak boleh ada di browser.** Semua env yang diawali `NEXT_PUBLIC_` ikut terkirim ke
   browser dan bisa dibaca siapa pun. Jadi `PAYMENT_ENGINE_API_KEY` **tidak boleh** diberi awalan
   `NEXT_PUBLIC_` dan tidak boleh dipanggil dari komponen React.
2. Yang memanggil engine harus kode **server**: backend Bengkelin terpisah, atau Route Handler Next.js
   (`app/api/**/route.ts`) yang berjalan sebagai serverless function di Vercel.
3. Engine harus bisa dijangkau dari internet (Vercel tidak bisa mengakses `localhost` di PC Anda):
   pakai domain ngrok tetap (`docs/SELF_HOSTING.md` / `docs/NGROK.md` di repo engine) atau Render.

---

## Bagian A — Deploy demo ke Vercel (mode mock)

### A1. Persiapan
- Repo sudah ada di GitHub: `zstate799-droid/bengkelin-ui-demo` (branch `main`).
- Akun Vercel: daftar di [vercel.com](https://vercel.com) dengan **Continue with GitHub**.

### A2. Import project
1. Vercel Dashboard → **Add New… → Project**.
2. Pada daftar repo, klik **Import** di `bengkelin-ui-demo`.
   Jika repo tidak muncul: **Adjust GitHub App Permissions** → beri akses ke repo tersebut.
3. Pengaturan (biasanya terdeteksi otomatis):
   | Field | Nilai |
   |---|---|
   | Framework Preset | Next.js |
   | Root Directory | `./` |
   | Build Command | `npm run build` (default) |
   | Install Command | `npm install` (default) |
   | Node.js Version (Settings → General) | 20.x atau lebih baru |

### A3. Environment variables (Settings → Environment Variables, centang Production + Preview)
| Nama | Nilai |
|---|---|
| `NEXT_PUBLIC_API_MODE` | `mock` |
| `NEXT_PUBLIC_DEMO_PANEL` | `true` |
| `NEXT_PUBLIC_MOCK_PAYMENT_EXPIRY_SECONDS` | `900` |
| `NEXT_PUBLIC_MOCK_WEBHOOK_DELAY_MS` | `4000` |

Semuanya opsional (nilai di atas sama dengan default).

### A4. Deploy & cek
1. Klik **Deploy** (± 1–2 menit). Hasilnya URL seperti `https://bengkelin-ui-demo.vercel.app`.
2. Buka URL → login akun demo `rina@demo.bengkelin.id` / `demo1234` → jalankan skenario di `README.md`.
3. Setiap `git push` ke `main` otomatis deploy ulang; push ke branch lain menghasilkan **Preview URL**.

> Data demo tersimpan di `localStorage` browser masing-masing penonton, jadi tiap perangkat punya data sendiri.
> Gunakan **Reset data demo** sebelum presentasi.

---

## Bagian B — Integrasi ke Payment Engine

### B0. Gambaran

```
Browser (Vercel)                 Server Bengkelin                        Payment Engine (PC+ngrok / Render)
────────────────                 ───────────────────                     ──────────────────────────────────
klik "Bayar"  ── POST /api/bookings/{id}/pay ──► POST /api/v1/orders  ──►  buat invoice Xendit
              ◄── { payment_url } ─────────────◄── payment_url
redirect ke Xendit ─► user bayar ─► Xendit webhook ─────────────────────►  order HELD
                                 ◄── POST /api/payment-events (HMAC) ──── event order.paid
halaman status ── GET /api/bookings/{id}/payment (polling) ──► baca DB
```

"Server Bengkelin" bisa berupa:

| Opsi | Cocok untuk | Catatan |
|---|---|---|
| **1. Route Handler Next.js di Vercel (disarankan untuk demo)** | Satu repo, satu deploy | Butuh database untuk menyimpan booking (mis. Neon/Supabase Postgres gratis via Vercel Marketplace) |
| 2. Backend Bengkelin terpisah (Node/Laravel/Spring) | Produk sungguhan | Frontend cukup isi `NEXT_PUBLIC_API_BASE_URL` ke backend itu |

Langkah di bawah memakai **Opsi 1**.

### B1. Jalankan engine dengan URL publik
Ikuti repo engine:
- PC + ngrok: `docs/SELF_HOSTING.md` → `.\scripts\server.ps1 start` → catat URL `https://<domain>.ngrok-free.dev`.
- Atau Render: `docs/DEPLOY.md` → URL `https://<nama>.onrender.com`.

Cek: `GET <ENGINE_URL>/actuator/health` → `{"status":"UP"}`.

Selama demo, PC (dan ngrok) harus menyala; jika mati, pembayaran di Vercel gagal.

### B2. Daftarkan Bengkelin sebagai client di engine
Tambahkan di `.env` engine (atau Environment di Render), lalu restart engine:

```env
PAYMENT_CLIENTS=marketplace,bengkelin
CLIENT_BENGKELIN_API_KEY=<string acak ≥ 32 karakter>
CLIENT_BENGKELIN_WEBHOOK_URL=https://<project>.vercel.app/api/payment-events
CLIENT_BENGKELIN_WEBHOOK_SECRET=<string acak lain>
CLIENT_BENGKELIN_SUCCESS_REDIRECT_URL=https://<project>.vercel.app/pesanan
CLIENT_BENGKELIN_FAILURE_REDIRECT_URL=https://<project>.vercel.app/pesanan
```

Buat string acak di PowerShell:
```powershell
[Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Maximum 256 }))
```

Redirect per order sebaiknya diisi oleh server Bengkelin saat membuat order:
`success_redirect_url = https://<project>.vercel.app/pembayaran/<bookingId>?hasil=sukses`,
`failure_redirect_url = https://<project>.vercel.app/pembayaran/<bookingId>?hasil=gagal`
(halaman ini sudah ada dan sudah melakukan polling status).

Untuk pembayaran sungguhan (Xendit test mode): `PAYMENT_DEFAULT_PROVIDER=XENDIT`, dan pastikan webhook
Xendit (Invoices paid/expired) mengarah ke `<ENGINE_URL>/webhooks/xendit/invoice`.

### B3. Daftarkan bengkel sebagai partner (sekali per bengkel)
Setiap order engine butuh `partner_id`. Daftarkan 6 bengkel demo (id ada di `mocks/data.ts`) lewat Postman
collection engine atau curl:

```bash
curl -X POST <ENGINE_URL>/api/v1/partners \
  -H "X-Api-Key: <CLIENT_BENGKELIN_API_KEY>" \
  -H "Idempotency-Key: $(uuidgen)" \
  -H "Content-Type: application/json" \
  -d '{"external_ref":"ws-jaya-motor","display_name":"Bengkel Jaya Motor","email":"jayamotor@demo.bengkelin.id"}'
```

Catat `partner_id` tiap bengkel (disimpan di DB Bengkelin, kolom `engine_partner_id`).
Order tetap bisa dibuat & dibayar walau sub-account Xendit belum aktif; hanya *release* dana yang menunggu.

### B4. Siapkan database
Vercel → project → **Storage → Create Database → Neon (Postgres)** → hubungkan ke project.
Vercel otomatis menambahkan env `DATABASE_URL`. Tabel minimal: `bookings` (data booking + `engine_order_id`,
`idem_key_pay`, status pembayaran), `vehicles`, `workshop_partners`, `processed_events`.

### B5. Kode yang perlu ditambahkan di repo ini (BELUM ADA)
| File | Fungsi | Panggilan ke engine |
|---|---|---|
| `lib/server/engine.ts` | Klien engine (server-only): header `X-Api-Key`, `Idempotency-Key`, timeout | — |
| `app/api/bookings/route.ts` | `GET` daftar, `POST` buat booking | — |
| `app/api/bookings/[id]/route.ts` | Detail booking | — |
| `app/api/bookings/[id]/pay/route.ts` | Buat tagihan, kembalikan `payment_url` | `POST /api/v1/orders` |
| `app/api/bookings/[id]/payment/route.ts` | Status untuk polling; jika PENDING > 1 menit setelah redirect → sync | `POST /api/v1/orders/{id}/sync` |
| `app/api/bookings/[id]/cancel/route.ts` | Batal + refund | `POST /api/v1/orders/{id}/cancel` |
| `app/api/bookings/[id]/confirm/route.ts` | Pesanan diterima | `POST /api/v1/orders/{id}/confirm` |
| `app/api/bookings/[id]/disputes/route.ts` | Komplain | `POST /api/v1/orders/{id}/disputes` |
| `app/api/payment-events/route.ts` | Penerima event engine: verifikasi `X-Signature` (HMAC-SHA256 atas `X-Timestamp + "." + rawBody`), tolak jika selisih waktu > 300 dtk, idempotent per `event_id`, update status booking | — |
| `services/*-service.ts` | Ganti `= mockXxx` dengan `apiRequest()` ke `/api/...` | — |

Detail kontrak dan pemetaan status ada di `docs/DEMO_API_STATUS.md`. Contoh verifikasi signature ada di
Panduan Integrasi engine bab 9.2. Katalog bengkel boleh tetap memakai data statis untuk demo.

### B6. Environment variables tambahan di Vercel
| Nama | Nilai | Rahasia? |
|---|---|---|
| `PAYMENT_ENGINE_URL` | `https://<domain>.ngrok-free.dev` atau `https://<nama>.onrender.com` | tidak |
| `PAYMENT_ENGINE_API_KEY` | sama dengan `CLIENT_BENGKELIN_API_KEY` | **ya** — tanpa `NEXT_PUBLIC_` |
| `PAYMENT_ENGINE_WEBHOOK_SECRET` | sama dengan `CLIENT_BENGKELIN_WEBHOOK_SECRET` | **ya** |
| `DATABASE_URL` | otomatis dari Neon | **ya** |
| `NEXT_PUBLIC_API_MODE` | `real` | tidak |
| `NEXT_PUBLIC_API_BASE_URL` | kosongkan (memakai `/api` di domain yang sama) | tidak |
| `NEXT_PUBLIC_DEMO_PANEL` | `false` (atau `true` jika masih butuh kontrol "bengkel mulai/selesai") | tidak |

Setelah mengubah env: **Deployments → … → Redeploy** (env baru hanya dipakai di deploy berikutnya).

### B7. Uji end-to-end
1. Buat booking di URL Vercel → **Bayar sekarang** → harus diarahkan ke halaman Xendit (test mode).
2. Bayar dengan simulasi Xendit test → kembali ke `/pembayaran/<id>?hasil=sukses`.
3. Halaman menampilkan *Memverifikasi…* lalu *Pembayaran berhasil* setelah event `order.paid` masuk.
4. Cek log: engine (event terkirim, 2xx) dan Vercel → **Logs** (`/api/payment-events` 200).
5. Uji batal (→ REFUNDING; refund Xendit saat ini manual di engine: `AWAITING_MANUAL`) dan konfirmasi (→ RELEASED;
   transfer sungguhan menunggu xenPlatform aktif).

### B8. Troubleshooting
| Gejala | Penyebab |
|---|---|
| `401` dari engine | `PAYMENT_ENGINE_API_KEY` ≠ `CLIENT_BENGKELIN_API_KEY`, atau `bengkelin` belum ada di `PAYMENT_CLIENTS` |
| `fetch failed` / timeout ke engine | Engine/ngrok mati, atau URL salah; ngrok gratis kadang menampilkan halaman peringatan → tambahkan header `ngrok-skip-browser-warning: true` di klien server |
| Status tetap PENDING setelah bayar | Event engine tidak sampai: cek `CLIENT_BENGKELIN_WEBHOOK_URL`, secret, dan log `/api/payment-events`; fallback sync tetap jalan |
| `401 INVALID_SIGNATURE` di `/api/payment-events` | Signature dihitung dari body yang sudah di-parse; gunakan `await req.text()` (raw body) |
| Env terbaca `undefined` | Lupa redeploy setelah menambah env, atau env hanya dicentang di Preview |
