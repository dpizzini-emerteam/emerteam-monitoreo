-- Escala de calor de running, aguas abiertas y montaña: banderas del ACSM (2007) en lugar de la tabla 1 de World Athletics 2020.
-- World Athletics indica el ACSM para eventos de participación masiva (consulta de EMERTEAM, nov 2026).
-- Niveles de calor: 0 verde (< 18 °C), 1 amarilla (18 a 23), 2 roja (23 a 28), 3 negra (desde 28).
comment on column public.mon_avisos_config.calor_nivel is 'Nivel de la escala de calor de la disciplina desde el que se avisa (running: 1 bandera amarilla, 2 roja, 3 negra del ACSM). Personal: excede carga moderada.';
