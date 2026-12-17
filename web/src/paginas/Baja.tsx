import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { supabase } from "../datos";

// Baja del Pronóstico de estrés térmico EMERTEAM desde el enlace del pie de cada correo.
// Es pública (no pide ingreso) y pide confirmar con un botón: los filtros de seguridad del correo abren los enlaces
// solos, y un enlace que diera de baja al abrirse dejaría sin envíos a quien nunca lo pidió.
type Info = { ok: boolean; email?: string; medio?: string; activo?: boolean; motivo?: string };

export function Baja() {
  const { token = "" } = useParams();
  const [info, setInfo] = useState<Info | null>(null);
  const [trabajando, setTrabajando] = useState(false);
  const [hecho, setHecho] = useState<"baja" | "alta" | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    supabase.functions.invoke("mon-medios", { body: { accion: "baja_info", token } })
      .then(({ data }) => setInfo((data as Info) ?? { ok: false }))
      .catch(() => setInfo({ ok: false }));
  }, [token]);

  async function pedir(accion: "baja" | "resuscribir") {
    setTrabajando(true);
    setError("");
    const { data, error } = await supabase.functions.invoke("mon-medios", { body: { accion, token } });
    setTrabajando(false);
    if (error || !data?.ok) return setError("No se pudo registrar el pedido. Probá de nuevo o escribí a info@emerteam.com.ar.");
    setHecho(accion === "baja" ? "baja" : "alta");
    setInfo({ ...info!, activo: accion !== "baja" });
  }

  return (
    <div style={{ minHeight: "100vh", background: "#f2f1ef" }}>
      <header style={{ background: "#111111", borderBottom: "4px solid #FF6A1A", padding: "18px 0" }}>
        <div className="contenedor" style={{ maxWidth: 560 }}>
          <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontWeight: 800, letterSpacing: ".12em", fontSize: 13, color: "#FF6A1A", textTransform: "uppercase" }}>EMERTEAM</div>
          <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontWeight: 800, fontSize: 26, color: "#fff", textTransform: "uppercase" }}>Pronóstico de estrés térmico</div>
        </div>
      </header>
      <main className="contenedor" style={{ maxWidth: 560, padding: "28px 16px" }}>
        <section className="tarjeta">
          {!info && <p>Cargando…</p>}
          {info && !info.ok && (
            <>
              <h1 style={{ marginTop: 0 }}>Enlace no válido</h1>
              <p>No encontramos una suscripción con este enlace. Si querés dejar de recibir el pronóstico, escribí a <a href="mailto:info@emerteam.com.ar?subject=Baja%20del%20Pron%C3%B3stico%20de%20estr%C3%A9s%20t%C3%A9rmico">info@emerteam.com.ar</a>.</p>
            </>
          )}
          {info?.ok && info.activo && !hecho && (
            <>
              <h1 style={{ marginTop: 0 }}>Darse de baja</h1>
              <p>La dirección <b>{info.email}</b>{info.medio ? <> ({info.medio})</> : null} dejará de recibir el Pronóstico de estrés térmico EMERTEAM.</p>
              <p style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 0 }}>
                <button className="boton primario" disabled={trabajando} onClick={() => void pedir("baja")}>{trabajando ? "Registrando…" : "Confirmar la baja"}</button>
              </p>
            </>
          )}
          {info?.ok && !info.activo && (
            <>
              <h1 style={{ marginTop: 0 }}>{hecho === "baja" ? "Baja registrada" : "Esta dirección no recibe envíos"}</h1>
              <p><b>{info.email}</b> no recibe más el Pronóstico de estrés térmico EMERTEAM.</p>
              <p>Si fue un error, podés volver a suscribirte.</p>
              <p style={{ marginBottom: 0 }}>
                <button className="boton" disabled={trabajando} onClick={() => void pedir("resuscribir")}>{trabajando ? "Registrando…" : "Volver a suscribirme"}</button>
              </p>
            </>
          )}
          {info?.ok && info.activo && hecho === "alta" && (
            <>
              <h1 style={{ marginTop: 0 }}>Suscripción reactivada</h1>
              <p style={{ marginBottom: 0 }}><b>{info.email}</b> vuelve a recibir el pronóstico desde el próximo envío.</p>
            </>
          )}
          {error && <p role="alert" style={{ color: "#FF3B30" }}>{error}</p>}
        </section>
        <p className="chico" style={{ marginTop: 18 }}>EMERTEAM | Sports Risks &amp; Emergency Management · <a href="https://www.emerteam.com.ar">www.emerteam.com.ar</a></p>
      </main>
    </div>
  );
}
