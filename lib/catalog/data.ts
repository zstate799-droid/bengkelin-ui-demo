/**
 * [STATIC] Demo catalog (workshops, services, mechanics, categories) — used by both mock and real mode.
 * TODO(BACKEND): Replace with workshop catalog endpoints (see docs/DEMO_API_STATUS.md).
 */
import type { Mechanic, ServiceCategory, User, Vehicle, Workshop, WorkshopService } from "@/types";

export const CATEGORIES: ServiceCategory[] = [
  { id: "servis-rutin", name: "Servis Rutin", icon: "wrench" },
  { id: "ganti-oli", name: "Ganti Oli", icon: "droplet" },
  { id: "tune-up", name: "Tune Up", icon: "gauge" },
  { id: "ban", name: "Ban & Velg", icon: "circle-dot" },
  { id: "rem", name: "Rem", icon: "disc" },
  { id: "ac", name: "AC Mobil", icon: "snowflake" },
  { id: "kelistrikan", name: "Kelistrikan", icon: "zap" },
  { id: "cuci", name: "Cuci & Detailing", icon: "sparkles" },
];

export const WORKSHOPS: Workshop[] = [
  {
    id: "ws-jaya-motor",
    name: "Bengkel Jaya Motor",
    tagline: "Spesialis motor matic & bebek sejak 2009",
    address: "Jl. Fatmawati Raya No. 12",
    area: "Cilandak",
    city: "Jakarta Selatan",
    phone: "021-7654-3210",
    rating: 4.8,
    reviewCount: 312,
    distanceKm: 1.2,
    openHours: "08.00 – 17.00",
    vehicleTypes: ["motor"],
    categoryIds: ["servis-rutin", "ganti-oli", "tune-up", "rem", "kelistrikan"],
    cover: ["#1d4ed8", "#38bdf8"],
    verified: true,
    facilities: ["Ruang tunggu ber-AC", "Wi-Fi", "Garansi servis 7 hari"],
  },
  {
    id: "ws-autocare-kemang",
    name: "AutoCare Kemang",
    tagline: "Perawatan mobil lengkap dengan mekanik bersertifikat",
    address: "Jl. Kemang Raya No. 45",
    area: "Mampang Prapatan",
    city: "Jakarta Selatan",
    phone: "021-7190-5566",
    rating: 4.7,
    reviewCount: 528,
    distanceKm: 2.5,
    openHours: "08.00 – 18.00",
    vehicleTypes: ["mobil"],
    categoryIds: ["servis-rutin", "ganti-oli", "tune-up", "rem", "ac", "kelistrikan"],
    cover: ["#0f766e", "#2dd4bf"],
    verified: true,
    facilities: ["Ruang tunggu ber-AC", "Musala", "Antar-jemput kendaraan", "Garansi servis 14 hari"],
  },
  {
    id: "ws-sinar-abadi",
    name: "Sinar Abadi Motor",
    tagline: "Servis cepat, harga bersahabat",
    address: "Jl. RS Fatmawati No. 88",
    area: "Pondok Labu",
    city: "Jakarta Selatan",
    phone: "0812-8899-1020",
    rating: 4.6,
    reviewCount: 187,
    distanceKm: 0.8,
    openHours: "07.30 – 16.30",
    vehicleTypes: ["motor"],
    categoryIds: ["servis-rutin", "ganti-oli", "ban", "rem"],
    cover: ["#c2410c", "#fb923c"],
    verified: false,
    facilities: ["Wi-Fi", "Garansi servis 3 hari"],
  },
  {
    id: "ws-garasi-pratama",
    name: "Garasi Pratama Tebet",
    tagline: "Bengkel umum motor & mobil, buka setiap hari",
    address: "Jl. Tebet Raya No. 21",
    area: "Tebet",
    city: "Jakarta Selatan",
    phone: "021-8370-1122",
    rating: 4.9,
    reviewCount: 641,
    distanceKm: 4.1,
    openHours: "08.00 – 20.00",
    vehicleTypes: ["motor", "mobil"],
    categoryIds: ["servis-rutin", "ganti-oli", "tune-up", "ban", "rem", "kelistrikan", "cuci"],
    cover: ["#4338ca", "#a78bfa"],
    verified: true,
    facilities: ["Ruang tunggu ber-AC", "Kafe", "Wi-Fi", "Parkir luas", "Garansi servis 14 hari"],
  },
  {
    id: "ws-bintang-ban",
    name: "Bintang Ban & Oli",
    tagline: "Pusat ban, velg, dan oli kendaraan",
    address: "Jl. Pangeran Antasari No. 7",
    area: "Cipete",
    city: "Jakarta Selatan",
    phone: "021-7509-8877",
    rating: 4.5,
    reviewCount: 96,
    distanceKm: 3.3,
    openHours: "08.00 – 17.00",
    vehicleTypes: ["motor", "mobil"],
    categoryIds: ["ban", "ganti-oli"],
    cover: ["#334155", "#94a3b8"],
    verified: true,
    facilities: ["Spooring & balancing", "Nitrogen gratis"],
  },
  {
    id: "ws-cahaya-ac",
    name: "Cahaya Teknik AC Mobil",
    tagline: "Spesialis AC & kelistrikan mobil",
    address: "Jl. Warung Buncit Raya No. 160",
    area: "Pancoran",
    city: "Jakarta Selatan",
    phone: "0813-1122-3344",
    rating: 4.7,
    reviewCount: 233,
    distanceKm: 5.6,
    openHours: "09.00 – 17.00",
    vehicleTypes: ["mobil"],
    categoryIds: ["ac", "kelistrikan"],
    cover: ["#0369a1", "#67e8f9"],
    verified: true,
    facilities: ["Ruang tunggu ber-AC", "Garansi kompresor 30 hari"],
  },
];

const s = (
  workshopId: string,
  id: string,
  categoryId: string,
  vehicleType: "motor" | "mobil",
  name: string,
  price: number,
  durationMinutes: number,
  description: string,
  includes?: string[],
): WorkshopService => ({ id, workshopId, categoryId, vehicleType, name, price, durationMinutes, description, includes });

export const SERVICES: WorkshopService[] = [
  // Bengkel Jaya Motor
  s("ws-jaya-motor", "svc-jm-1", "servis-rutin", "motor", "Servis Rutin Motor Matic", 85_000, 60, "Pemeriksaan menyeluruh, pembersihan CVT, setel rem, dan cek kelistrikan.", ["Pembersihan CVT", "Setel rem", "Cek aki"]),
  s("ws-jaya-motor", "svc-jm-2", "ganti-oli", "motor", "Ganti Oli Mesin + Oli Gardan", 95_000, 20, "Oli mesin 0,8 L dan oli gardan 120 ml.", ["Oli Shell Advance 0,8 L", "Oli gardan 120 ml"]),
  s("ws-jaya-motor", "svc-jm-3", "tune-up", "motor", "Tune Up Injeksi", 150_000, 75, "Pembersihan throttle body, injektor, dan reset ECU.", ["Pembersihan injektor", "Reset ECU", "Ganti busi"]),
  s("ws-jaya-motor", "svc-jm-4", "rem", "motor", "Ganti Kampas Rem Depan", 65_000, 30, "Termasuk kampas rem original dan pembersihan kaliper."),
  s("ws-jaya-motor", "svc-jm-5", "kelistrikan", "motor", "Cek & Ganti Aki Kering", 275_000, 20, "Aki kering 12V 5Ah, garansi 6 bulan."),
  // AutoCare Kemang
  s("ws-autocare-kemang", "svc-ac-1", "servis-rutin", "mobil", "Servis Berkala 10.000 km", 450_000, 120, "Paket servis berkala sesuai buku manual, 25 titik pemeriksaan.", ["Ganti oli mesin", "Filter oli", "Cek 25 titik"]),
  s("ws-autocare-kemang", "svc-ac-2", "ganti-oli", "mobil", "Ganti Oli Sintetis 4 L", 520_000, 30, "Oli full sintetis 5W-30 4 liter + filter oli.", ["Oli sintetis 5W-30 4 L", "Filter oli"]),
  s("ws-autocare-kemang", "svc-ac-3", "tune-up", "mobil", "Tune Up Mesin Bensin", 380_000, 90, "Pembersihan throttle body, ganti busi, dan scanning ECU."),
  s("ws-autocare-kemang", "svc-ac-4", "rem", "mobil", "Ganti Kampas Rem Depan", 350_000, 60, "Kampas rem depan + bubut cakram."),
  s("ws-autocare-kemang", "svc-ac-5", "ac", "mobil", "Servis AC Ringan", 250_000, 60, "Pembersihan filter kabin, cek tekanan, dan tambah freon."),
  // Sinar Abadi Motor
  s("ws-sinar-abadi", "svc-sa-1", "servis-rutin", "motor", "Servis Ringan Motor", 60_000, 45, "Setel rantai/CVT, rem, dan pemeriksaan umum."),
  s("ws-sinar-abadi", "svc-sa-2", "ganti-oli", "motor", "Ganti Oli Mesin", 55_000, 15, "Oli mesin 0,8 L SAE 10W-30."),
  s("ws-sinar-abadi", "svc-sa-3", "ban", "motor", "Ganti Ban Tubeless Belakang", 245_000, 30, "Ban tubeless ukuran 90/90-14."),
  s("ws-sinar-abadi", "svc-sa-4", "rem", "motor", "Ganti Minyak Rem", 40_000, 20, "Kuras dan ganti minyak rem DOT 3."),
  // Garasi Pratama Tebet
  s("ws-garasi-pratama", "svc-gp-1", "servis-rutin", "motor", "Servis Lengkap Motor", 120_000, 75, "Servis rutin + pembersihan karburator/injeksi."),
  s("ws-garasi-pratama", "svc-gp-2", "servis-rutin", "mobil", "Servis Berkala Mobil", 395_000, 120, "Paket servis berkala + pengecekan kaki-kaki.", ["Ganti oli mesin", "Cek kaki-kaki", "Cek 20 titik"]),
  s("ws-garasi-pratama", "svc-gp-3", "ganti-oli", "mobil", "Ganti Oli Mesin Mobil", 340_000, 30, "Oli semi sintetis 10W-40 4 liter."),
  s("ws-garasi-pratama", "svc-gp-4", "ban", "mobil", "Spooring & Balancing", 200_000, 60, "Spooring 4 roda + balancing."),
  s("ws-garasi-pratama", "svc-gp-5", "kelistrikan", "mobil", "Scanning & Diagnosa ECU", 150_000, 30, "Pembacaan kode error dan laporan diagnosa."),
  s("ws-garasi-pratama", "svc-gp-6", "cuci", "mobil", "Cuci Mobil + Vakum Interior", 75_000, 45, "Cuci body, semir ban, vakum interior."),
  // Bintang Ban & Oli
  s("ws-bintang-ban", "svc-bb-1", "ban", "mobil", "Ganti Ban Mobil R15 (1 pcs)", 850_000, 30, "Ban R15 185/65 + pasang & balancing."),
  s("ws-bintang-ban", "svc-bb-2", "ban", "motor", "Tambal Ban Tubeless", 25_000, 15, "Tambal ban tubeless + isi nitrogen."),
  s("ws-bintang-ban", "svc-bb-3", "ganti-oli", "motor", "Ganti Oli Motor", 60_000, 15, "Oli mesin 1 L SAE 10W-40."),
  s("ws-bintang-ban", "svc-bb-4", "ganti-oli", "mobil", "Ganti Oli Mobil", 360_000, 30, "Oli 10W-40 4 liter + filter oli."),
  // Cahaya Teknik AC Mobil
  s("ws-cahaya-ac", "svc-ct-1", "ac", "mobil", "Servis AC Besar", 650_000, 180, "Bongkar dan bersihkan evaporator, ganti filter, isi freon."),
  s("ws-cahaya-ac", "svc-ct-2", "ac", "mobil", "Isi Freon R134a", 200_000, 30, "Vakum sistem + isi freon R134a."),
  s("ws-cahaya-ac", "svc-ct-3", "kelistrikan", "mobil", "Perbaikan Kelistrikan Lampu", 175_000, 60, "Diagnosa dan perbaikan sistem lampu."),
];

export const MECHANICS: Mechanic[] = [
  { id: "mk-1", workshopId: "ws-jaya-motor", name: "Slamet Riyadi", specialty: "Motor matic & injeksi", experienceYears: 14, rating: 4.9 },
  { id: "mk-2", workshopId: "ws-jaya-motor", name: "Andi Pratama", specialty: "Kelistrikan motor", experienceYears: 6, rating: 4.7 },
  { id: "mk-3", workshopId: "ws-autocare-kemang", name: "Rizky Hidayat", specialty: "Mesin bensin & diesel", experienceYears: 10, rating: 4.8 },
  { id: "mk-4", workshopId: "ws-autocare-kemang", name: "Dedi Kurniawan", specialty: "AC & kelistrikan mobil", experienceYears: 8, rating: 4.7 },
  { id: "mk-5", workshopId: "ws-sinar-abadi", name: "Joko Susilo", specialty: "Servis umum motor", experienceYears: 12, rating: 4.6 },
  { id: "mk-6", workshopId: "ws-garasi-pratama", name: "Bambang Wijaya", specialty: "Kaki-kaki & suspensi", experienceYears: 15, rating: 4.9 },
  { id: "mk-7", workshopId: "ws-garasi-pratama", name: "Fajar Nugroho", specialty: "Motor sport & matic", experienceYears: 7, rating: 4.8 },
  { id: "mk-8", workshopId: "ws-bintang-ban", name: "Herman Saputra", specialty: "Ban & spooring", experienceYears: 9, rating: 4.5 },
  { id: "mk-9", workshopId: "ws-cahaya-ac", name: "Agus Setiawan", specialty: "Sistem AC mobil", experienceYears: 11, rating: 4.8 },
];

export const DEMO_USER: User = {
  id: "usr-rina",
  name: "Rina Wulandari",
  email: "rina@demo.bengkelin.id",
  phone: "0812-3456-7890",
  memberSince: "2025-03-14",
};

export const DEMO_PASSWORD = "demo1234";

export const SEED_VEHICLES: Vehicle[] = [
  { id: "veh-vario", type: "motor", brand: "Honda", model: "Vario 160", year: 2023, plate: "B 4521 KJT", color: "Hitam" },
  { id: "veh-avanza", type: "mobil", brand: "Toyota", model: "Avanza 1.5 G", year: 2021, plate: "B 1987 SRA", color: "Silver" },
];
