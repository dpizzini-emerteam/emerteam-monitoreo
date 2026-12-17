-- Baja desde el propio correo (pedido de Diego, 17/12/2026).
-- Cada destinatario tiene un identificador propio para el enlace de baja; la baja la registra mon-medios.
alter table public.mon_medios add column if not exists baja_token uuid not null default gen_random_uuid();
create unique index if not exists mon_medios_baja_token on public.mon_medios (baja_token);
alter table public.mon_medios add column if not exists baja_en timestamptz;
comment on column public.mon_medios.baja_token is 'Identificador del enlace de baja de cada destinatario (pie del correo y List-Unsubscribe)';
comment on column public.mon_medios.baja_en is 'Momento en que el destinatario se dio de baja desde el correo; se borra al reactivarlo';
