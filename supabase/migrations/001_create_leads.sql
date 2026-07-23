create extension if not exists pgcrypto;

create table if not exists leads (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  nome text,
  email text not null,
  azienda text,
  input jsonb not null,
  risultato jsonb not null,
  stato_invio text not null default 'in_attesa'
    check (stato_invio in ('in_attesa', 'inviato', 'fallito'))
);

create index if not exists leads_created_at_idx on leads (created_at desc);
