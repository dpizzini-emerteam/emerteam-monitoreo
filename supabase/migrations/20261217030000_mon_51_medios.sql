-- Pronóstico de estrés térmico EMERTEAM para medios (aprobado por Diego, 16/12/2026).
-- Zonas fijas (Palermo, Vial Costero de Vicente López, Costanera Sur) para sábados, domingos y feriados, de 7 a 11 h.
-- Cada zona y día se procesa como un evento interno (tipo 'medios'), con la misma corrección y escala que los eventos;
-- no se muestra en los listados ni genera avisos a organizadores.

alter table public.mon_eventos add column if not exists tipo text not null default 'evento';
alter table public.mon_eventos add constraint mon_eventos_tipo_check check (tipo in ('evento', 'medios'));
alter table public.mon_eventos add column if not exists zona text;
create unique index if not exists mon_eventos_medios_zona_dia on public.mon_eventos (zona, largada) where tipo = 'medios';

-- Destinatarios: una o dos direcciones por medio
create table public.mon_medios (
  id uuid primary key default gen_random_uuid(),
  medio text not null,
  programa text,
  nombre text,
  email text not null unique check (email = lower(email)),
  activo boolean not null default true,
  terminos_enviados_en timestamptz,
  creado_por text,
  creado_en timestamptz not null default now()
);
alter table public.mon_medios enable row level security;

-- Pronóstico horario de cada zona (consenso corregido, el mismo que usa la web)
create table public.mon_medios_horas (
  evento_id uuid not null references public.mon_eventos (id) on delete cascade,
  valido timestamptz not null,
  wbgt numeric,
  t2m numeric,
  hr numeric,
  viento10 numeric,
  nivel smallint,
  confianza text,
  n_fuentes smallint,
  calculado_en timestamptz not null default now(),
  primary key (evento_id, valido)
);
alter table public.mon_medios_horas enable row level security;

-- Envíos realizados: uno por día pronosticado y tipo (víspera, definitivo, actualización)
create table public.mon_medios_envios (
  id bigserial primary key,
  dia date not null,
  tipo text not null check (tipo in ('vispera', 'definitivo', 'actualizacion')),
  enviado_en timestamptz not null default now(),
  destinatarios integer not null default 0,
  asunto text,
  html text,
  detalle jsonb,
  unique (dia, tipo)
);
alter table public.mon_medios_envios enable row level security;

-- Feriados nacionales (los sábados y domingos se cubren siempre)
create table public.mon_feriados (
  fecha date primary key,
  nombre text not null
);
alter table public.mon_feriados enable row level security;

insert into public.mon_feriados (fecha, nombre) values
  ('2026-12-25', 'Navidad'),
  ('2027-01-01', 'Año Nuevo'),
  ('2027-02-08', 'Carnaval'),
  ('2027-02-09', 'Carnaval'),
  ('2027-03-24', 'Día Nacional de la Memoria por la Verdad y la Justicia'),
  ('2027-03-26', 'Viernes Santo'),
  ('2027-04-02', 'Día del Veterano y de los Caídos en la Guerra de Malvinas'),
  ('2027-05-25', 'Día de la Revolución de Mayo'),
  ('2027-07-09', 'Día de la Independencia'),
  ('2027-12-08', 'Inmaculada Concepción de María')
on conflict do nothing;

-- Medio con acceso a la web: su correo está dado de alta y activo
create or replace function mon_priv.mon_es_medio()
returns boolean language sql stable security definer set search_path to ''
as $$ select exists (select 1 from public.mon_medios m where m.email = mon_priv.mon_email() and m.activo) $$;

create policy mon_medios_admin_sel on public.mon_medios for select using (mon_priv.mon_es_admin() or email = mon_priv.mon_email());
create policy mon_medios_editor on public.mon_medios for all using (mon_priv.mon_es_editor()) with check (mon_priv.mon_es_editor());

create policy mon_medios_horas_sel on public.mon_medios_horas for select using (mon_priv.mon_es_admin());

create policy mon_medios_envios_sel on public.mon_medios_envios for select using (mon_priv.mon_es_admin() or mon_priv.mon_es_medio());

create policy mon_feriados_sel on public.mon_feriados for select using (mon_priv.mon_es_admin());
create policy mon_feriados_editor on public.mon_feriados for all using (mon_priv.mon_es_editor()) with check (mon_priv.mon_es_editor());
