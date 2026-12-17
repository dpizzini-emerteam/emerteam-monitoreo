// Biblioteca de recomendaciones y fuentes. Textos sujetos a validación única de EMERTEAM.
import { adaptar, esVariableCalor, estiloCalor, ESCALAS } from "./disciplinas";

// Disciplina del evento que se está mirando: adapta «corredores» a atletas, nadadores o ciclistas en nombres y recomendaciones
let disciplinaActual: string | null | undefined = null;
export function fijarDisciplina(d: string | null | undefined) { disciplinaActual = d; }
/** Regla que respalda la recomendación mostrada (aguas abiertas tiene medidas propias para el calor) */
export function reglaDe(regla: string, variable: string, d: string | null | undefined = disciplinaActual) {
  if (variable === "wbgt" && d === "aguas_abiertas") return REGLAS.aa_calor;
  return REGLAS[regla];
}

export type TipoFuente = "NT" | "GI" | "CC" | "EF" | "CI";

export const TIPO_FUENTE: Record<TipoFuente, string> = {
  NT: "Norma técnica o legislación",
  GI: "Guía de organismo internacional",
  CC: "Consenso científico",
  EF: "Especificación de fabricante",
  CI: "Criterio interno EMERTEAM",
};

export const REGLAS: Record<string, { tipo: TipoFuente; fuente: string }> = {
  acsm2007_wbgt: {
    tipo: "GI",
    fuente:
      "Armstrong, L. E., Casa, D. J., Millard-Stafford, M., Moran, D. S., Pyne, S. W. y Roberts, W. O. (2007). American College of Sports Medicine position stand: Exertional heat illness during training and competition. Medicine & Science in Sports & Exercise, 39(3), 556–572. Banderas para carreras de calle; es la escala que World Athletics indica para eventos de participación masiva (la tabla 1 de sus guías de 2020 corresponde a los eventos de la World Athletics Series).",
  },
  srt30_2023_tgbh: {
    tipo: "NT",
    fuente: "Resolución SRT 30/2023. Estrés térmico. Valor límite de acción para trabajadores no aclimatados.",
  },
  emt_wbgt_viento_min: {
    tipo: "CI",
    fuente:
      "EMERTEAM. Piso de viento de 1,3 m/s a 10 m (alrededor de 1 m/s a la altura de las personas) para el WBGT estimado. Base: Kjellstrom, T., Lemke, B. y colaboradores, ClimateCHIP, Index calculation (1 m/s por el movimiento de brazos y piernas de las personas en actividad); Liljegren et al. (2008); KNMI aplica un piso de 0,62 m/s (thermofeel, ECMWF).",
  },
  emt_viento_A: {
    tipo: "CI",
    fuente: "EMERTEAM. Escala de viento por categoría de estructura. Retiro con base en HSE/HSENI (inflables, Beaufort 5).",
  },
  emt_viento_B: {
    tipo: "CI",
    fuente: "EMERTEAM. Escala de viento por categoría de estructura, con base en ANSI E1.21-2020 (elementos retirables).",
  },
  emt_viento_C: { tipo: "CI", fuente: "EMERTEAM. Escala de viento por categoría de estructura." },
  emt_tormenta_cape: {
    tipo: "CI",
    fuente: "EMERTEAM. Potencial convectivo (CAPE) con precipitación pronosticada. Distancias de descarga: NWS, Lightning Safety Toolkit for Outdoor Venues.",
  },
  emt_lluvia_intensidad: { tipo: "CI", fuente: "EMERTEAM. Intensidad de lluvia superior a 20 mm/h." },
  emt_suelo_saturado: { tipo: "CI", fuente: "EMERTEAM. Lluvia acumulada igual o superior a 30 mm en 72 h." },
  wt_wbgt: {
    tipo: "GI",
    fuente: "World Triathlon. Competition Rules, regla 10.3 (banderas WBGT). James, C. et al. (2025). Sports Medicine, 55(6), 1515–1526.",
  },
  aa_calor: {
    tipo: "CC",
    fuente: "Escala: banderas del ACSM (Armstrong et al., 2007), aplicada a las fases en tierra (durante el nado manda la temperatura del agua: Macaluso et al., 2013; Tipton y Bradford, 2014). Medidas: World Aquatics, Open Water Swimming Manual (2024); Roberts, W. O. et al. (2023), ACSM Expert Consensus Statement on Exertional Heat Illness, Current Sports Medicine Reports, 22(4), 134–149; informe Otago para FINA (2013); IRONMAN SwimSmart (2013); US Masters Swimming, Rule Book 2026, art. 302.2.2A y 302.2.6C. Espera con neopreno y rotación del personal embarcado: criterio interno EMERTEAM.",
  },
  uci_wbgt: {
    tipo: "GI",
    fuente: "Union Cycliste Internationale. Cycling Regulations, Parte 2, Anexo C: Protocolo de Alta Temperatura (enmiendas del 05.02.2024).",
  },
};

export const COLOR_NIVEL = ["#2FA34C", "#C79000", "#FF6A1A", "#FF3B30", "#7A1610"];
/** Texto con contraste WCAG AA (≥ 4,5:1) sobre cada color de nivel */
export const TEXTO_NIVEL = ["#111111", "#111111", "#111111", "#111111", "#FFFFFF"];
export const estiloNivel = (n: number) => ({ background: COLOR_NIVEL[n] ?? COLOR_NIVEL[0], color: TEXTO_NIVEL[n] ?? "#111111" });

/** Estilo de nivel según la variable: calor con los colores de la escala de la disciplina, el resto con el semáforo EMERTEAM */
export const estiloVariable = (variable: string, n: number) => (esVariableCalor(variable) ? estiloCalor(variable, n) : estiloNivel(n));

const NOMBRE_VARIABLE_BASE: Record<string, string> = {
  wbgt: "Estrés térmico de corredores",
  wbgt_wt: "Estrés térmico de atletas (World Triathlon)",
  wbgt_uci: "Estrés térmico de ciclistas (UCI)",
  calor_personal: "Estrés térmico del personal",
  viento_A: "Viento · estructuras ultralivianas",
  viento_B: "Viento · superficies de vela",
  viento_C: "Viento · estructuras ingenieriles",
  tormenta: "Tormenta",
  lluvia: "Lluvia y suelo",
};

const NOMBRE_CORTO_BASE: Record<string, string> = {
  wbgt: "Calor · corredores",
  wbgt_wt: "Calor · atletas",
  wbgt_uci: "Calor · ciclistas",
  calor_personal: "Calor · personal",
  viento_A: "Viento · ultralivianas",
  viento_B: "Viento · superficies de vela",
  viento_C: "Viento · estructuras",
  tormenta: "Tormenta",
  lluvia: "Lluvia y suelo",
};

/** Nombre de la variable con el vocabulario de la disciplina (por defecto, la del evento abierto) */
export const nombreVariable = (v: string, d: string | null | undefined = disciplinaActual) => adaptar(NOMBRE_VARIABLE_BASE[v] ?? v, d);
export const nombreCorto = (v: string, d: string | null | undefined = disciplinaActual) => adaptar(NOMBRE_CORTO_BASE[v] ?? v, d);
const vista = (f: (v: string) => string) => new Proxy({} as Record<string, string>, { get: (_t, k) => (typeof k === "string" ? f(k) : undefined) });
export const NOMBRE_VARIABLE = vista((v) => nombreVariable(v));
export const NOMBRE_CORTO = vista((v) => nombreCorto(v));

export const NOMBRE_FASE: Record<string, string> = {
  armado: "Armado",
  carrera: "Carrera",
  personal: "Jornada del personal",
  desarme: "Desarme",
};

const NIVEL_VIENTO = ["Bajo umbral", "Vigilancia", "Reforzar", "Retirar", "Despejar área"];

export function nombreNivel(variable: string, nivel: number): string {
  if (esVariableCalor(variable)) return ESCALAS[variable].niveles[nivel] ?? "—";
  if (variable.startsWith("viento_")) return variable === "viento_C" && nivel === 4 ? "Despejar / suspender" : NIVEL_VIENTO[nivel];
  if (variable === "calor_personal") return ["Bajo límite", "Excede carga pesada", "Excede carga moderada"][nivel] ?? "—";
  if (variable === "tormenta") return ["Sin señal", "Tormenta posible", "Tormenta probable"][nivel] ?? "—";
  if (variable === "lluvia") return ["Sin efecto", "Suelo saturado", "Lluvia intensa"][nivel] ?? "—";
  return String(nivel);
}

export const ELEMENTOS: Record<string, string> = {
  A: "gazebos plegables, fly banners y arco inflable",
  B: "lonas en vallas, banners en truss, cartelería y columnas de sonido",
  C: "pórtico de truss, carpas estructurales y pantalla LED",
};

/** Texto de recomendación por variable, nivel y fase. null = sin recomendación (nivel 0). */
/** Aguas abiertas: el WBGT del aire gobierna las fases en tierra y el dispositivo; en el agua manda la temperatura del agua */
const CALOR_AGUAS_ABIERTAS = [
  "",
  "Sombra e hidratación en el corral de largada; acortar la espera al sol con neopreno. Protección solar e hidratación del personal en botes y pontones. Medir el agua según el protocolo de World Aquatics.",
  "Tina de inmersión en agua fría operativa en la salida del agua. Sillas, bebida y evaluación médica a la salida. Vigilar a los nadadores que se detienen o cambian de técnica. Adelantar y escalonar la largada; balsas de descanso y más embarcaciones. En 10 km o más, abastecimiento cada 2,5 km o menos. En 5 km o más, no largar con agua por encima de 29,45 °C (referencia US Masters Swimming).",
  "Evaluar acortar o postergar la prueba. Ante sospecha de golpe de calor, enfriar por inmersión en el lugar antes de trasladar y decidir con temperatura rectal. Rotar al personal embarcado.",
];

export function recomendacion(variable: string, nivel: number, fase: string, d: string | null | undefined = disciplinaActual): string | null {
  if (variable === "wbgt" && d === "aguas_abiertas" && nivel > 0) return CALOR_AGUAS_ABIERTAS[nivel] ?? null;
  const t = recomendacionBase(variable, nivel, fase);
  return t == null ? null : adaptar(t, d);
}

function recomendacionBase(variable: string, nivel: number, fase: string): string | null {
  if (nivel <= 0) return null;
  if (variable === "wbgt") {
    // Medida de cada bandera: ACSM (2007). Refuerzos del dispositivo: criterio EMERTEAM
    return [
      "",
      "Exhibir la bandera amarilla en largada, llegada y puestos, e incluir el aviso de calor en el anuncio previo a la largada. Recomendar a los corredores con mayor riesgo que bajen el ritmo. Reforzar hidratación y enfriamiento en el último cuarto.",
      "Exhibir la bandera roja. Recomendar a los corredores con mayor riesgo (no aclimatados, con enfermedad reciente o mal descanso) que no larguen y al resto que ajuste el ritmo a las condiciones. Reforzar puntos de enfriamiento y la inmersión en agua fría en la llegada. Vigilancia activa del último cuarto y del grupo de mayor riesgo. Evaluar adelantar la largada.",
      "Bandera negra: evaluar la suspensión o postergación de la carrera, o recomendar el retiro voluntario. Si la carrera se mantiene, máxima capacidad de enfriamiento en la llegada y en el recorrido.",
    ][nivel];
  }
  if (variable === "wbgt_wt") {
    // Roja y negra: World Triathlon, regla 10.3. Azul y naranja: criterio EMERTEAM (adelantar la largada: James et al., 2025)
    return [
      "",
      "Vigilar el calor: hidratación y enfriamiento en transiciones y puestos; aviso a los atletas antes de la largada.",
      "Reforzar enfriamiento e hidratación en la carrera a pie, vigilancia del último cuarto y del grupo de mayor riesgo; evaluar adelantar la largada.",
      "Pasar la distancia estándar a sprint o reprogramar la prueba (World Triathlon). Evaluar adelantar la largada.",
      "Reprogramar o cancelar la prueba (World Triathlon).",
    ][nivel];
  }
  if (variable === "wbgt_uci") {
    // Medidas del Anexo C de la UCI para cada zona
    return [
      "",
      "Entrada en calor a la sombra con ventiladores, protector solar, ropa clara e hidratación normal.",
      "Chalecos de hielo y toallas frías, plan de hidratación individual y hielo para los equipos.",
      "Salida a la sombra, protección de oficiales y voluntarios, más motos de abastecimiento con bebida y hielo, y reglas de hidratación flexibles.",
      "Cambiar los horarios de salida y llegada, neutralizar un tramo o cancelar.",
    ][nivel];
  }
  if (variable.startsWith("viento_")) {
    const cat = variable.slice(-1);
    const el = ELEMENTOS[cat];
    return [
      "",
      `Vigilar ${el}. Verificar lastre y anclajes.`,
      `Reforzar ${el}: lastre adicional, retirar laterales y lonas no esenciales.`,
      `Retirar ${el}${cat === "A" ? " (desinflar el arco)" : ""}. No montar en esta franja.`,
      `Despejar el área alrededor de ${el} (radio de 1,5 veces su altura)${cat === "C" ? "; evaluar suspensión" : ""}.`,
    ][nivel];
  }
  if (variable === "calor_personal") {
    return nivel === 1
      ? "Tareas pesadas (truss, vallas) por encima del límite para personal no aclimatado: pausas, sombra, hidratación y rotación de cuadrillas."
      : "Tareas moderadas y pesadas por encima del límite: reprogramar el trabajo físico a una franja más fresca.";
  }
  if (variable === "tormenta") {
    return fase === "carrera"
      ? "Activar el protocolo de tormenta eléctrica: alerta a 24 km, demora de largada a 19 km, suspensión y evacuación a 13 km o ante trueno audible. Reanudar con 30 min sin actividad."
      : "Activar el protocolo de tormenta eléctrica: bajar al personal de altura desde los 19 km y suspender el trabajo a 13 km o ante trueno audible.";
  }
  if (variable === "lluvia") {
    return nivel === 1
      ? "Suelo saturado: sumar lastre en carpas y gazebos, revisar drenaje en la llegada y en los puestos médicos."
      : "Lluvia intensa: proteger tableros y cableado eléctrico, revisar anegamiento de la zona de llegada y puestos médicos.";
  }
  return null;
}

/** Fase o variable todavía sin pronóstico: no se muestra un nivel que el sistema no calculó */
export const SIN_PRONOSTICO = "Sin pronóstico";
export const ESTILO_SIN_DATOS: import("react").CSSProperties = {
  background: "transparent", color: "var(--texto2, #6b6b6b)", border: "1px dashed var(--borde-input)",
};
