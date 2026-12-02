-- =====================================================================
-- Cuentas en Orden — Foto de perfil en public.profiles
-- =====================================================================

alter table public.profiles
  add column if not exists avatar_url text;
