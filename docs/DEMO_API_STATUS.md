# Demo API Status — Bengkelin Web

Status per 18 November 2026.

## Ringkasan

- **Belum ada backend aplikasi Bengkelin.** Repo yang tersedia hanya `zerostate-payment-engine`
  (Payment Engine), yaitu service yang dipanggil oleh *backend* Bengkelin, bukan oleh frontend.
- Sesuai aturan integrasi Payment Engine (Panduan Integrasi bab 1), **frontend tidak pernah
  memanggil engine secara langsung** karena API key engine adalah rahasia server. Karena itu
  **tidak ada fitur yang memakai [REAL API]** saat ini.
- Semua data berjalan lewat mock layer di browser (`/mocks`, disimpan di `localStorage`), dengan
  bentuk data dan status yang meniru objek order Payment Engine agar penggantian ke API asli mudah.
- Endpoint Bengkelin di bawah adalah **USULAN** kontrak, bukan endpoint yang sudah ada.

Label:

| Label | Arti |
|---|---|
| `REAL API` | memakai backend asli |
| `MOCK` | data simulasi lewat mock layer (pengganti endpoint Bengkelin) |
| `SIMULATED` | aksi pihak luar (Xendit, bengkel, admin, scheduler) yang disimulasikan di frontend |
| `TODO BACKEND` | butuh endpoint yang belum ada |

## Tabel fitur

| Feature | Status | Implementasi saat ini | API yang dibutuhkan (Bengkelin BE, usulan) | Panggilan BE → Payment Engine | TODO |
|---|---|---|---|---|---|
| Login | SIMULATED | 1 akun demo, sesi di `localStorage` (`store/auth-store.ts`) | `POST /auth/login`, `POST /auth/logout`, `GET /me` (cookie httpOnly) | — | Ganti `services/auth-service.ts` |
| Kategori layanan | MOCK | `mocks/data.ts` | `GET /service-categories` | — | Ganti `services/catalog-service.ts` |
| Daftar & cari bengkel | MOCK | Filter `q`, kategori, jenis kendaraan di `mockCatalog` | `GET /workshops?q=&category=&vehicle_type=` | — | Idem |
| Detail bengkel, layanan, mekanik | MOCK | `mockCatalog.getWorkshop` | `GET /workshops/{id}` | — | Idem |
| Kendaraan saya | MOCK | CRUD di `mocks/db.ts` | `GET/POST /me/vehicles`, `DELETE /me/vehicles/{id}` | — | Ganti `services/vehicle-service.ts` |
| Buat booking | MOCK | `mockBookings.create` → status `AWAITING_PAYMENT` | `POST /bookings` | — (order engine dibuat saat bayar) | Ganti `services/booking-service.ts` |
| Daftar & detail pesanan | MOCK | `mockBookings.list/get`, polling 5 detik | `GET /bookings`, `GET /bookings/{id}` | BE membaca DB sendiri (diperbarui event engine) | Idem |
| Bayar (buat tagihan) | MOCK | `mockBookings.pay` membuat objek order meniru engine; `payment_url` mengarah ke halaman simulasi `/bayar/{orderId}` | `POST /bookings/{id}/pay` → `{ payment_url, total_amount, expires_at, status }` | `POST /api/v1/orders` + `Idempotency-Key` | BE menyimpan `order_id` & idempotency key |
| Halaman pembayaran | SIMULATED | `app/bayar/[orderId]` menggantikan Xendit Checkout: bayar / gagal / tutup | — (halaman Xendit asli) | Engine membuat invoice Xendit | Hapus halaman simulasi saat memakai Xendit |
| Status pembayaran (polling) | MOCK | `/pembayaran/{id}` polling 2 detik; status dari "backend", bukan dari redirect | `GET /bookings/{id}/payment` | Event `order.paid`, `order.expired`; fallback `POST /api/v1/orders/{id}/sync` jika PENDING > 1 menit | — |
| Webhook pembayaran masuk | SIMULATED | Jeda `NEXT_PUBLIC_MOCK_WEBHOOK_DELAY_MS`, lalu PENDING → HELD (`mocks/lifecycle.ts`) | — | Xendit → engine → event `order.paid` ke BE | — |
| Pembayaran gagal | SIMULATED | `lastAttempt: "FAILED"`, order tetap PENDING dan bisa dicoba lagi | Field turunan di respons `GET /bookings/{id}/payment` | Engine **tidak punya** status FAILED; BE menurunkannya dari `failure_redirect_url` | Sepakati cara BE mengisi field ini |
| Kedaluwarsa | SIMULATED | Otomatis saat `expiresAt` lewat (default demo 15 menit) atau lewat panel demo | — | Event `order.expired` | — |
| Batalkan + refund penuh | MOCK | Hanya saat `SCHEDULED` (HELD) → REFUNDING → REFUNDED | `POST /bookings/{id}/cancel { reason }` | `POST /api/v1/orders/{id}/cancel` | Engine: refund Xendit masih manual (`AWAITING_MANUAL`) |
| Bengkel mulai / selesai | SIMULATED | Tombol panel demo (pengganti aplikasi mitra) | Aplikasi/endpoint mitra (di luar scope) | Selesai → `POST /api/v1/orders/{id}/complete` (hold_until +3 hari) | — |
| Konfirmasi pesanan diterima | MOCK | `mockBookings.confirm` → RELEASING → RELEASED | `POST /bookings/{id}/confirm` | `POST /api/v1/orders/{id}/confirm` | — |
| Auto-release setelah masa tahan | SIMULATED | Otomatis saat `holdUntil` lewat, atau "Lewati masa tahan" di panel | — | Scheduler engine, event `order.released` | — |
| Komplain | MOCK | `mockBookings.dispute` → DISPUTED | `POST /bookings/{id}/disputes { reason }` | `POST /api/v1/orders/{id}/disputes` | — |
| Keputusan komplain | SIMULATED | Panel demo: tolak (dana ke bengkel) / refund penuh | Panel admin (di luar scope) | `POST /api/v1/orders/{id}/disputes/resolve` | — |
| Biaya layanan | MOCK | Preview 2% + Rp1.000 di frontend (`previewCustomerFee`) | Nominal dari respons BE | Fee rule engine `CUSTOMER_SERVICE_FEE`, dikunci saat order dibuat | Frontend hanya menampilkan nominal dari BE |
| Reset data demo | SIMULATED | Panel demo / Profil | — | — | Demo saja |

## Usulan bentuk respons `GET /bookings/{id}`

Frontend memakai tipe `BookingDetail` (`types/index.ts`). Objek `payment` sengaja meniru order engine
(camelCase di frontend, snake_case di engine):

```jsonc
{
  "id": "bk_…", "code": "BKL-2026-000121", "status": "SCHEDULED",
  "workshop": { … }, "vehicle": { … }, "mechanic": { … },
  "items": [{ "serviceId": "svc-ac-1", "name": "Servis Berkala 10.000 km", "price": 450000, "durationMinutes": 120 }],
  "scheduleDate": "2026-11-19", "timeSlot": "10:00", "notes": "",
  "payment": {
    "orderId": "…", "externalId": "ZS-…", "merchantOrderRef": "BKL-2026-000121",
    "status": "HELD",              // PENDING | PAID | HELD | EXPIRED | DISPUTED | REFUNDING | REFUNDED | RELEASING | RELEASED
    "serviceAmount": 450000, "customerFeeAmount": 10000, "totalAmount": 460000,
    "paymentUrl": "https://checkout-staging.xendit.co/web/…",
    "expiresAt": "2026-11-19T23:00:00+07:00", "paidAt": "…", "paymentChannel": "BCA_VA",
    "holdUntil": null, "refundAmount": null, "needsReview": false,
    "lastAttempt": null            // turunan BE dari failure redirect (bukan field engine)
  },
  "timeline": [{ "at": "…", "title": "Pembayaran berhasil", "description": "…" }]
}
```

Status booking (`AWAITING_PAYMENT`, `SCHEDULED`, `IN_PROGRESS`, `WAITING_CONFIRMATION`, `DONE`,
`DISPUTED`, `CANCELLED`, `EXPIRED`) adalah alur kerja milik Bengkelin, terpisah dari status order engine.

## Cara mengganti mock dengan API asli

1. Buat backend Bengkelin dengan endpoint di atas (BE yang memegang API key engine dan menerima event engine).
2. Isi `NEXT_PUBLIC_API_BASE_URL`, set `NEXT_PUBLIC_API_MODE=real`.
3. Di tiap `services/*-service.ts`, ganti `= mockXxx` dengan implementasi memakai `apiRequest()` dari
   `lib/api/client.ts` (contoh ada di komentar `booking-service.ts`). Interface service sudah tetap,
   jadi hooks dan UI tidak perlu diubah.
4. Hapus `mocks/`, `services/demo-service.ts`, `app/bayar/`, dan `components/shared/demo-panel.tsx`.

Cari `TODO(BACKEND)` di kode untuk semua titik penggantian.

## Catatan dari repo Payment Engine yang memengaruhi frontend

- Order PENDING belum bisa dibatalkan lewat API engine; demo hanya menampilkan "otomatis batal jika tidak dibayar".
- Refund Xendit saat ini manual (`AWAITING_MANUAL`), jadi di produksi status REFUNDING bisa bertahan lama.
- Belum ada endpoint list order di engine; daftar pesanan harus disimpan di DB backend Bengkelin.
