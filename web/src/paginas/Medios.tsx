import { useCallback, useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import U from "../../../config/umbrales.json";
import type { Ctx } from "../main";
import { Barra } from "../componentes/Barra";
import { fmtFechaHora, supabase } from "../datos";

type Medio = { id: string; medio: string; programa: string | null; nombre: string | null; email: string; activo: boolean; terminos_enviados_en: string | null; baja_en: string | null };
type Feriado = { fecha: string; nombre: string };
type Envio = { id: number; dia: string; tipo: string; enviado_en: string; destinatarios: number; asunto: string | null; html: string | null };

const TIPO: Record<string, string> = { vispera: "Víspera (18:00)", definitivo: "Definitivo (5:15)", actualizacion: "Actualización (7:30)" };
const VACIO = { medio: "", programa: "", nombre: "", email: "" };
const fmtDiaLargo = (d: string) =>
  new Intl.DateTimeFormat("es-AR", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date(`${d}T12:00:00Z`));

/** Pronóstico de estrés térmico EMERTEAM para medios: destinatarios, feriados, envíos y vista previa. */
export function Medios() {
  const { admin, editor } = useOutletContext<Ctx>();
  const [medios, setMedios] = useState<Medio[]>([]);
  const [feriados, setFeriados] = useState<Feriado[]>([]);
  const [envios, setEnvios] = useState<Envio[]>([]);
  const [f, setF] = useState(VACIO);
  const [fer, setFer] = useState({ fecha: "", nombre: "" });
  const [error, setError] = useState("");
  const [vista, setVista] = useState<{ titulo: string; html: string } | null>(null);
  const [estado, setEstado] = useState("");

  const cargar = useCallback(async () => {
    const hoy = new Date().toISOString().slice(0, 10);
    const [m, fe, en] = await Promise.all([
      supabase.from("mon_medios").select("*").order("medio"),
      supabase.from("mon_feriados").select("*").gte("fecha", hoy).order("fecha"),
      supabase.from("mon_medios_envios").select("id,dia,tipo,enviado_en,destinatarios,asunto,html").order("enviado_en", { ascending: false }).limit(15),
    ]);
    setMedios((m.data as Medio[]) ?? []);
    setFeriados((fe.data as Feriado[]) ?? []);
    setEnvios((en.data as Envio[]) ?? []);
  }, []);
  useEffect(() => void cargar(), [cargar]);

  if (!admin) return <p className="contenedor" style={{ paddingTop: 26 }}>Esta sección es solo para el equipo EMERTEAM.</p>;

  async function agregar(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const email = f.email.trim().toLowerCase();
    if (medios.some((x) => x.email === email)) return setError("Ese correo ya está dado de alta.");
    const { error } = await supabase.from("mon_medios").insert({ medio: f.medio.trim(), programa: f.programa.trim() || null, nombre: f.nombre.trim() || null, email });
    if (error) return setError(error.message);
    setF(VACIO);
    void cargar();
  }
  async function activar(x: Medio, activo: boolean) {
    const { error } = await supabase.from("mon_medios").update(activo ? { activo, baja_en: null } : { activo }).eq("id", x.id);
    if (error) setError(error.message);
    void cargar();
  }
  async function quitar(x: Medio) {
    if (!window.confirm(`¿Eliminar ${x.email} de la lista? Deja de recibir el pronóstico y, si se vuelve a cargar, recibe otra vez la bienvenida.`)) return;
    const { error } = await supabase.from("mon_medios").delete().eq("id", x.id);
    if (error) setError(error.message);
    void cargar();
  }
  async function agregarFeriado(e: React.FormEvent) {
    e.preventDefault();
    const { error } = await supabase.from("mon_feriados").upsert({ fecha: fer.fecha, nombre: fer.nombre.trim() });
    if (error) return setError(error.message);
    setFer({ fecha: "", nombre: "" });
    void cargar();
  }
  async function quitarFeriado(x: Feriado) {
    const { error } = await supabase.from("mon_feriados").delete().eq("fecha", x.fecha);
    if (error) setError(error.message);
    void cargar();
  }
  async function pedir(accion: "vista" | "prueba", tipo: string) {
    setEstado(accion === "prueba" ? "Enviando la prueba…" : "Armando la vista previa…");
    const { data, error } = await supabase.functions.invoke("mon-medios", { body: { accion, tipo } });
    if (error || !data?.ok) return setEstado(data?.motivo ?? error?.message ?? "No se pudo armar el correo.");
    if (accion === "prueba") return setEstado(`Prueba enviada a ${data.enviado_a}.`);
    setEstado("");
    setVista({ titulo: `Vista previa · ${data.asunto}`, html: data.html });
  }

  return (
    <>
      <Barra titulo="Pronóstico para medios" subtitulo="Estrés térmico · sábados, domingos y feriados de 7 a 11 h">
        <Link className="boton-osc" to="/">← Eventos</Link>
      </Barra>
      <main className="contenedor" style={{ paddingTop: 26, paddingBottom: 26, display: "flex", flexDirection: "column", gap: 20 }}>
        {error && <p role="alert" style={{ color: "var(--rojo, #FF3B30)", margin: 0 }}>{error}</p>}

        <section className="tarjeta">
          <h2 style={{ marginTop: 0 }}>Destinatarios</h2>
          <p className="chico" style={{ marginTop: 0 }}>Al dar de alta un correo, recibe una bienvenida con los términos de uso y, desde ahí, los envíos de víspera (18:00), definitivo (5:15) y actualización (7:30). Con ese correo también puede entrar a esta web y ver el último pronóstico. Cada correo trae al pie un enlace para darse de baja; quien lo usa queda pausado y se puede reactivar desde acá. Diego recibe copia de todo.</p>
          <div className="desplaza">
            <table className="tabla">
              <thead><tr><th>Medio</th><th>Programa</th><th>Contacto</th><th>Correo</th><th>Alta enviada</th><th>Estado</th>{editor && <th />}</tr></thead>
              <tbody>
                {medios.map((x) => (
                  <tr key={x.id}>
                    <td style={{ fontWeight: 600 }}>{x.medio}</td>
                    <td>{x.programa ?? "—"}</td>
                    <td>{x.nombre ?? "—"}</td>
                    <td>{x.email}</td>
                    <td>{x.terminos_enviados_en ? fmtFechaHora(x.terminos_enviados_en) : "Pendiente"}</td>
                    <td>{editor ? <select value={x.activo ? "1" : "0"} onChange={(e) => void activar(x, e.target.value === "1")} aria-label={`Estado de ${x.email}`}><option value="1">Activo</option><option value="0">Pausado</option></select> : x.activo ? "Activo" : "Pausado"}
                      {!x.activo && x.baja_en && <div className="chico">Se dio de baja desde el correo el {fmtFechaHora(x.baja_en)}</div>}</td>
                    {editor && <td style={{ textAlign: "right" }}><button className="boton" onClick={() => void quitar(x)}>Eliminar</button></td>}
                  </tr>
                ))}
                {!medios.length && <tr><td colSpan={7} className="chico">Todavía no hay medios dados de alta.</td></tr>}
              </tbody>
            </table>
          </div>
          {editor && (
            <form onSubmit={agregar} className="form" style={{ marginTop: 18, alignItems: "end" }}>
              <label>Medio<input required placeholder="FM Milenium" value={f.medio} onChange={(e) => setF({ ...f, medio: e.target.value })} /></label>
              <label>Programa<input placeholder="Hoy se corre" value={f.programa} onChange={(e) => setF({ ...f, programa: e.target.value })} /></label>
              <label>Contacto<input value={f.nombre} onChange={(e) => setF({ ...f, nombre: e.target.value })} /></label>
              <label>Correo<input type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></label>
              <button className="boton primario">Dar de alta</button>
            </form>
          )}
        </section>

        <section className="tarjeta">
          <h2 style={{ marginTop: 0 }}>Vista previa y prueba</h2>
          <p className="chico" style={{ marginTop: 0 }}>Arma el correo con el pronóstico vigente para el próximo día cubierto. La prueba llega solo a tu correo y no cuenta como envío.</p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {Object.entries(TIPO).map(([t, n]) => <button key={t} className="boton" onClick={() => void pedir("vista", t)}>Ver {n.toLowerCase()}</button>)}
            {editor && <button className="boton primario" onClick={() => void pedir("prueba", "definitivo")}>Enviarme una prueba del definitivo</button>}
          </div>
          {estado && <p className="chico">{estado}</p>}
        </section>

        <section className="tarjeta">
          <h2 style={{ marginTop: 0 }}>Últimos envíos</h2>
          <div className="desplaza">
            <table className="tabla">
              <thead><tr><th>Día pronosticado</th><th>Envío</th><th>Enviado</th><th>Destinatarios</th><th /></tr></thead>
              <tbody>
                {envios.map((x) => (
                  <tr key={x.id}>
                    <td style={{ textTransform: "capitalize" }}>{fmtDiaLargo(x.dia)}</td>
                    <td>{TIPO[x.tipo] ?? x.tipo}</td>
                    <td>{fmtFechaHora(x.enviado_en)}</td>
                    <td>{x.destinatarios}</td>
                    <td style={{ textAlign: "right" }}>{x.html && <button className="boton" onClick={() => setVista({ titulo: x.asunto ?? "Envío", html: x.html! })}>Ver</button>}</td>
                  </tr>
                ))}
                {!envios.length && <tr><td colSpan={5} className="chico">Todavía no hubo envíos.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>

        <section className="grilla" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 340px), 1fr))" }}>
          <div className="tarjeta">
            <h2 style={{ marginTop: 0 }}>Zonas</h2>
            <ol style={{ margin: 0, paddingLeft: 20 }}>
              {U.medios.zonas.map((z) => <li key={z.clave}><b>{z.nombre}</b> · {z.direccion}</li>)}
            </ol>
            <p className="chico">Escala: banderas del ACSM (2007). WBGT estimado con la misma corrección que los eventos.</p>
          </div>
          <div className="tarjeta">
            <h2 style={{ marginTop: 0 }}>Feriados</h2>
            <p className="chico" style={{ marginTop: 0 }}>Sábados y domingos se cubren siempre. Los feriados trasladables y los días turísticos de 2027 se agregan cuando se publiquen en el Boletín Oficial.</p>
            <ul style={{ margin: 0, paddingLeft: 18 }}>
              {feriados.map((x) => (
                <li key={x.fecha} style={{ marginBottom: 4 }}>
                  <span style={{ textTransform: "capitalize" }}>{fmtDiaLargo(x.fecha)}</span> · {x.nombre}
                  {editor && <button className="boton" style={{ marginLeft: 8, padding: "2px 8px" }} onClick={() => void quitarFeriado(x)} aria-label={`Quitar ${x.nombre}`}>Quitar</button>}
                </li>
              ))}
            </ul>
            {editor && (
              <form onSubmit={agregarFeriado} className="form" style={{ marginTop: 12, alignItems: "end" }}>
                <label>Fecha<input type="date" required value={fer.fecha} onChange={(e) => setFer({ ...fer, fecha: e.target.value })} /></label>
                <label>Nombre<input required value={fer.nombre} onChange={(e) => setFer({ ...fer, nombre: e.target.value })} /></label>
                <button className="boton">Agregar</button>
              </form>
            )}
          </div>
        </section>

        {vista && (
          <section className="tarjeta">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
              <h2 style={{ margin: 0, fontSize: 16 }}>{vista.titulo}</h2>
              <button className="boton" onClick={() => setVista(null)}>Cerrar</button>
            </div>
            <iframe title={vista.titulo} srcDoc={vista.html} style={{ width: "100%", height: 1400, border: 0, marginTop: 12, background: "#f2f1ef" }} />
          </section>
        )}
      </main>
    </>
  );
}

/** Vista para los medios: el último pronóstico enviado de cada día cubierto */
export function PronosticoMedios() {
  const [envios, setEnvios] = useState<Envio[] | null>(null);
  const [sel, setSel] = useState(0);
  useEffect(() => {
    const desde = new Date(Date.now() - 86400_000).toISOString().slice(0, 10);
    supabase.from("mon_medios_envios").select("id,dia,tipo,enviado_en,destinatarios,asunto,html").gte("dia", desde)
      .order("enviado_en", { ascending: false }).limit(10)
      .then(({ data }) => {
        // el más reciente de cada día
        const vistos = new Set<string>();
        setEnvios(((data as Envio[]) ?? []).filter((x) => (vistos.has(x.dia) ? false : (vistos.add(x.dia), true))).sort((a, b) => a.dia.localeCompare(b.dia)));
      });
  }, []);
  const actual = envios?.[sel];
  return (
    <>
      <Barra titulo="Pronóstico de estrés térmico EMERTEAM" subtitulo="Sábados, domingos y feriados · 7 a 11 h" />
      <main className="contenedor" style={{ paddingTop: 22, paddingBottom: 26 }}>
        {envios === null ? <p>Cargando…</p> : !envios.length ? (
          <p>El próximo pronóstico se publica la víspera a las 18:00. Cada envío llega también por correo.</p>
        ) : (
          <>
            {envios.length > 1 && (
              <div style={{ display: "flex", gap: 8, marginBottom: 12, flexWrap: "wrap" }}>
                {envios.map((x, i) => <button key={x.id} className={i === sel ? "boton primario" : "boton"} onClick={() => setSel(i)} style={{ textTransform: "capitalize" }}>{fmtDiaLargo(x.dia)}</button>)}
              </div>
            )}
            {actual?.html && <iframe title={actual.asunto ?? "Pronóstico"} srcDoc={actual.html} style={{ width: "100%", height: 1500, border: 0, background: "#f2f1ef" }} />}
          </>
        )}
      </main>
    </>
  );
}
