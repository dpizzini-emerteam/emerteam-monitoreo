-- mon_54: corrige la hora de las alertas del SMN ya guardadas.
-- Los CAP de alertas del SMN publican la hora UTC con el rótulo "-03:00" (el archivo
-- CAP_20261217211035 declara sent 21:09:54-03:00 y se descargó a las 22:05 UTC).
-- Desde esta versión mon-smn reinterpreta esas horas como UTC; acá se corrigen las filas
-- anteriores restando 3 h. Solo se tocan las alertas cuya hora de emisión, leída como UTC,
-- coincide (±45 min) con la hora del nombre del archivo; los avisos a corto plazo y las filas
-- ya corregidas no cumplen la condición. Los ids no cambian. Sin cambios de esquema.
with cand as (
  select id,
         to_timestamp(substring(fuente_url from 'CAP_([0-9]{14})_'), 'YYYYMMDDHH24MISS')::timestamp at time zone 'UTC' as hora_archivo,
         emitida
  from public.mon_alertas_smn
  where tipo = 'alerta' and emitida is not null and fuente_url ~ 'CAP_[0-9]{14}_'
)
update public.mon_alertas_smn a
set desde = a.desde - interval '3 hours',
    hasta = a.hasta - interval '3 hours',
    emitida = a.emitida - interval '3 hours'
from cand
where a.id = cand.id
  and abs(extract(epoch from (cand.emitida - interval '3 hours') - cand.hora_archivo)) <= 45 * 60
  and cand.emitida - cand.hora_archivo > interval '2 hours';
