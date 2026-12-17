// EMERTEAM Monitoreo Ambiental · Pronóstico de estrés térmico EMERTEAM para medios
// Aprobado por Diego (16/12/2026): sábados, domingos y feriados, franja de 7 a 11 h, tres zonas (Palermo primero).
// Envíos por correo (hora de Buenos Aires): víspera 18:00, definitivo 5:15 y actualización 7:30.
// Corre cada 15 minutos (pg_cron) y además:
//  · crea las zonas de los próximos días como eventos internos (tipo 'medios'), que el procesamiento horario
//    pronostica con la misma corrección y la misma escala (banderas del ACSM) que los eventos;
//  · envía a cada medio nuevo el correo de alta con los términos de uso.
// A pedido de un editor de EMERTEAM (sesión de la web): vista previa ("vista") y envío de prueba a sí mismo ("prueba").
// Baja desde el correo (17/12/2026): enlace personal al pie (página de la web con botón de confirmación) y baja en un clic
// del cliente de correo (encabezados List-Unsubscribe y List-Unsubscribe-Post, RFC 8058).
// Las zonas repiten config/umbrales.json → medios: si se cambian allá, cambiarlas también acá.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import nodemailer from "npm:nodemailer@6.9.16";

const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const WEB = Deno.env.get("MON_URL_WEB") ?? "https://riesgoambiental.emerteam.com.ar";
const FUNCION = `${Deno.env.get("SUPABASE_URL")}/functions/v1/mon-medios`;
const MARCA_BAJA = "%%BAJA%%"; // lugar del enlace de baja en el pie; se completa por destinatario al enviar
const ES_TOKEN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const ZONAS = [
  { zid: "palermo", nombre: "Palermo", direccion: "Av. Figueroa Alcorta y Dorrego", lat: -34.5654, lon: -58.4201, en: "En Palermo" },
  { zid: "vicente_lopez", nombre: "Vial Costero de Vicente López", direccion: "Av. Raúl Ricardo Alfonsín y Laprida", lat: -34.5293, lon: -58.4626, en: "En el Vial Costero de Vicente López" },
  { zid: "costanera_sur", nombre: "Costanera Sur", direccion: "Macacha Güemes y Av. de los Italianos", lat: -34.6048, lon: -58.3615, en: "En Costanera Sur" },
];
const DESDE_H = 7;
const HASTA_H = 11;
const COPIA = ["dpizzini@emerteam.com.ar"];
const ESTACION = "AEROPARQUE AERO"; // la más cercana a Palermo, para la actualización de las 7:30
const CORTES = [18, 23, 28]; // banderas del ACSM (2007)
const BANDERA = ["verde", "amarilla", "roja", "negra"];
const FONDO = ["#2FA34C", "#F5C400", "#FF3B30", "#111111"];
const TEXTO = ["#111111", "#111111", "#111111", "#FFFFFF"];
const OFFSET_H = -3; // Argentina, sin horario de verano

const RECOMENDACION = [
  "Con bandera verde el riesgo es bajo, aunque no desaparece. Conviene beber según la sed y prestar atención a las señales del cuerpo en los últimos kilómetros.",
  "Con bandera amarilla, quienes no estén aclimatados al calor o hayan estado enfermos en los últimos días deberían bajar el ritmo. Se recomienda salir temprano, usar ropa clara y gorra, y beber según la sed, sin excederse.",
  "Con bandera roja, quienes no estén aclimatados, hayan estado enfermos o no hayan descansado bien no deberían correr. El resto debería bajar el ritmo, no buscar marcas personales, mojarse la cabeza y el cuello, y beber según la sed.",
  "Con bandera negra no se recomienda correr al aire libre en esa franja. Si hay una carrera programada, conviene seguir los canales oficiales de la organización, que puede cambiar el horario o suspenderla.",
];
const CIERRE = "Ante mareos, confusión o escalofríos, es importante detenerse y pedir asistencia. Es un pronóstico estimado de estrés térmico para la actividad física, elaborado por EMERTEAM. Ante cualquier alerta, la referencia es siempre el Servicio Meteorológico Nacional.";
const CIERRE_CORTO = "Es un pronóstico estimado de EMERTEAM; ante cualquier alerta, la referencia es el Servicio Meteorológico Nacional.";

const TERMINOS = [
  ["Servicio", "El Pronóstico de estrés térmico EMERTEAM estima el estrés térmico de la actividad física al aire libre, en zonas de la Ciudad de Buenos Aires y Vicente López. EMERTEAM lo envía por correo a los medios registrados."],
  ["Naturaleza de la información", "El WBGT que se informa es estimado. Se calcula hora por hora con modelos numéricos de pronóstico, corregidos con observaciones de estaciones del Servicio Meteorológico Nacional, por el método de Liljegren. No es una medición en el lugar y puede diferir de las condiciones reales de cada punto."],
  ["Alcance", "La información está orientada al estrés térmico durante el ejercicio. No es un pronóstico meteorológico general ni un aviso oficial. Ante cualquier alerta o aviso del Servicio Meteorológico Nacional, prevalece siempre la información oficial."],
  ["Lo que no reemplaza", "No reemplaza la consulta médica, la medición de WBGT en terreno ni las decisiones de los organizadores de carreras, que se toman con su propio plan de emergencias y con la información disponible en el lugar."],
  ["Uso permitido", "El medio puede leer el guion al aire y difundir la bandera, los valores y las recomendaciones en sus programas, sitios y redes. Puede acortar el guion, siempre que mantenga la zona, la bandera y la frase final sobre el Servicio Meteorológico Nacional."],
  ["Atribución", "Toda difusión menciona la fuente como «Pronóstico de estrés térmico EMERTEAM» o «según EMERTEAM». En medios escritos y redes se agrega www.emerteam.com.ar."],
  ["Uso no permitido", "No se pueden modificar las banderas, los valores ni el sentido de las recomendaciones; presentar la información como propia o como oficial; revender el servicio; ni usarlo en publicidad que sugiera un aval de EMERTEAM a productos o marcas."],
  ["Fuentes de datos", "El pronóstico usa datos del Servicio Meteorológico Nacional, del Centro Europeo de Pronósticos a Mediano Plazo (ECMWF) y de la NOAA, cuyas licencias exigen citarlos. Cada correo incluye esa mención."],
  ["Disponibilidad", "El envío es automático y depende de datos de terceros. EMERTEAM puede demorar, suspender o modificar el servicio, y no garantiza que cada envío llegue a horario."],
  ["Responsabilidad", "La información se brinda tal como resulta del cálculo. En la medida en que lo permite la ley, EMERTEAM no responde por las decisiones que terceros tomen a partir de ella ni por el uso que el medio haga del material fuera de estos términos."],
  ["Datos personales", "Las direcciones de correo de los medios se usan solo para este envío y no se ceden a terceros. Para darse de baja, basta usar el enlace que figura al pie de cada correo o escribir a info@emerteam.com.ar; para modificar una dirección, escribir a esa misma casilla."],
  ["Cambios", "EMERTEAM puede actualizar estos términos y lo informa por correo a los medios registrados. Seguir usando el servicio implica aceptar la versión vigente."],
];

type Tipo = "vispera" | "definitivo" | "actualizacion";
type Hora = { valido: string; wbgt: number | null; nivel: number | null };
type Resumen = { zid: string; nivel0: number; max: number; wmax: number; cambios: { nivel: number; hhmm: string }[]; horas: Hora[] };
type Alerta = { evento_id: string; fenomeno: string; color: string; desde: string | null; hasta: string | null; estado: string; tipo: string };

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "access-control-allow-origin": "*", "access-control-allow-headers": "authorization, content-type, apikey, x-client-info" } });
}
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const coma = (x: number, d = 1) => x.toFixed(d).replace(".", ",");

// ---------- Fechas en hora de Buenos Aires ----------
const local = (ms: number) => new Date(ms + OFFSET_H * 3600_000); // campos UTC = hora local
const diaLocal = (ms: number) => local(ms).toISOString().slice(0, 10);
const minutosLocal = (ms: number) => { const d = local(ms); return d.getUTCHours() * 60 + d.getUTCMinutes(); };
const sumarDias = (dia: string, n: number) => new Date(Date.parse(`${dia}T12:00:00Z`) + n * 86400_000).toISOString().slice(0, 10);
const instanteLocal = (dia: string, h: number, m = 0) => new Date(Date.parse(`${dia}T00:00:00Z`) + ((h - OFFSET_H) * 60 + m) * 60_000);
const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const dSemana = (dia: string) => DIAS[new Date(`${dia}T12:00:00Z`).getUTCDay()];
const fechaLarga = (dia: string) => { const d = new Date(`${dia}T12:00:00Z`); return `${dSemana(dia)} ${d.getUTCDate()} de ${MESES[d.getUTCMonth()]}`; };
const fechaCorta = (dia: string) => { const d = new Date(`${dia}T12:00:00Z`); return `${dSemana(dia)} ${d.getUTCDate()}/${d.getUTCMonth() + 1}`; };
const hhmm = (ms: number) => { const d = local(ms); return `${d.getUTCHours()}:${String(d.getUTCMinutes()).padStart(2, "0")}`; };

async function feriados(): Promise<Set<string>> {
  const { data } = await supabase.from("mon_feriados").select("fecha");
  return new Set((data ?? []).map((f) => String(f.fecha)));
}
const esDiaObjetivo = (dia: string, fer: Set<string>) => { const w = new Date(`${dia}T12:00:00Z`).getUTCDay(); return w === 0 || w === 6 || fer.has(dia); };

// ---------- Zonas como eventos internos ----------
async function prepararZonas(hoy: string, fer: Set<string>) {
  const filas = [];
  for (let k = 0; k <= 3; k++) {
    const dia = sumarDias(hoy, k);
    if (!esDiaObjetivo(dia, fer)) continue;
    for (const z of ZONAS) {
      filas.push({
        nombre: `${z.nombre} · medios · ${dia}`, largada: instanteLocal(dia, DESDE_H).toISOString(), ubicacion: `${z.direccion} (zona para medios)`,
        lat: z.lat, lon: z.lon, organizador_email: "info@emerteam.com.ar", participantes: 0, armado_dias: 1,
        duracion_propia_min: (HASTA_H - DESDE_H) * 60, demora_largada_min: 0, disciplina: "running", tipo: "medios", zona: z.zid,
        creado_por: "mon-medios", cupo_equipo: 0,
      });
    }
  }
  if (!filas.length) return 0;
  const { data: ya } = await supabase.from("mon_eventos").select("zona,largada").eq("tipo", "medios").in("largada", [...new Set(filas.map((f) => f.largada))]);
  const existe = new Set((ya ?? []).map((e) => `${e.zona}|${new Date(e.largada).toISOString()}`));
  const nuevas = filas.filter((f) => !existe.has(`${f.zona}|${f.largada}`));
  if (nuevas.length) {
    const { error } = await supabase.from("mon_eventos").insert(nuevas);
    if (error) throw error;
  }
  return nuevas.length;
}

// ---------- Datos y resumen por zona ----------
async function datosDia(dia: string) {
  const largada = instanteLocal(dia, DESDE_H).toISOString();
  const { data: evs } = await supabase.from("mon_eventos").select("id,zona").eq("tipo", "medios").eq("largada", largada);
  const ids = (evs ?? []).map((e) => e.id as string);
  const zonaDe = new Map((evs ?? []).map((e) => [e.id as string, e.zona as string]));
  const [{ data: hs }, { data: als }] = ids.length
    ? await Promise.all([
      supabase.from("mon_medios_horas").select("evento_id,valido,wbgt,nivel,calculado_en").in("evento_id", ids).order("valido"),
      supabase.from("mon_alertas_smn").select("evento_id,fenomeno,color,desde,hasta,estado,tipo").in("evento_id", ids),
    ])
    : [{ data: [] }, { data: [] }];
  const ini = Date.parse(largada), fin = ini + (HASTA_H - DESDE_H) * 3600_000;
  const porZona = new Map<string, Hora[]>();
  let calculado = 0;
  for (const h of (hs ?? []) as (Hora & { evento_id: string; calculado_en: string })[]) {
    const z = zonaDe.get(h.evento_id)!;
    porZona.set(z, [...(porZona.get(z) ?? []), { valido: h.valido, wbgt: h.wbgt == null ? null : Number(h.wbgt), nivel: h.nivel }]);
    calculado = Math.max(calculado, Date.parse(h.calculado_en));
  }
  // Alertas del SMN vigentes que tocan la franja (una por fenómeno y color)
  const vistas = new Set<string>();
  const alertas = ((als ?? []) as Alerta[]).filter((a) => a.estado !== "levantada"
    && (!a.desde || Date.parse(a.desde) <= fin) && (!a.hasta || Date.parse(a.hasta) >= ini))
    .filter((a) => { const k = `${a.fenomeno}|${a.color}|${a.tipo}`; if (vistas.has(k)) return false; vistas.add(k); return true; });
  const resumenes = ZONAS.map((z) => resumir(z.zid, porZona.get(z.zid) ?? [])).filter((r): r is Resumen => !!r);
  return { resumenes, alertas, calculado };
}

function resumir(zid: string, horas0: Hora[]): Resumen | null {
  const horas = horas0.filter((h) => h.wbgt != null).sort((a, b) => a.valido.localeCompare(b.valido));
  if (!horas.length) return null;
  const niveles = horas.map((h) => h.nivel ?? nivelDe(h.wbgt!));
  const cambios: { nivel: number; hhmm: string }[] = [];
  let actual = niveles[0];
  for (let i = 1; i < horas.length; i++) {
    if (niveles[i] <= actual) continue;
    // hora aproximada en que se cruza el corte, redondeada a la media hora
    const a = horas[i - 1], b = horas[i];
    for (let n = actual + 1; n <= niveles[i]; n++) {
      const corte = CORTES[n - 1];
      const f = b.wbgt! === a.wbgt! ? 1 : Math.min(1, Math.max(0, (corte - a.wbgt!) / (b.wbgt! - a.wbgt!)));
      const t = Date.parse(a.valido) + f * (Date.parse(b.valido) - Date.parse(a.valido));
      cambios.push({ nivel: n, hhmm: hhmm(Math.round(t / 1800_000) * 1800_000) });
    }
    actual = niveles[i];
  }
  return { zid, nivel0: niveles[0], max: Math.max(...niveles), wmax: Math.max(...horas.map((h) => h.wbgt!)), cambios, horas };
}
const nivelDe = (w: number) => (w >= CORTES[2] ? 3 : w >= CORTES[1] ? 2 : w >= CORTES[0] ? 1 : 0);
const zona = (zid: string) => ZONAS.find((z) => z.zid === zid)!;

function fraseZona(r: Resumen, en: string): string {
  const w = `con un WBGT estimado que llega a ${Math.round(r.wmax)} grados`;
  if (!r.cambios.length) return `${en}, la bandera es ${BANDERA[r.nivel0]} durante toda la mañana, ${w}.`;
  const pasos = r.cambios.map((c) => `cerca de las ${c.hhmm} pasa a bandera ${BANDERA[c.nivel]}`);
  const unidos = pasos.length === 1 ? pasos[0] : `${pasos.slice(0, -1).join(", ")} y ${pasos.at(-1)!.replace("pasa a bandera", "a bandera")}`;
  return `${en}, la mañana empieza con bandera ${BANDERA[r.nivel0]} y ${unidos}, ${w}.`;
}
const minutos = (t: string) => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
function similares(a: Resumen, b: Resumen) {
  if (a.nivel0 !== b.nivel0 || a.max !== b.max || a.cambios.length !== b.cambios.length || Math.abs(a.wmax - b.wmax) > 1) return false;
  return a.cambios.every((c, i) => c.nivel === b.cambios[i].nivel && Math.abs(minutos(c.hhmm) - minutos(b.cambios[i].hhmm)) <= 30);
}
const listar = (xs: string[]) => (xs.length === 1 ? xs[0] : `${xs.slice(0, -1).join(", ")} y ${xs.at(-1)}`);
const enMinuscula = (en: string) => en.replace(/^En /, "en ");

function textoAlertas(alertas: Alerta[]): string | null {
  if (!alertas.length) return null;
  const fem: Record<string, string> = { amarillo: "amarilla", naranja: "naranja", rojo: "roja" };
  const partes = alertas.map((a) => a.tipo === "aviso_corto_plazo" || /corto plazo/i.test(a.fenomeno)
    ? `un aviso a corto plazo por ${a.fenomeno.replace(/\s*\(aviso a corto plazo\)$/i, "").toLowerCase()}`
    : `una alerta ${fem[a.color] ?? a.color} por ${a.fenomeno.toLowerCase()}`);
  return `El Servicio Meteorológico Nacional tiene vigente ${listar(partes)} para la zona. Es la información prioritaria para quienes salgan a correr.`;
}

function guion(dia: string, rs: Resumen[], alertas: Alerta[]): string {
  const partes: string[] = [];
  const al = textoAlertas(alertas);
  if (al) partes.push(al);
  partes.push(`Pronóstico de estrés térmico EMERTEAM para quienes salgan a correr este ${fechaLarga(dia)} entre las ${DESDE_H} y las ${HASTA_H} de la mañana.`);
  partes.push(...frasesZonas(rs));
  partes.push(RECOMENDACION[Math.max(...rs.map((r) => r.max))]);
  partes.push(CIERRE);
  return partes.join(" ");
}

function frasesZonas(rs: Resumen[]): string[] {
  const base = rs[0];
  const out = [fraseZona(base, zona(base.zid).en)];
  const iguales = rs.slice(1).filter((r) => similares(base, r));
  const distintas = rs.slice(1).filter((r) => !similares(base, r));
  if (iguales.length) out.push(`${listar(iguales.map((r, i) => (i === 0 ? zona(r.zid).en : enMinuscula(zona(r.zid).en))))}, las condiciones son similares.`);
  for (const r of distintas) out.push(fraseZona(r, zona(r.zid).en));
  return out;
}

// Actualización de las 7:30: lo que cambió respecto del definitivo de las 5:15
function guionActualizacion(rs: Resumen[], previo: Resumen[] | null, alertas: Alerta[], obs: { temp: number; hr: number } | null): string {
  const partes: string[] = [];
  const al = textoAlertas(alertas);
  if (al) partes.push(al);
  partes.push("Actualización de las 7:30 del pronóstico de estrés térmico EMERTEAM.");
  if (obs) partes.push(`En Palermo, la estación del Servicio Meteorológico Nacional ya registra ${Math.round(obs.temp)} grados y ${Math.round(obs.hr)} % de humedad.`);
  if (!previo?.length) {
    partes.push(...frasesZonas(rs));
  } else {
    const sinCambio: string[] = [];
    for (const r of rs) {
      const p = previo.find((x) => x.zid === r.zid);
      const en = zona(r.zid).en;
      const tFin = (x: Resumen) => x.cambios.filter((c) => c.nivel === x.max).at(-1)?.hhmm;
      if (!p) { partes.push(fraseZona(r, en)); continue; }
      if (r.max > p.max) partes.push(`${en}, la bandera más alta pasa a ser ${BANDERA[r.max]}${tFin(r) ? `, desde las ${tFin(r)}` : ""}.`);
      else if (r.max < p.max) partes.push(`${en}, la bandera más alta baja a ${BANDERA[r.max]}.`);
      else {
        const a = tFin(r), b = tFin(p);
        if (a && b && minutos(a) <= minutos(b) - 30) partes.push(`${en}, la bandera ${BANDERA[r.max]} se adelanta y rige desde las ${a}.`);
        else if (a && b && minutos(a) >= minutos(b) + 30) partes.push(`${en}, la bandera ${BANDERA[r.max]} se demora y rige desde las ${a}.`);
        else sinCambio.push(en);
      }
    }
    if (sinCambio.length === rs.length) partes.push(`En las ${rs.length === 3 ? "tres" : "dos"} zonas, sin cambios respecto del pronóstico de la mañana.`);
    else if (sinCambio.length) partes.push(`${listar(sinCambio.map((e, i) => (i === 0 ? e : enMinuscula(e))))}, sin cambios respecto del pronóstico de la mañana.`);
  }
  partes.push(RECOMENDACION[Math.max(...rs.map((r) => r.max))]);
  partes.push(CIERRE_CORTO);
  return partes.join(" ");
}

// ---------- Correo ----------
const pill = (n: number, txt?: string, size = 12) =>
  `<span style="display:inline-block;background:${FONDO[n]};color:${TEXTO[n]};font:800 ${size}px Arial,sans-serif;text-transform:uppercase;letter-spacing:.04em;padding:3px 9px;border-radius:3px">${esc(txt ?? `Bandera ${BANDERA[n]}`)}</span>`;

function tarjetas(rs: Resumen[]): string {
  return rs.map((r) => {
    const z = zona(r.zid);
    const frase = r.cambios.length
      ? `Empieza con bandera ${BANDERA[r.nivel0]} y ${r.cambios.map((c, i) => `${i === 0 ? "pasa " : ""}a ${BANDERA[c.nivel]} cerca de las ${c.hhmm}`).join(" y ")}.`
      : `Bandera ${BANDERA[r.nivel0]} durante toda la mañana.`;
    const celdas = r.horas.map((h) => {
      const n = h.nivel ?? nivelDe(h.wbgt!);
      return `<td align="center" style="padding:0 2px"><div style="background:${FONDO[n]};color:${TEXTO[n]};font:700 13px Arial,sans-serif;padding:7px 0;border-radius:3px">${coma(h.wbgt!)}</div><div style="font:11px Arial,sans-serif;color:#7C7C7C;margin-top:4px">${local(Date.parse(h.valido)).getUTCHours()} h</div></td>`;
    }).join("");
    return `<tr><td style="padding:14px 16px;background:#f7f6f4;border-left:5px solid ${r.max === 3 ? "#111111" : FONDO[r.max]}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
<td style="vertical-align:top"><div style="font:800 16px Arial,sans-serif;color:#111;text-transform:uppercase">${esc(z.nombre)}</div><div style="font:12px Arial,sans-serif;color:#7C7C7C;margin-top:2px">${esc(z.direccion)}</div></td>
<td align="right" style="vertical-align:top;white-space:nowrap">${pill(r.max)}</td></tr></table>
<div style="font:14px/1.45 Arial,sans-serif;color:#222;margin:10px 0">${esc(frase)} WBGT estimado máximo: <b>${coma(r.wmax)}&nbsp;°C</b>.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>${celdas}</tr></table>
</td></tr><tr><td style="height:10px"></td></tr>`;
  }).join("");
}

function bloqueDia(dia: string, rs: Resumen[], texto: string, rotulo: string, aviso: string | null, conTitulo: boolean): string {
  return `${conTitulo ? `<tr><td style="padding:22px 22px 0"><div style="font:800 18px Arial,sans-serif;color:#111;text-transform:uppercase;border-bottom:3px solid #FF6A1A;padding-bottom:6px">${esc(fechaLarga(dia))}</div></td></tr>` : ""}
${aviso ? `<tr><td style="padding:18px 22px 0"><div style="background:#fff4ec;border-left:5px solid #FF6A1A;font:700 14px/1.45 Arial,sans-serif;color:#111;padding:10px 14px">${esc(aviso)}</div></td></tr>` : ""}
<tr><td style="padding:18px 22px 6px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="padding:16px 18px;border:2px solid #FF6A1A;border-radius:4px">
<div style="font:800 12px Arial,sans-serif;letter-spacing:.1em;text-transform:uppercase;color:#FF6A1A;margin-bottom:8px">${esc(rotulo)}</div>
<div style="font:16px/1.6 Georgia,'Times New Roman',serif;color:#111">${esc(texto)}</div>
</td></tr></table></td></tr>
<tr><td style="padding:18px 22px 6px">
<div style="font:800 12px Arial,sans-serif;letter-spacing:.1em;text-transform:uppercase;color:#7C7C7C;margin:0 0 10px">Detalle por zona · WBGT estimado hora por hora</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${tarjetas(rs)}</table></td></tr>`;
}

function marco(antetitulo: string, titulo: string, bajada: string, cuerpo: string, pie: string): string {
  const escala = [0, 1, 2, 3].map((n) => `<td style="padding:0 3px 0 0">${pill(n, BANDERA[n].replace(/^./, (c) => c.toUpperCase()), 11)}</td><td style="font:11px Arial,sans-serif;color:#555;padding-right:10px;white-space:nowrap">${["< 18 °C", "18 a 23", "23 a 28", "28 o más"][n]}</td>`).join("");
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;background:#f2f1ef">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f2f1ef"><tr><td align="center" style="padding:20px 10px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff">
<tr><td style="background:#111111;padding:16px 22px;border-bottom:4px solid #FF6A1A">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
<td style="width:150px;padding-right:16px;border-right:1px solid #3a3a3a;vertical-align:middle"><img src="${WEB}/logo-correo.png" width="150" alt="EMERTEAM" style="display:block;width:150px;max-width:150px;height:auto;border:0;color:#FF6A1A;font:800 16px Arial,sans-serif"></td>
<td style="padding-left:16px;vertical-align:middle">
<div style="font:800 12px Arial,sans-serif;letter-spacing:.12em;color:#FF6A1A;text-transform:uppercase">${esc(antetitulo)}</div>
<div style="font:800 22px Arial,sans-serif;color:#ffffff;text-transform:uppercase;margin-top:3px">${esc(titulo)}</div>
<div style="font:13px Arial,sans-serif;color:#cfcfcf;margin-top:2px">${esc(bajada)}</div></td>
</tr></table></td></tr>
${cuerpo}
<tr><td style="padding:16px 22px 4px">
<div style="font:800 12px Arial,sans-serif;letter-spacing:.1em;text-transform:uppercase;color:#7C7C7C;margin-bottom:8px">Escala de banderas WBGT · ACSM</div>
<table role="presentation" cellpadding="0" cellspacing="0"><tr>${escala}</tr></table>
${pie ? `<div style="font:12px Arial,sans-serif;color:#7C7C7C;margin-top:10px">${esc(pie)}</div>` : ""}
</td></tr>
<tr><td style="padding:16px 22px 20px">
<p style="font:11px/1.55 Arial,sans-serif;color:#666;margin:0">WBGT estimado hora por hora por el método de Liljegren con modelos de pronóstico (ECMWF, NOAA GFS y WRF del Servicio Meteorológico Nacional), corregidos con estaciones del SMN. Fuentes: Servicio Meteorológico Nacional, ECMWF y NOAA. No es una medición en el lugar. Está orientado al estrés térmico durante el ejercicio y no reemplaza a los avisos oficiales: ante cualquier alerta del Servicio Meteorológico Nacional, prevalece la información oficial. Al difundirlo, citar «Pronóstico de estrés térmico EMERTEAM». También se puede consultar en ${WEB.replace(/^https?:\/\//, "")} con este mismo correo. ${MARCA_BAJA}</p></td></tr>
<tr><td style="background:#111111;color:#cfcfcf;font:12px Arial,sans-serif;padding:10px 22px;border-top:3px solid #FF6A1A">EMERTEAM | Sports Risks &amp; Emergency Management · <a href="https://www.emerteam.com.ar" style="color:#FF6A1A;text-decoration:none">www.emerteam.com.ar</a></td></tr>
</table></td></tr></table></body></html>`;
}

// Pie de baja: enlace personal para cada medio; para la copia interna, el archivo y las pruebas, la casilla de contacto
function personalizar(html: string, token: string | null): string {
  const pie = token
    ? `Para dejar de recibirlo, <a href="${WEB}/#/baja/${token}" style="color:#FF6A1A;font-weight:700">darse de baja</a>.`
    : "Para darse de baja: info@emerteam.com.ar.";
  return html.replace(MARCA_BAJA, pie);
}
const encabezadosBaja = (token: string) => ({
  "List-Unsubscribe": `<${FUNCION}?baja=${token}>, <mailto:info@emerteam.com.ar?subject=Baja%20del%20Pron%C3%B3stico%20de%20estr%C3%A9s%20t%C3%A9rmico>`,
  "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
});

const textoPlano = (html: string) => html.replace(/<style[\s\S]*?<\/style>/g, "").replace(/<br\s*\/?>/g, "\n").replace(/<\/(div|p|tr|td)>/g, "\n").replace(/<[^>]+>/g, "")
  .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/\n\s*\n+/g, "\n\n").trim();

type Correo = { asunto: string; html: string; detalle: Record<string, unknown> } | { sinDatos: string };

async function armar(tipo: Tipo, dia: string, ahora: number, fer: Set<string>): Promise<Correo> {
  const asuntoZona = (r: Resumen) => (r.cambios.length ? `Palermo pasa a bandera ${BANDERA[r.max]} cerca de las ${r.cambios.filter((c) => c.nivel === r.max).at(-1)!.hhmm}` : `Palermo: bandera ${BANDERA[r.max]}`);
  if (tipo === "vispera") {
    const dias = [dia];
    if (esDiaObjetivo(sumarDias(dia, 1), fer)) dias.push(sumarDias(dia, 1));
    const datos = [];
    for (const d of dias) {
      const x = await datosDia(d);
      if (x.resumenes.length) datos.push({ d, ...x });
    }
    if (!datos.length || datos[0].d !== dia) return { sinDatos: `sin pronóstico para ${dia}` };
    const cuerpo = datos.map((x, i) => bloqueDia(x.d, x.resumenes, guion(x.d, x.resumenes, x.alertas),
      i === 0 ? "Para leer al aire · se confirma a las 5:15" : "Adelanto · se confirma la víspera y a las 5:15", null, datos.length > 1)).join("");
    const titulo = datos.length > 1 ? `${dSemana(datos[0].d)} y ${fechaLarga(datos[1].d)}` : fechaLarga(dia);
    const p = datos[0].resumenes.find((r) => r.zid === "palermo") ?? datos[0].resumenes[0];
    return {
      asunto: `Pronóstico de estrés térmico EMERTEAM · ${datos.length > 1 ? `${dSemana(datos[0].d)} y ${fechaCorta(datos[1].d)}` : fechaCorta(dia)} · ${asuntoZona(p)}`,
      html: marco("Pronóstico de estrés térmico · víspera", titulo, `Franja de ${DESDE_H} a ${HASTA_H} h · Emitido a las ${hhmm(ahora)}`, cuerpo, `Próximo envío: definitivo del ${fechaLarga(dia)} a las 5:15.`),
      detalle: { dias: Object.fromEntries(datos.map((x) => [x.d, x.resumenes])) },
    };
  }
  const x = await datosDia(dia);
  if (!x.resumenes.length) return { sinDatos: `sin pronóstico para ${dia}` };
  const p = x.resumenes.find((r) => r.zid === "palermo") ?? x.resumenes[0];
  if (tipo === "definitivo") {
    // Cambio de bandera respecto de la víspera: se indica en la primera línea
    const { data: v } = await supabase.from("mon_medios_envios").select("detalle").eq("dia", dia).eq("tipo", "vispera").maybeSingle();
    const antes = ((v?.detalle as { dias?: Record<string, Resumen[]> } | null)?.dias?.[dia]) ?? null;
    const cambios = antes ? x.resumenes.flatMap((r) => {
      const a = antes.find((q) => q.zid === r.zid);
      return a && a.max !== r.max ? [`${enMinuscula(zona(r.zid).en)} la bandera más alta pasa de ${BANDERA[a.max]} a ${BANDERA[r.max]}`] : [];
    }) : [];
    const aviso = cambios.length ? `Cambio respecto de lo informado ayer: ${listar(cambios)}.` : null;
    return {
      asunto: `Pronóstico de estrés térmico EMERTEAM · ${fechaCorta(dia)} · ${asuntoZona(p)}`,
      html: marco("Pronóstico de estrés térmico", fechaLarga(dia), `Franja de ${DESDE_H} a ${HASTA_H} h · Emitido a las ${hhmm(ahora)}`,
        bloqueDia(dia, x.resumenes, guion(dia, x.resumenes, x.alertas), "Para leer al aire · unos 45 segundos", aviso, false), "Próximo envío: actualización de esta mañana a las 7:30."),
      detalle: { dias: { [dia]: x.resumenes } },
    };
  }
  // actualización
  const { data: d0 } = await supabase.from("mon_medios_envios").select("detalle").eq("dia", dia).eq("tipo", "definitivo").maybeSingle();
  const previo = ((d0?.detalle as { dias?: Record<string, Resumen[]> } | null)?.dias?.[dia]) ?? null;
  const { data: ob } = await supabase.from("mon_observaciones").select("valido,temp,hr").eq("estacion", ESTACION).order("valido", { ascending: false }).limit(1).maybeSingle();
  const obs = ob && ob.temp != null && ob.hr != null && ahora - Date.parse(ob.valido) <= 90 * 60_000 ? { temp: Number(ob.temp), hr: Number(ob.hr) } : null;
  return {
    asunto: `Actualización 7:30 · Pronóstico de estrés térmico EMERTEAM · ${fechaCorta(dia)}`,
    html: marco("Pronóstico de estrés térmico · actualización", fechaLarga(dia), `Franja de ${DESDE_H} a ${HASTA_H} h · Emitido a las ${hhmm(ahora)}`,
      bloqueDia(dia, x.resumenes, guionActualizacion(x.resumenes, previo, x.alertas, obs), "Para leer al aire · actualización", null, false), ""),
    detalle: { dias: { [dia]: x.resumenes } },
  };
}

// ---------- Envío ----------
async function transporte() {
  const { data: cred } = await supabase.rpc("mon_credencial_smtp");
  const smtp = cred as { usuario: string | null; clave: string | null; remitente: string } | null;
  if (!smtp?.usuario || !smtp?.clave) return null;
  const t = nodemailer.createTransport({ host: "smtp.gmail.com", port: 465, secure: true, pool: true, maxConnections: 1, auth: { user: smtp.usuario, pass: smtp.clave } });
  return { t, de: { name: "EMERTEAM", address: smtp.remitente } };
}

async function destinatarios(): Promise<{ email: string; token: string | null }[]> {
  const { data } = await supabase.from("mon_medios").select("email,baja_token").eq("activo", true);
  const medios = (data ?? []).map((m) => ({ email: String(m.email).toLowerCase(), token: String(m.baja_token) }));
  return [...medios, ...COPIA.filter((c) => !medios.some((m) => m.email === c)).map((email) => ({ email, token: null }))];
}

async function enviar(tipo: Tipo, dia: string, ahora: number, fer: Set<string>) {
  const c = await armar(tipo, dia, ahora, fer);
  if ("sinDatos" in c) return { tipo, dia, enviado: false, motivo: c.sinDatos };
  // Reserva el envío antes de mandar: dos corridas superpuestas no duplican correos
  const { data: fila, error } = await supabase.from("mon_medios_envios").insert({ dia, tipo, asunto: c.asunto, html: personalizar(c.html, null), detalle: c.detalle }).select("id").maybeSingle();
  if (error || !fila) return { tipo, dia, enviado: false, motivo: error?.message ?? "ya enviado" };
  const tr = await transporte();
  if (!tr) return { tipo, dia, enviado: false, motivo: "sin credencial de correo" };
  let n = 0;
  const errores: string[] = [];
  for (const d of await destinatarios()) {
    const html = personalizar(c.html, d.token);
    try {
      await tr.t.sendMail({ from: tr.de, to: d.email, subject: c.asunto, html, text: textoPlano(html) + (d.token ? `\n\nEnlace de baja: ${WEB}/#/baja/${d.token}` : ""), headers: d.token ? encabezadosBaja(d.token) : undefined });
      n++;
    } catch (e) { errores.push(`${d.email}: ${String(e).slice(0, 160)}`); }
  }
  tr.t.close();
  await supabase.from("mon_medios_envios").update({ destinatarios: n, detalle: { ...c.detalle, errores } }).eq("id", fila.id);
  return { tipo, dia, enviado: true, destinatarios: n, errores };
}

// Alta de un medio: correo de bienvenida con los términos de uso (una sola vez)
async function avisarAltas() {
  const { data: altas } = await supabase.from("mon_medios").select("id,medio,programa,nombre,email,baja_token").eq("activo", true).is("terminos_enviados_en", null);
  if (!altas?.length) return 0;
  const tr = await transporte();
  if (!tr) return 0;
  let n = 0;
  for (const a of altas) {
    const saludo = a.nombre ? `Hola, ${a.nombre}:` : "Hola:";
    const cuerpo = `<tr><td style="padding:20px 22px 6px;font:15px/1.55 Arial,sans-serif;color:#111">
<p style="margin:0 0 12px">${esc(saludo)}</p>
<p style="margin:0 0 12px">EMERTEAM dio de alta esta dirección para recibir el Pronóstico de estrés térmico EMERTEAM${a.programa ? ` para ${esc(a.programa)}` : ""}${a.medio ? ` (${esc(a.medio)})` : ""}.</p>
<p style="margin:0 0 12px">Cubre sábados, domingos y feriados, en la franja de 7 a 11 h, para Palermo (Av. Figueroa Alcorta y Dorrego), el Vial Costero de Vicente López (Av. Raúl Ricardo Alfonsín y Laprida) y Costanera Sur (Macacha Güemes y Av. de los Italianos). Cada correo trae, primero, el texto listo para leer al aire y, después, el detalle por zona.</p>
<p style="margin:0 0 12px"><b>Envíos:</b> víspera a las 18:00, definitivo a las 5:15 y actualización a las 7:30 del mismo día. También se puede consultar el último pronóstico en ${esc(WEB.replace(/^https?:\/\//, ""))}, ingresando con esta dirección.</p>
</td></tr>
<tr><td style="padding:6px 22px 10px"><div style="font:800 12px Arial,sans-serif;letter-spacing:.1em;text-transform:uppercase;color:#FF6A1A;margin-bottom:8px">Términos de uso</div>
<ol style="margin:0;padding-left:20px;font:13px/1.55 Arial,sans-serif;color:#222">${TERMINOS.map(([t, x]) => `<li style="margin-bottom:6px"><b>${esc(t)}.</b> ${esc(x)}</li>`).join("")}</ol>
<p style="font:13px/1.55 Arial,sans-serif;color:#222;margin:10px 0 0">Recibir y difundir el pronóstico implica aceptar estos términos.</p></td></tr>`;
    const html = marco("Pronóstico de estrés térmico", "Alta en el servicio", "Sábados, domingos y feriados · 7 a 11 h", cuerpo, "");
    try {
      // El medio recibe su enlace de baja personal; la copia interna va aparte, sin ese enlace
      const propio = personalizar(html, String(a.baja_token));
      await tr.t.sendMail({ from: tr.de, to: a.email, subject: "Alta en el Pronóstico de estrés térmico EMERTEAM", html: propio, text: `${textoPlano(propio)}\n\nEnlace de baja: ${WEB}/#/baja/${a.baja_token}`, headers: encabezadosBaja(String(a.baja_token)) });
      const copia = personalizar(html, null);
      await tr.t.sendMail({ from: tr.de, to: COPIA, subject: `Copia · Alta de ${a.email} en el Pronóstico de estrés térmico EMERTEAM`, html: copia, text: textoPlano(copia) }).catch(() => {});
      await supabase.from("mon_medios").update({ terminos_enviados_en: new Date().toISOString() }).eq("id", a.id);
      n++;
    } catch (e) { console.error("alta", a.email, String(e)); }
  }
  tr.t.close();
  return n;
}

// Qué envío corresponde ahora (cada 15 minutos). El de la mañana espera el procesamiento de la hora (minuto 23)
async function programado(ahora: number, fer: Set<string>) {
  const hoy = diaLocal(ahora);
  const m = minutosLocal(ahora);
  const manana = sumarDias(hoy, 1);
  const pendientes: { tipo: Tipo; dia: string; fresco: number; limite: number }[] = [];
  if (esDiaObjetivo(manana, fer) && m >= 18 * 60 && m < 21 * 60) pendientes.push({ tipo: "vispera", dia: manana, fresco: 0, limite: 0 });
  if (esDiaObjetivo(hoy, fer) && m >= 5 * 60 + 15 && m < 7 * 60) pendientes.push({ tipo: "definitivo", dia: hoy, fresco: instanteLocal(hoy, 4, 15).getTime(), limite: 5 * 60 + 30 });
  if (esDiaObjetivo(hoy, fer) && m >= 7 * 60 + 30 && m < 9 * 60) pendientes.push({ tipo: "actualizacion", dia: hoy, fresco: instanteLocal(hoy, 7, 15).getTime(), limite: 7 * 60 + 45 });
  const res = [];
  for (const p of pendientes) {
    const { data: ya } = await supabase.from("mon_medios_envios").select("id").eq("dia", p.dia).eq("tipo", p.tipo).maybeSingle();
    if (ya) continue;
    if (p.fresco && m < p.limite) {
      const { calculado } = await datosDia(p.dia);
      if (calculado < p.fresco) { res.push({ ...p, espera: "procesamiento de la hora" }); continue; }
    }
    res.push(await enviar(p.tipo, p.dia, ahora, fer));
  }
  return res;
}

// Baja y reactivación desde el enlace del correo (sin sesión: el identificador personal es la credencial)
async function infoBaja(token: string) {
  if (!ES_TOKEN.test(token)) return null;
  const { data } = await supabase.from("mon_medios").select("id,email,medio,programa,activo").eq("baja_token", token).maybeSingle();
  return data;
}
async function darDeBaja(token: string, via: string) {
  const m = await infoBaja(token);
  if (!m) return false;
  if (!m.activo) return true;
  const { error } = await supabase.from("mon_medios").update({ activo: false, baja_en: new Date().toISOString() }).eq("id", m.id);
  if (error) return false;
  const tr = await transporte();
  if (tr) {
    const quien = `${m.email}${m.medio ? ` (${m.medio}${m.programa ? `, ${m.programa}` : ""})` : ""}`;
    await tr.t.sendMail({ from: tr.de, to: COPIA, subject: `Baja del Pronóstico de estrés térmico EMERTEAM · ${m.medio ?? m.email}`,
      text: `${quien} se dio de baja ${via}. Quedó pausado en la sección Medios de ${WEB.replace(/^https?:\/\//, "")}, desde donde se puede reactivar.` }).catch(() => {});
    tr.t.close();
  }
  return true;
}
async function resuscribir(token: string) {
  const m = await infoBaja(token);
  if (!m) return false;
  if (m.activo) return true;
  const { error } = await supabase.from("mon_medios").update({ activo: true, baja_en: null }).eq("id", m.id);
  if (error) return false;
  const tr = await transporte();
  if (tr) {
    await tr.t.sendMail({ from: tr.de, to: COPIA, subject: `Reactivación del Pronóstico de estrés térmico EMERTEAM · ${m.medio ?? m.email}`,
      text: `${m.email} volvió a suscribirse desde el enlace del correo.` }).catch(() => {});
    tr.t.close();
  }
  return true;
}

async function editor(req: Request): Promise<string | null> {
  const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!token) return null;
  const { data } = await supabase.auth.getUser(token);
  const email = data.user?.email?.toLowerCase();
  if (!email) return null;
  const { data: a } = await supabase.from("mon_admins").select("rol").eq("email", email).maybeSingle();
  return a?.rol === "editor" ? email : null;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return json({ ok: true });
  const ahora = Date.now();
  const fer = await feriados();
  // Baja en un clic desde el cliente de correo (POST, RFC 8058); si alguien abre esa dirección, va a la página de baja
  const qBaja = new URL(req.url).searchParams.get("baja");
  if (qBaja) {
    if (req.method === "POST") return json({ ok: await darDeBaja(qBaja, "con el botón de baja de su programa de correo") });
    return new Response(null, { status: 302, headers: { location: `${WEB}/#/baja/${encodeURIComponent(qBaja)}` } });
  }
  const cuerpo = req.method === "POST" ? await req.clone().json().catch(() => ({})) : {};
  if (["baja_info", "baja", "resuscribir"].includes(cuerpo.accion)) {
    const token = String(cuerpo.token ?? "");
    if (cuerpo.accion === "baja_info") {
      const m = await infoBaja(token);
      return json(m ? { ok: true, email: m.email, medio: m.medio, activo: m.activo } : { ok: false });
    }
    const ok = cuerpo.accion === "baja" ? await darDeBaja(token, "desde el enlace del correo") : await resuscribir(token);
    return json({ ok });
  }
  const clave = req.headers.get("x-mon-cron") ?? "";
  const { data: cron } = clave ? await supabase.rpc("mon_validar_cron", { clave }) : { data: false };
  try {
    if (cron) {
      // Verificación operativa: armar sin enviar (?vista=tipo) o enviar una prueba solo a Diego (?prueba=tipo)
      const q = new URL(req.url).searchParams;
      const tq = (q.get("vista") ?? q.get("prueba")) as Tipo | null;
      if (tq) {
        let dq = q.get("dia") ?? diaLocal(ahora);
        for (let k = 0; k < 10 && !esDiaObjetivo(dq, fer); k++) dq = sumarDias(dq, 1);
        const c = await armar(tq, dq, ahora, fer);
        if ("sinDatos" in c) return json({ ok: false, motivo: c.sinDatos });
        if (q.get("prueba")) {
          const tr = await transporte();
          if (!tr) return json({ ok: false, motivo: "sin credencial de correo" });
          const h = personalizar(c.html, null);
          await tr.t.sendMail({ from: tr.de, to: COPIA[0], subject: `PRUEBA · ${c.asunto}`, html: h, text: textoPlano(h) });
          tr.t.close();
          return json({ ok: true, enviado_a: COPIA[0], asunto: c.asunto });
        }
        const h = personalizar(c.html, null);
        return json({ ok: true, asunto: c.asunto, dia: dq, texto: textoPlano(h), html: h });
      }
      const zonas = await prepararZonas(diaLocal(ahora), fer);
      const altas = await avisarAltas();
      const envios = await programado(ahora, fer);
      return json({ ok: true, zonas_nuevas: zonas, altas, envios });
    }
    // Pedidos de la web: solo editores de EMERTEAM
    const email = await editor(req);
    if (!email) return json({ error: "no autorizado" }, 401);
    const body = cuerpo;
    const tipo = (body.tipo ?? "definitivo") as Tipo;
    // Día: el indicado o el próximo día cubierto (hoy incluido)
    let dia = String(body.dia ?? "");
    if (!dia) { dia = diaLocal(ahora); for (let k = 0; k < 10 && !esDiaObjetivo(dia, fer); k++) dia = sumarDias(dia, 1); }
    if (body.accion === "preparar") return json({ ok: true, zonas_nuevas: await prepararZonas(diaLocal(ahora), fer) });
    const c = await armar(tipo, dia, ahora, fer);
    if ("sinDatos" in c) return json({ ok: false, motivo: `Todavía no hay pronóstico para el ${fechaLarga(dia)}. Las zonas se procesan en la próxima vuelta horaria.` });
    if (body.accion === "prueba") {
      const tr = await transporte();
      if (!tr) return json({ ok: false, motivo: "sin credencial de correo" });
      const h = personalizar(c.html, null);
      await tr.t.sendMail({ from: tr.de, to: email, subject: `PRUEBA · ${c.asunto}`, html: h, text: textoPlano(h) });
      tr.t.close();
      return json({ ok: true, enviado_a: email, asunto: c.asunto });
    }
    return json({ ok: true, asunto: c.asunto, html: personalizar(c.html, null), dia });
  } catch (e) {
    console.error(e);
    return json({ error: String((e as Error).message ?? e) }, 500);
  }
});
