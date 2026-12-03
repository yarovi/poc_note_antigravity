-- Script de inicialización de base de datos — Notes Manager (CR-01: Supabase PostgreSQL)
-- Ejecutar en Supabase Dashboard -> SQL Editor sobre el proyecto gratuito asignado.

create table if not exists notes_manager.notes (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(trim(title)) between 1 and 100),
  content text not null check (char_length(trim(content)) between 1 and 5000),
  category text not null check (category in ('PERSONAL', 'WORK', 'STUDY', 'OTHER')),
  status text not null default 'ACTIVE' check (status in ('ACTIVE', 'ARCHIVED')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Índice para listado por estado ordenado por updated_at descendente e id descendente (RN-15)
create index if not exists idx_notes_status_updated_id
  on notes_manager.notes (status, updated_at desc, id desc);

-- Seguridad: impedir acceso directo mediante API pública / SDK cliente (anon y authenticated)
alter table notes_manager.notes enable row level security;
revoke all on table notes_manager.notes from anon, authenticated;
