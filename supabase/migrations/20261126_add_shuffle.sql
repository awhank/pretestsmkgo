-- Jalankan sekali di Supabase SQL Editor untuk DB yang sudah dibuat.
alter table app_settings add column if not exists pre_shuffle boolean not null default false;
alter table app_settings add column if not exists post_shuffle boolean not null default false;
