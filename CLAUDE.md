# Reglas del repositorio

- Producto: EMERTEAM Monitoreo Ambiental. No tocar EMERTEAM METEO, SUITE ni COMMAND.
- Base de datos: Supabase `emerteam-historico-carreras` (ref timwhyxdrputxywsolck), compartida con EMERTEAM SUITE.
  - Solo tablas con prefijo `mon_` en public; funciones de permiso en el esquema `mon_priv`.
  - RLS activo en toda tabla nueva desde su creación.
  - No modificar tablas, políticas, triggers ni plantillas de correo existentes de SUITE. No crear triggers en auth.users.
  - Excepción aprobada por Diego (20/10/2026): las políticas de SUITE exigen `suite_priv.es_equipo()` (lista `suite_priv.equipo`), porque la autenticación es compartida con los organizadores de Monitoreo. Ver supabase/suite/.
- Escala WBGT para running y eventos de participación masiva: banderas del ACSM (Armstrong et al., 2007): verde < 18 °C, amarilla 18 a 23, roja 23 a 28, negra desde 28 °C. Aprobado por Diego (16/12/2026), a partir de la respuesta de World Athletics (Adami, 29/11/2026): la tabla 1 de World Athletics 2020 es para la World Athletics Series y solo se conserva para mostrar los informes aprobados con ella. Ningún umbral del ACSM se rotula como World Athletics.
- Disciplinas (aprobado por Diego 20/10/2026): running, triatlón, aguas abiertas, ciclismo y montaña. Calor con la escala de cada federación (triatlón: World Triathlon; ciclismo: UCI Anexo C; el resto: banderas del ACSM 2007), rotulada con su autor. Lo que no tiene norma publicada (viento sobre ciclistas, oleaje, visibilidad, frío/WCT, rayos sobre el agua) se muestra sin generar niveles ni avisos hasta que EMERTEAM fije criterio.
- Cada recomendación cita su fuente y su tipo (norma/legislación, guía internacional, consenso científico, especificación de fabricante, criterio interno EMERTEAM).
- Costo mensual cero: no usar Open-Meteo gratuito (uso no comercial). Fuentes como conectores configurables.
- Nombre del evento antes que cualquier código en archivos, correos y listados.
- Identidad visual: negro #111111, naranja #FF6A1A, gris #1A1A1A, gris técnico #7C7C7C; niveles verde #2FA34C, amarillo #C79000, naranja #FF6A1A, rojo #FF3B30. Barlow Condensed en títulos, pestañas y rótulos (mayúscula); texto corrido, formularios y datos en Atkinson Hyperlegible Next para distinguir I, l y 1 (aprobado por Diego 20/10/2026).
- Nunca publicar la service role key ni ninguna credencial en el código.
