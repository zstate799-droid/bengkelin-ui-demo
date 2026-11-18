import "server-only";

import { mkdirSync } from "node:fs";
import path from "node:path";
import { ConfigError, serverEnv } from "./env";

/**
 * Minimal SQL adapter over two drivers:
 *  - DATABASE_URL set  → `postgres` (Neon / any Postgres; Vercel production)
 *  - DATABASE_URL empty → embedded PGlite in .data/pglite (local dev only)
 *
 * Positional parameters ($1, $2, …) work the same on both.
 */
type Row = Record<string, unknown>;
interface Db {
  query<T extends Row = Row>(text: string, params?: unknown[]): Promise<T[]>;
}

const SCHEMA = `
create table if not exists vehicles (
  id text primary key,
  user_id text not null,
  type text not null,
  brand text not null,
  model text not null,
  year int not null,
  plate text not null,
  color text,
  created_at timestamptz not null default now(),
  unique (user_id, plate)
);
create table if not exists bookings (
  id text primary key,
  code text not null unique,
  user_id text not null,
  workshop_id text not null,
  vehicle_id text not null,
  mechanic_id text,
  items jsonb not null,
  schedule_date text not null,
  time_slot text not null,
  notes text not null default '',
  status text not null,
  payment jsonb,
  idem_key_pay text,
  cancel_reason text,
  dispute_reason text,
  timeline jsonb not null default '[]'::jsonb,
  engine_synced_at timestamptz,
  provider_synced_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists bookings_user_idx on bookings (user_id, created_at desc);
create table if not exists workshop_partners (
  workshop_id text primary key,
  engine_partner_id text not null,
  created_at timestamptz not null default now()
);
create table if not exists processed_events (
  event_id text primary key,
  event_type text,
  processed_at timestamptz not null default now()
);
`;

const g = globalThis as unknown as { __bengkelinDb?: Promise<Db> };

async function connect(): Promise<Db> {
  const url = serverEnv.databaseUrl();
  let db: Db;
  if (url) {
    const { default: postgres } = await import("postgres");
    // prepare:false keeps it compatible with poolers (Neon pooled URL / PgBouncer).
    const sql = postgres(url, { max: 3, prepare: false, idle_timeout: 20, connect_timeout: 15 });
    db = {
      query: async <T extends Row>(text: string, params: unknown[] = []) =>
        (await sql.unsafe(text, params as never[])) as unknown as T[],
    };
  } else {
    if (serverEnv.isVercel()) {
      throw new ConfigError("DATABASE_URL wajib diisi di Vercel (Storage → Neon). PGlite hanya untuk lokal.");
    }
    const { PGlite } = await import("@electric-sql/pglite");
    const dir = path.join(process.cwd(), ".data", "pglite");
    mkdirSync(dir, { recursive: true });
    const pg = new PGlite(dir);
    db = { query: async <T extends Row>(text: string, params: unknown[] = []) => (await pg.query<T>(text, params)).rows };
  }
  for (const stmt of SCHEMA.split(";").map((s) => s.trim()).filter(Boolean)) {
    await db.query(stmt);
  }
  return db;
}

export function getDb(): Promise<Db> {
  if (!g.__bengkelinDb) {
    g.__bengkelinDb = connect().catch((e) => {
      g.__bengkelinDb = undefined; // allow retry on next request
      throw e;
    });
  }
  return g.__bengkelinDb;
}
