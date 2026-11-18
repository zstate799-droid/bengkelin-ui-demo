# Demo API Status — Bengkelin Web

Status per 18 November 2026.

## Ringkasan

Aplikasi punya dua mode (`NEXT_PUBLIC_API_MODE`):

| Mode | Data | Pembayaran |
|---|---|---|
| `mock` (default) | Mock layer di browser (`/mocks`, `localStorage`) | Halaman pembayaran simulasi + panel Demo |
| `real` | Server Bengkelin di repo ini (`app/api/*`) + Postgres | **Zerostate Payment Engine → Xendit** (server-to-server) |

- Frontend **tidak pernah** memanggil Payment Engine langsung; API key engine hanya dipakai di
  `lib/server/engine.ts` (server-only).
- Semua `services/*-service.ts` punya implementasi mock dan real dengan interface yang sama; hooks & UI tidak tahu modenya.
- Panduan deploy & konfigurasi: [`DEPLOY_VERCEL.md`](DEPLOY_VERCEL.md).

Label: `REAL API` = server Bengkelin + engine · `MOCK` = simulasi di browser · `STATIC` = data tetap di kode ·
`SIMULATED` = aksi pihak luar yang disimulasikan · `TODO BACKEND` = belum ada.

## Tabel fitur

| Feature | Mode `mock` | Mode `real` | Implementasi real | TODO |
|---|---|---|---|---|
| Login | SIMULATED | SIMULATED | 1 akun demo; server memakai user tetap (`currentUserId()` di `lib/server/http.ts`) | Auth sungguhan (session cookie) |
| Kategori, daftar & detail bengkel, mekanik | STATIC | STATIC | `lib/catalog/data.ts` | Endpoint katalog + data mitra asli |
| Kendaraan saya | MOCK | REAL API | `app/api/vehicles` → tabel `vehicles` | — |
| Buat & lihat booking | MOCK | REAL API | `app/api/bookings` → tabel `bookings` | — |
| Bayar (buat tagihan) | MOCK | REAL API | `POST /api/bookings/{id}/pay` → engine `POST /api/v1/orders` (Idempotency-Key per booking), redirect ke `payment_url` Xendit | — |
| Daftar mitra bengkel ke engine | — | REAL API | Otomatis saat pembayaran pertama: engine `POST /api/v1/partners` (`external_ref` = id bengkel), disimpan di `workshop_partners` | Email mitra asli untuk sub-account Xendit |
| Halaman pembayaran | SIMULATED (`/bayar/{orderId}`) | Xendit Checkout | — | — |
| Status pembayaran (polling) | MOCK | REAL API | `GET /api/bookings/{id}/payment` membaca DB, menyegarkan dari engine `GET /orders/{id}` (throttle 4 dtk), `POST /orders/{id}/sync` jika PENDING > 1 menit setelah redirect sukses | — |
| Event engine (webhook) | SIMULATED | REAL API | `POST /api/payment-events`: HMAC-SHA256 `X-Timestamp.rawBody`, toleransi 300 dtk, idempotent `event_id`, lalu ambil snapshot order terbaru | — |
| Pembayaran gagal | SIMULATED | REAL API (turunan) | Engine tidak punya status FAILED: `lastAttempt=FAILED` diisi saat user kembali lewat `failure_redirect_url` (`?hasil=gagal`); order tetap PENDING | — |
| Kedaluwarsa | SIMULATED | REAL API | Dari engine (`order.expired`), batas `PAYMENT_EXPIRES_IN_SECONDS` | — |
| Batalkan + refund penuh | MOCK | REAL API | engine `POST /orders/{id}/cancel` (hanya saat Terjadwal/HELD) | Refund Xendit di engine masih manual (`AWAITING_MANUAL`) |
| Komplain | MOCK | REAL API | engine `POST /orders/{id}/disputes` | — |
| Pesanan diterima | MOCK | REAL API | engine `POST /orders/{id}/confirm` → RELEASING → RELEASED | Transfer ke sub-account menunggu xenPlatform aktif |
| Auto-release setelah masa tahan | SIMULATED | REAL API | Scheduler engine (3 hari setelah `/complete`), tercermin lewat event/polling | — |
| Bengkel mulai / selesai | SIMULATED | SIMULATED | Panel demo → `POST /api/demo/bookings/{id}/start` (DB) dan `/complete` (engine `/complete`) | Aplikasi mitra bengkel |
| Keputusan komplain | SIMULATED | SIMULATED | Panel demo → engine `POST /orders/{id}/disputes/resolve` (0 = tolak, total = refund penuh) | Panel admin |
| Biaya layanan | MOCK (2% + Rp1.000) | REAL API | Dihitung & dikunci engine (fee rule `CUSTOMER_SERVICE_FEE`); checkout menampilkan preview sebelum tagihan dibuat | Buat fee rule di engine |
| Reset data demo | SIMULATED | SIMULATED | `POST /api/demo/reset`: hapus booking & kendaraan user demo di DB Bengkelin (order engine tetap) | Demo saja |

## Pemetaan status engine → status booking

Fungsi `applyEngineOrder` / `deriveStatus` di `lib/server/bookings.ts`:

| Status order engine | Status booking Bengkelin |
|---|---|
| `PENDING` | `AWAITING_PAYMENT` |
| `PAID` / `HELD` (tanpa `hold_until`) | `SCHEDULED` (atau tetap `IN_PROGRESS` jika bengkel sudah mulai) |
| `HELD` + `hold_until` (setelah `/complete`) | `WAITING_CONFIRMATION` |
| `DISPUTED` | `DISPUTED` |
| `RELEASING` / `RELEASED` | `DONE` |
| `REFUNDING` / `REFUNDED` | `CANCELLED` |
| `EXPIRED` | `EXPIRED` |

`SCHEDULED → IN_PROGRESS` adalah langkah alur kerja bengkel (bukan status engine), saat ini lewat panel demo.

## Skema database (dibuat otomatis, `lib/server/db.ts`)

`vehicles`, `bookings` (data booking + objek `payment` JSONB yang mencerminkan order engine, `idem_key_pay`,
timeline), `workshop_partners` (id bengkel → `partner_id` engine), `processed_events` (idempotensi webhook).

## Catatan dari repo Payment Engine yang memengaruhi frontend

- Order PENDING belum bisa dibatalkan lewat API engine; UI menampilkan "otomatis batal jika tidak dibayar".
- Refund Xendit saat ini manual (`AWAITING_MANUAL`), jadi status *Pengembalian dana diproses* bisa bertahan lama.
- Engine belum punya endpoint list order; daftar pesanan disimpan di DB Bengkelin.
