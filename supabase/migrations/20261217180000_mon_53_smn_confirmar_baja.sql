-- Confirmación de la baja de alertas del SMN (17/12/2026).
-- Una alerta que deja de figurar en el índice del SMN no se da por levantada en la primera lectura:
-- se cuentan las lecturas válidas en que falta y desde cuándo falta, y se levanta recién cuando
-- la ausencia se confirma (ver supabase/functions/mon-smn). Una alerta que el SMN reemplaza por otra
-- del mismo fenómeno con vigencia superpuesta (cambio de horario o de color) queda como 'modificada'
-- y guarda cuál la reemplaza, para avisar una actualización y no una baja.
alter table public.mon_alertas_smn
  add column if not exists ausencias smallint not null default 0,
  add column if not exists ausente_desde timestamptz,
  add column if not exists reemplazada_por text;
