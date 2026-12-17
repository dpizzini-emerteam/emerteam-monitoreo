import { createClient } from "@supabase/supabase-js";

export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL as string,
  import.meta.env.VITE_SUPABASE_ANON_KEY as string,
  // Flujo implícito: el enlace trae la sesión en el propio #access_token, así funciona aunque se abra en otro
  // navegador o dispositivo (en iPhone el correo suele abrir el enlace en el navegador interno de Gmail o en Safari,
  // donde no está la clave PKCE guardada al pedirlo, y el ingreso volvía a la pantalla de correo).
  // El # del enlace se procesa en main.tsx antes de crear el ruteo.
  { auth: { persistSession: true, detectSessionInUrl: true, flowType: "implicit" } },
);

export type Modalidad = { id?: string; nombre: string; distancia_km: number; participantes: number | null; largada?: string | null };

export type Evento = {
  id: string;
  nombre: string;
  largada: string;
  ubicacion: string;
  lat: number;
  lon: number;
  organizador_email: string;
  participantes: number;
  armado_dias: number;
  cupo_equipo: number;
  productora_id?: string | null;
  mon_productoras?: { nombre: string } | null;
  creado_en?: string;
  actualizado_en?: string;
  duracion_propia_min: number | null;
  demora_largada_min: number | null;
  portico: "estructural" | "inflable";
  estado: "activo" | "cerrado";
  disciplina?: "running" | "triatlon" | "aguas_abiertas" | "ciclismo" | "montana";
  agua_tipo?: "mar" | "rio" | "lago" | "laguna" | null;
  natacion_m?: number | null;
  natacion_min?: number | null;
  mon_modalidades?: Modalidad[];
};

export type Pronostico = {
  evento_id: string;
  fuente: string;
  corrida: string;
  valido: string;
  t2m: number | null;
  td2m: number | null;
  hr: number | null;
  viento10: number | null;
  rafaga10: number | null;
  dir_viento: number | null;
  precip: number | null;
  prob_precip: number | null;
  cape: number | null;
  radiacion: number | null;
  nubosidad: number | null;
  presion: number | null;
  wbgt_est: number | null;
  procesado_en: string;
  // Punto de grilla usado (tierra más cercana) y valores corregidos con observaciones del SMN
  punto_lat?: number | null;
  punto_lon?: number | null;
  punto_tierra?: boolean | null;
  t2m_corr?: number | null;
  td2m_corr?: number | null;
  hr_corr?: number | null;
  viento10_corr?: number | null;
  rafaga10_corr?: number | null;
  wbgt_corr?: number | null;
  // Índice UV con cielo despejado (MET Norway), agregado al armar la serie
  uv?: number | null;
};

/** Índice UV con cielo despejado por hora (MET Norway, Locationforecast 2.0) */
export type Uv = { evento_id: string; valido: string; uv: number; interpolado: boolean };

/** Corrección aplicada y error medido para un evento y un modelo */
export type Sesgo = {
  evento_id: string;
  fuente: string;
  estacion: string | null;
  distancia_km: number | null;
  pares: number;
  sesgo_t_dia: number | null;
  sesgo_t_noche: number | null;
  sesgo_td: number | null;
  factor_viento: number | null;
  error_t: number | null;
  error_t_corr: number | null;
  error_viento: number | null;
  error_viento_corr: number | null;
  rmse_t_corr: number | null;
  rmse_viento_corr: number | null;
  atenuacion: number | null;
  estaciones: { estacion: string; km: number | null; pares: number; sesgo_t_dia: number | null; sesgo_t_noche: number | null }[] | null;
  aplicado: boolean;
  calculado_en: string;
};

export type Nivel = {
  id: number;
  evento_id: string;
  fase: "armado" | "carrera" | "personal" | "desarme";
  variable: string;
  desde: string;
  hasta: string;
  nivel: number;
  valor: number | null;
  umbral: number | null;
  regla: string;
  confianza: "baja" | "media" | "alta" | null;
  origen: string;
};

export type AlertaSMN = {
  id: string;
  evento_id: string | null;
  fenomeno: string;
  color: "amarillo" | "naranja" | "rojo" | "violeta";
  desde: string | null;
  hasta: string | null;
  emitida: string | null;
  estado: string;
  zona: string | null;
  tipo: "alerta" | "aviso_corto_plazo";
  severidad: string | null;
  fuente_url: string | null;
  descripcion?: string | null;
  instruccion?: string | null;
};

const PESO_SMN: Record<string, number> = { rojo: 3, naranja: 2, amarillo: 1 };
/** Alertas SMN vigentes, de la más grave a la menos grave; los avisos a corto plazo primero a igual color */
export function ordenarAlertas(a: AlertaSMN[]): AlertaSMN[] {
  return [...a].sort((x, y) => (PESO_SMN[y.color] ?? 0) - (PESO_SMN[x.color] ?? 0) || (x.tipo === y.tipo ? 0 : x.tipo === "aviso_corto_plazo" ? -1 : 1));
}
export const tituloAlerta = (a: AlertaSMN) =>
  `${a.tipo === "aviso_corto_plazo" ? "Aviso a corto plazo" : "Alerta"} ${a.color} SMN · ${a.fenomeno.replace(/\s*\(aviso a corto plazo\)$/, "")}`;

export type Acceso = {
  id: string;
  evento_id: string;
  email: string;
  nombre: string;
  apellido: string;
  rol: string | null;
  recibe_alertas: boolean;
  habilitado_por?: string | null;
  creado_en?: string;
  aviso_alta_en?: string | null;
};

export type Productora = { id: string; nombre: string; cupo: number; creado_en?: string };
export type Miembro = {
  id: string;
  productora_id: string;
  email: string;
  nombre: string;
  apellido: string;
  rol: string | null;
  responsable: boolean;
  recibe_alertas: boolean;
  habilitado_por: string | null;
  creado_en: string;
  aviso_alta_en: string | null;
};
export type RegistroAcceso = {
  id: number;
  productora_id: string | null;
  evento_id: string | null;
  accion: "alta" | "baja" | "responsable" | "deja_responsable" | "alertas_si" | "alertas_no" | "cupo";
  email: string | null;
  detalle: string | null;
  por: string | null;
  en: string;
};

export type RolEquipo = "editor" | "lector";
export type IntegranteEquipo = { email: string; nombre: string; rol: RolEquipo; creado_en: string };

/** Rol en el equipo EMERTEAM de la cuenta actual (null si no integra el equipo) */
export async function miRol(email: string): Promise<RolEquipo | null> {
  // Si la consulta falla o tarda más de 12 s, se sigue como organizador (lo que ve cada uno lo define la base)
  try {
    const consulta = supabase.from("mon_admins").select("rol").eq("email", email.toLowerCase()).maybeSingle();
    const espera = new Promise<{ data: null }>((ok) => setTimeout(() => ok({ data: null }), 12_000));
    const { data } = await Promise.race([consulta, espera]);
    return (data?.rol as RolEquipo | undefined) ?? null;
  } catch {
    return null;
  }
}

export const TZ = "America/Argentina/Buenos_Aires";

export function fmtHora(iso: string): string {
  return new Intl.DateTimeFormat("es-AR", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(iso));
}

export function fmtDia(iso: string): string {
  return new Intl.DateTimeFormat("es-AR", { timeZone: TZ, weekday: "short", day: "2-digit", month: "2-digit" }).format(new Date(iso));
}

export function fmtFechaHora(iso: string): string {
  return new Intl.DateTimeFormat("es-AR", { timeZone: TZ, weekday: "short", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(iso));
}

/** Clave de día local AAAA-MM-DD en Buenos Aires */
export function diaLocal(iso: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso));
}

export function num(x: number | null | undefined, dec = 0): string {
  if (x === null || x === undefined || Number.isNaN(x)) return "—";
  return x.toLocaleString("es-AR", { minimumFractionDigits: dec, maximumFractionDigits: dec });
}

export type Medicion = {
  id: string;
  evento_id: string;
  operador: string;
  tomada_en: string;
  sector: string;
  lat: number | null;
  lon: number | null;
  wbgt: number | null;
  temp: number | null;
  hr: number | null;
  viento_medio: number | null;
  rafaga: number | null;
  altura_viento_m: number | null;
  rayo_detector: string | null;
  rayo_rango: string | null;
  rayo_conteo: number | null;
  rayo_km?: number | null;
  agua_temp?: number | null;
  enterococos?: number | null;
  ecoli?: number | null;
  cianobacterias?: number | null;
  rayo_tendencia: string | null;
  trueno: boolean | null;
  relampago_trueno_s: number | null;
  foto_path: string | null;
};

/** Bandera WBGT del ACSM (0 verde, 1 amarilla, 2 roja, 3 negra) */
export const nivelWBGT = (w: number | null | undefined) => (w == null ? null : w >= 28 ? 3 : w >= 23 ? 2 : w >= 18 ? 1 : 0);

/** Distancia del rayo por relámpago-trueno: 343 m/s */
export const kmPorTrueno = (s: number | null | undefined) => (s == null ? null : (s * 343) / 1000);

/** Nivel de tormenta por medición en terreno, escalera NWS: 24 / 19 / 13 km; trueno audible = suspensión */
export function nivelRayoMedido(m: Pick<Medicion, "trueno" | "rayo_rango" | "relampago_trueno_s"> & { rayo_km?: number | null }): number | null {
  if (m.trueno) return 4;
  // Lectura del detector (distancia al frente de tormenta): el umbral incluye el valor exacto, por prudencia
  if (m.rayo_km != null) {
    const k = Number(m.rayo_km);
    const desdeDetector = k <= 13 ? 4 : k <= 19 ? 3 : k <= 24 ? 2 : 1;
    const km2 = kmPorTrueno(m.relampago_trueno_s);
    return Math.max(desdeDetector, km2 == null ? 0 : km2 < 13 ? 4 : km2 < 19 ? 3 : km2 < 24 ? 2 : 1);
  }
  const km = kmPorTrueno(m.relampago_trueno_s);
  const rango = m.rayo_rango;
  const desdeRango = rango === "<13" ? 4 : rango === "13-19" ? 3 : rango === "19-24" ? 2 : rango === ">24" ? 1 : rango === "sin" ? 0 : null;
  const desdeKm = km == null ? null : km < 13 ? 4 : km < 19 ? 3 : km < 24 ? 2 : 1;
  if (desdeRango == null && desdeKm == null) return null;
  return Math.max(desdeRango ?? 0, desdeKm ?? 0);
}

export type AnalisisDetector = {
  ultima: Medicion | null;            // última lectura con distancia del detector
  velocidad: number | null;           // km/h; positiva = se acerca
  tendencia: "acerca" | "aleja" | "estable" | null;
  minutosA19: number | null;          // minutos estimados hasta 19 km (si se acerca y está más lejos)
  minutosA13: number | null;
  rayosPorMin: number | null;         // según la diferencia del contador entre las dos últimas lecturas
  ultimoCercano: string | null;       // última lectura que ubicó actividad a 13 km o menos (o trueno)
  reanudar: string | null;            // ultimoCercano + 30 min
};

/**
 * Tendencia de la tormenta con las lecturas del detector portátil de los últimos 45 min:
 * recta de mínimos cuadrados distancia-tiempo (al menos 2 lecturas separadas 4 min o más).
 */
export function analizarDetector(meds: Medicion[], ahora = Date.now(), reanudarMin = 30): AnalisisDetector {
  const conKm = meds.filter((m) => m.rayo_km != null).sort((a, b) => a.tomada_en.localeCompare(b.tomada_en));
  const ultima = conKm.at(-1) ?? null;
  const ventana = conKm.filter((m) => ahora - new Date(m.tomada_en).getTime() <= 45 * 60_000);
  let velocidad: number | null = null;
  if (ventana.length >= 2) {
    const xs = ventana.map((m) => new Date(m.tomada_en).getTime() / 3600_000);
    const ys = ventana.map((m) => Number(m.rayo_km));
    if (xs.at(-1)! - xs[0] >= 4 / 60) {
      const mx = xs.reduce((a, b) => a + b, 0) / xs.length, my = ys.reduce((a, b) => a + b, 0) / ys.length;
      const den = xs.reduce((a, x) => a + (x - mx) ** 2, 0);
      if (den > 0) velocidad = -xs.reduce((a, x, i) => a + (x - mx) * (ys[i] - my), 0) / den;
    }
  }
  const tendencia = velocidad == null ? null : velocidad > 3 ? "acerca" : velocidad < -3 ? "aleja" : "estable";
  const km = ultima ? Number(ultima.rayo_km) : null;
  const minutosHasta = (umbral: number) =>
    velocidad != null && velocidad > 3 && km != null && km > umbral ? Math.round(((km - umbral) / velocidad) * 60) : null;
  let rayosPorMin: number | null = null;
  const conConteo = meds.filter((m) => m.rayo_conteo != null).sort((a, b) => a.tomada_en.localeCompare(b.tomada_en));
  if (conConteo.length >= 2) {
    const [a, b] = conConteo.slice(-2);
    const min = (new Date(b.tomada_en).getTime() - new Date(a.tomada_en).getTime()) / 60_000;
    const d = Number(b.rayo_conteo) - Number(a.rayo_conteo);
    if (min > 0 && d >= 0) rayosPorMin = Math.round((d / min) * 10) / 10; // si bajó, el detector se reinició
  }
  const cercanos = meds.filter((m) => (nivelRayoMedido(m) ?? 0) >= 4).map((m) => m.tomada_en).sort();
  const ultimoCercano = cercanos.at(-1) ?? null;
  const reanudar = ultimoCercano ? new Date(new Date(ultimoCercano).getTime() + reanudarMin * 60_000).toISOString() : null;
  return { ultima, velocidad, tendencia, minutosA19: minutosHasta(19), minutosA13: minutosHasta(13), rayosPorMin, ultimoCercano, reanudar };
}

/** Colores de las alertas del SMN */
export const COLOR_SMN: Record<string, string> = { amarillo: "#F5C400", naranja: "#FF6A1A", rojo: "#FF3B30", violeta: "#8E5BD9" };

export type Rayo = { id: number; evento_id: string; ocurrido_en: string; lat: number; lon: number; distancia_km: number; fuente: string };

/** Rayos por satélite en los últimos 30 min: distancia mínima y nivel (24 km alerta · 19 km preparar · 13 km suspender) */
export function estadoRayosGLM(rayos: Rayo[], ahora = Date.now()): { nivel: number; km: number | null; cantidad: number; ultimo: string | null } {
  const recientes = rayos.filter((r) => ahora - new Date(r.ocurrido_en).getTime() <= 30 * 60_000);
  if (!recientes.length) return { nivel: 0, km: null, cantidad: 0, ultimo: null };
  const km = Math.min(...recientes.map((r) => Number(r.distancia_km)));
  const nivel = km < 13 ? 4 : km < 19 ? 3 : km < 24 ? 2 : 1;
  const ultimo = recientes.map((r) => r.ocurrido_en).sort().at(-1) ?? null;
  return { nivel, km, cantidad: recientes.length, ultimo };
}

// La API de Supabase devuelve como máximo 1000 filas por consulta aunque se pida un limit mayor.
// Un evento cargado con semanas de anticipación acumula más de 1000 horas de pronóstico entre las
// cuatro fuentes, y al ordenar por fecha se perdían las últimas (el día de carrera). Esta función
// trae todas las filas por tandas. La consulta tiene que llevar un orden único para que las tandas no se pisen.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function traerTodo<T>(armar: () => any, tanda = 1000): Promise<{ data: T[]; error: unknown }> {
  const filas: T[] = [];
  for (let desde = 0; desde < 100_000; desde += tanda) {
    const { data, error } = await armar().range(desde, desde + tanda - 1);
    if (error) return { data: filas, error };
    const lote = (data as T[] | null) ?? [];
    filas.push(...lote);
    if (lote.length < tanda) break;
  }
  return { data: filas, error: null };
}
