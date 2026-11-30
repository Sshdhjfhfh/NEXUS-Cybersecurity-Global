"use client";

import { useEffect, useState } from "react";

import { Activity, ArrowRight, Download, Loader2, RefreshCw, ShieldCheck, Swords } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { http } from "@/lib/api";
import { latestComparison, severityCounts, severityLabel } from "@/lib/fair-results";
import { MOCK } from "@/lib/mock/enabled";

type Observation = {
  id: string;
  path: string;
  status: number;
  body: string;
  sha256: string;
  expected_attack: boolean;
  succeeded: boolean;
  at: string;
};
type Finding = { id: string; title: string; severity: string; evidence_id: string; remediation: string };
type Run = {
  id: number;
  at: string;
  secured: boolean;
  target: string;
  findings: Finding[];
  observations: Observation[];
  detection: { alerts: { id: string; rule_id: string; title: string; evidence_ids: string[]; severity: string }[] };
  elapsed_ms: number;
};
type Posture = {
  id: string;
  at: string;
  secured: boolean;
  url: string;
  capture: string;
  sha256: string;
  tls_verified: boolean;
  findings: {
    rule: string;
    severity: string;
    cwe: string;
    evidence_id: string;
    summary: string;
    recommendation: string;
  }[];
};
type State = {
  runs: Run[];
  posture: Posture[] | null;
  target: string;
  evaluation: null | {
    improvement: { decision: string; holdout: { cases: number; baseline_passed: number; candidate_passed: number } };
    noisy: { active: string; decision: string };
  };
};
type Envelope = { enabled: boolean; state: State };
type Mode = "baseline" | "secured" | "posture-baseline" | "posture-secured" | "evaluate";
const names: Record<string, [string, string]> = {
  cleartext: ["Transporte sin cifrar", "Usar HTTPS con certificado válido."],
  "missing-csp": ["Falta Content-Security-Policy", "Definir una política restrictiva de contenido."],
  "missing-nosniff": ["Falta protección de tipos MIME", "Configurar X-Content-Type-Options: nosniff."],
  "missing-hsts": ["Falta HSTS", "Definir una política de transporte seguro."],
  "cookie-flags": ["Cookie sin protección suficiente", "Configurar Secure, HttpOnly y SameSite."],
};
const time = (value: string) =>
  new Date(value).toLocaleTimeString("es-PE", {
    timeZone: "America/Lima",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
function save(name: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function Capture({ content, digest }: { content: string; digest: string }) {
  return (
    <div className="mt-3 min-w-0 space-y-2">
      <pre className="max-h-72 overflow-auto whitespace-pre-wrap break-all rounded-lg bg-muted p-4 text-xs">
        {content}
      </pre>
      <p className="break-all font-mono text-muted-foreground text-xs">SHA-256: {digest}</p>
    </div>
  );
}

function SeverityBadge({ value }: { value: string }) {
  const label = severityLabel(value);
  const colors: Record<string, string> = {
    Crítica: "border-red-700 bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200",
    Alta: "border-red-500 bg-red-50 text-red-800 dark:bg-red-950 dark:text-red-200",
    Media: "border-amber-500 bg-amber-50 text-amber-900 dark:bg-amber-950 dark:text-amber-200",
    Baja: "border-sky-500 bg-sky-50 text-sky-900 dark:bg-sky-950 dark:text-sky-200",
  };
  return (
    <Badge variant="outline" className={`ml-2 ${colors[label] ?? ""}`}>
      Severidad {label.toLowerCase()}
    </Badge>
  );
}

function SeveritySummary({ findings }: { findings: { severity: string }[] }) {
  const counts = severityCounts(findings);
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {Object.entries(counts)
          .filter(([label, count]) => count > 0 || ["Alta", "Media", "Baja"].includes(label))
          .map(([label, count]) => (
            <Badge key={label} variant="outline">
              {label}: {count}
            </Badge>
          ))}
      </div>
      <p className="text-muted-foreground text-xs">
        Severidad asignada por las reglas de esta prueba; no es una puntuación CVSS ni una evaluación completa del
        riesgo empresarial.
      </p>
    </div>
  );
}

export function FairConsole() {
  const [data, setData] = useState<Envelope | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [tab, setTab] = useState("offense");
  const [preview, setPreview] = useState("");
  useEffect(() => {
    let alive = true;
    if (MOCK) {
      setError("Esta demostración requiere el backend real; no usa resultados mock.");
      return;
    }
    http<Envelope>("/fair")
      .then((value) => {
        if (alive) setData(value);
      })
      .catch((e) => {
        if (alive) setError(e.message);
      });
    return () => {
      alive = false;
    };
  }, []);
  const state = data?.state;
  const runs = state?.runs ?? [];
  const posture = state?.posture ?? [];
  const { latest: last, before, after } = latestComparison(runs);
  const { latest: audit, before: auditBefore, after: auditAfter } = latestComparison(posture);
  const exposureNote = last ? "Evaluación actual · pendiente de comparar" : "Ejecuta la evaluación ofensiva";
  const auditNote = audit ? "Auditoría actual · pendiente de comparar" : "TLS, cabeceras y cookies";
  const disabled = Boolean(busy) || !data?.enabled;
  async function run(mode: Mode) {
    if (disabled) return;
    setPreview("");
    setBusy(mode);
    setError("");
    setMessage("");
    try {
      setData(await http<Envelope>("/fair/run", { method: "POST", body: JSON.stringify({ mode }) }));
      setMessage("Comprobación terminada. Evidencias respaldadas en el servidor.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se completó la comprobación.");
    } finally {
      setBusy(null);
    }
  }
  async function exportReport(format: "json" | "md" | "preview") {
    setBusy("export");
    setError("");
    try {
      const report = await http<{ state: State; markdown: string }>("/fair/report");
      setPreview(report.markdown);
      if (format === "preview") {
        setMessage("Informe preparado para revisar en pantalla.");
        return;
      }
      save(
        `nexus-evidencias.${format}`,
        format === "json" ? JSON.stringify(report.state, null, 2) : report.markdown,
        format === "json" ? "application/json" : "text/markdown;charset=utf-8",
      );
      setMessage("Descarga solicitada. También puedes revisar el informe aquí mismo.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo exportar.");
    } finally {
      setBusy(null);
    }
  }
  return (
    <div className="space-y-6" aria-busy={Boolean(busy)}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="mb-1 font-semibold text-muted-foreground text-xs uppercase tracking-widest">
            NEXUS_REAL · Centro de demostración
          </p>
          <h1 className="font-semibold text-2xl tracking-tight">Ofensiva y defensiva</h1>
          <p className="mt-2 max-w-2xl text-muted-foreground text-sm">
            Comprueba una exposición, observa su detección y verifica la corrección. Todo el recorrido ocurre aquí, con
            respuestas HTTP reales de aplicaciones propias del laboratorio.
          </p>
        </div>
        <Badge variant="outline" className="gap-2">
          <ShieldCheck className="size-4" />
          Objetivos locales · Datos ficticios
        </Badge>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          [
            "Exposiciones confirmadas",
            last ? String(last.findings.length) : "—",
            before && after ? `Antes ${before.findings.length} → después ${after.findings.length}` : exposureNote,
          ],
          [
            "Alertas de intentos",
            last ? String(last.detection.alerts.length) : "—",
            "Detectar un intento no implica que tuvo éxito",
          ],
          [
            "Configuración defensiva",
            audit ? String(audit.findings.length) : "—",
            auditBefore && auditAfter
              ? `Antes ${auditBefore.findings.length} → después ${auditAfter.findings.length}`
              : auditNote,
          ],
          [
            "Peticiones con evidencia",
            String(runs.reduce((n, r) => n + r.observations.length, 0) + posture.length),
            "Historial de esta sesión",
          ],
        ].map(([label, value, note]) => (
          <Card className="gap-2 p-5" key={label}>
            <p className="text-muted-foreground text-xs">{label}</p>
            <p className="font-semibold text-3xl tabular-nums">{value}</p>
            <p className="text-muted-foreground text-xs">{note}</p>
          </Card>
        ))}
      </div>
      {error && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-destructive text-sm"
        >
          {error}
        </div>
      )}
      {!data && !error && (
        <p role="status" className="flex items-center gap-2 text-sm">
          <Loader2 className="size-4 animate-spin" />
          Conectando con el laboratorio…
        </p>
      )}
      {data && !data.enabled && (
        <p role="status" className="rounded-lg border p-4 text-sm">
          El servidor no tiene habilitado el modo de feria. Inicia la instancia de revisión con su lanzador para usar
          los objetivos locales.
        </p>
      )}
      <p role="status" aria-live="polite" className="min-h-5 text-muted-foreground text-sm">
        {busy
          ? "Ejecutando la comprobación solicitada…"
          : message ||
            (runs.length || posture.length
              ? "Historial de la sesión cargado. Puedes consultar las evidencias o iniciar una nueva evaluación."
              : "Empieza con Evaluar exposición; después revisa la defensa y verifica la corrección.")}
      </p>
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="h-auto flex-wrap justify-start">
          <TabsTrigger value="offense">
            <Swords className="mr-2 size-4" />
            1. Ofensiva
          </TabsTrigger>
          <TabsTrigger value="defense">
            <ShieldCheck className="mr-2 size-4" />
            2. Defensiva
          </TabsTrigger>
          <TabsTrigger value="traffic">
            <Activity className="mr-2 size-4" />
            3. Tráfico y evidencias
          </TabsTrigger>
          <TabsTrigger value="report">
            <Download className="mr-2 size-4" />
            4. Informe
          </TabsTrigger>
        </TabsList>
        <TabsContent value="offense" className="mt-5 space-y-4">
          <Card className="gap-4 p-6">
            <h2 className="font-semibold text-lg">Evaluación controlada de dos accesos indebidos</h2>
            <p className="text-muted-foreground text-sm">
              La aplicación ficticia expone un archivo de configuración y permite leer un registro de otro usuario. Se
              envían cuatro GET: dos controles normales y dos comprobaciones activas. El destino está fijado por el
              servidor.
            </p>
            <code className="break-all rounded-md bg-muted p-3 text-xs">
              {state?.target || "El objetivo local se crea al iniciar la primera comprobación."}
            </code>
            <div className="flex flex-wrap gap-3">
              <Button disabled={disabled} onClick={() => run("baseline")}>
                <Swords className="mr-2 size-4" />
                Evaluar exposición
              </Button>
              <Button variant="outline" disabled={disabled || !before} onClick={() => run("secured")}>
                <RefreshCw className="mr-2 size-4" />
                Aplicar correcciones y repetir
              </Button>
              <Button variant="ghost" onClick={() => setTab("defense")}>
                Ver defensa
                <ArrowRight className="ml-2 size-4" />
              </Button>
            </div>
            <p className="text-muted-foreground text-xs">
              La corrección activa controles previamente implementados en el laboratorio. No modifica aplicaciones de
              terceros.
            </p>
          </Card>
          {last && (
            <Card className="gap-3 p-6">
              <h3 className="font-semibold">
                {last.secured ? "Resultado tras corregir" : "Hallazgos confirmados"} · ejecución {last.id}
              </h3>
              <SeveritySummary findings={last.findings} />
              {last.findings.length === 0 ? (
                <p className="text-sm">
                  Los dos accesos indebidos no se consiguieron en esta ejecución. Revisa las respuestas 404 y 403 en
                  Tráfico y evidencias.
                </p>
              ) : (
                last.findings.map((f) => (
                  <div className="rounded-lg border p-4" key={f.id}>
                    <p className="font-medium">
                      {f.title}
                      <SeverityBadge value={f.severity} />
                    </p>
                    <p className="mt-2 text-muted-foreground text-sm">{f.remediation}</p>
                    <p className="mt-2 font-mono text-xs">Evidencia: {f.evidence_id}</p>
                    <details className="mt-3">
                      <summary className="cursor-pointer font-medium text-sm">
                        Ver respuesta que confirma el hallazgo
                      </summary>
                      {last.observations
                        .filter((o) => o.id === f.evidence_id)
                        .map((o) => (
                          <div key={o.id} className="mt-2">
                            <p className="text-sm">
                              GET {o.path} · HTTP {o.status}
                            </p>
                            <Capture content={o.body} digest={o.sha256} />
                          </div>
                        ))}
                    </details>
                  </div>
                ))
              )}
            </Card>
          )}
        </TabsContent>
        <TabsContent value="defense" className="mt-5 space-y-4">
          <Card className="gap-4 p-6">
            <h2 className="font-semibold text-lg">Detección de los intentos · Sigma</h2>
            <p className="text-muted-foreground text-sm">
              Las reglas analizan los eventos derivados de las peticiones de la prueba ofensiva. Tras corregir, la
              defensa puede seguir alertando sobre intentos bloqueados.
            </p>
            {!last ? (
              <p className="text-sm">Primero ejecuta «Evaluar exposición».</p>
            ) : (
              last.detection.alerts.map((a) => (
                <div className="rounded-lg border-l-4 border-l-amber-500 bg-muted/40 p-4" key={a.rule_id}>
                  <p className="font-medium">
                    {a.title}
                    <SeverityBadge value={a.severity} />
                  </p>
                  <p className="mt-1 text-xs">Prioridad de la alerta; no confirma por sí sola una vulnerabilidad.</p>
                  <p className="mt-1 break-all text-muted-foreground text-xs">
                    Regla: {a.rule_id} · Evidencias: {a.evidence_ids.join(", ")}
                  </p>
                </div>
              ))
            )}
          </Card>
          <Card className="gap-4 p-6">
            <h2 className="font-semibold text-lg">Auditoría de configuración · SENTINEL</h2>
            <p className="text-muted-foreground text-sm">
              Captura un GET de un portal propio y analiza pasivamente la respuesta. Compara HTTP, CSP, protección MIME
              y atributos de cookies con su versión HTTPS corregida.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button disabled={disabled} onClick={() => run("posture-baseline")}>
                Auditar configuración
              </Button>
              <Button variant="outline" disabled={disabled || !auditBefore} onClick={() => run("posture-secured")}>
                Corregir y verificar protecciones
              </Button>
            </div>
            {audit && (
              <div className="space-y-3">
                <p className="font-medium text-sm">
                  {audit.findings.length} hallazgos ·{" "}
                  {audit.tls_verified ? "TLS verificado con certificado local" : "HTTP sin cifrado"}
                </p>
                <SeveritySummary findings={audit.findings} />
                {audit.findings.map((f) => (
                  <div className="rounded-lg border p-4" key={f.rule}>
                    <p className="font-medium">
                      {names[f.rule]?.[0] || f.summary}
                      <SeverityBadge value={f.severity} />
                    </p>
                    <p className="text-muted-foreground text-sm">{names[f.rule]?.[1] || f.recommendation}</p>
                    <p className="mt-2 font-mono text-xs">
                      {f.cwe} · {f.evidence_id}
                    </p>
                    <details className="mt-3">
                      <summary className="cursor-pointer font-medium text-sm">Ver captura HTTP analizada</summary>
                      <Capture content={audit.capture} digest={audit.sha256} />
                    </details>
                  </div>
                ))}
              </div>
            )}
            <p className="text-muted-foreground text-xs">
              El certificado de prueba solo se confía dentro del cliente local. Cero hallazgos significa que pasaron
              estas comprobaciones; no demuestra que una aplicación sea completamente segura.
            </p>
          </Card>
          <Card className="gap-4 p-6">
            <h2 className="font-semibold text-lg">Evaluación independiente de reglas</h2>
            <p className="text-muted-foreground text-sm">
              Compara estrategias predefinidas en casos sintéticos reservados. No reentrena una IA ni cambia las reglas
              de la evaluación anterior.
            </p>
            <Button className="w-fit" variant="outline" disabled={disabled} onClick={() => run("evaluate")}>
              Comparar estrategias
            </Button>
            {state?.evaluation && (
              <p className="text-sm">
                Aciertos: {state.evaluation.improvement.holdout.baseline_passed} →{" "}
                {state.evaluation.improvement.holdout.candidate_passed} de {state.evaluation.improvement.holdout.cases}.{" "}
                {state.evaluation.improvement.decision === "promoted" ? "Mejora aceptada." : "Mejora no aceptada."}{" "}
                {state.evaluation.noisy.active === "v1"
                  ? "Alternativa con falsas alarmas: rechazada."
                  : "Revisar alternativa."}
              </p>
            )}
          </Card>
        </TabsContent>
        <TabsContent value="traffic" className="mt-5 space-y-4">
          <Card className="gap-3 p-6">
            <h2 className="font-semibold text-lg">Tráfico propio de la demostración</h2>
            <p className="text-muted-foreground text-sm">
              Cada fila corresponde a una respuesta capturada. Este tráfico del laboratorio se conserva con su ensayo,
              separado de la captura general del proxy.
            </p>
            {runs.length === 0 && posture.length === 0 && (
              <p className="py-8 text-center text-muted-foreground text-sm">
                Todavía no hay peticiones. Ejecuta una evaluación.
              </p>
            )}
            {[...runs].reverse().map((r) => (
              <details key={r.id} className="rounded-lg border p-4" open={r.id === last?.id}>
                <summary className="cursor-pointer font-medium text-sm">
                  Ejecución {r.id} · {r.secured ? "Después" : "Antes"} · {time(r.at)} (Lima) · {r.observations.length}{" "}
                  peticiones
                </summary>
                {r.findings.length > 0 && (
                  <div className="mt-3 space-y-2">
                    <p className="font-medium text-sm">Hallazgos en esta ejecución</p>
                    {r.findings.map((f) => (
                      <p key={f.id} className="text-sm">
                        {f.title}
                        <SeverityBadge value={f.severity} />
                        <span className="block text-muted-foreground text-xs">Evidencia: {f.evidence_id}</span>
                      </p>
                    ))}
                  </div>
                )}
                <div className="mt-4 space-y-2">
                  {r.observations.map((o) => (
                    <details key={o.id} className="rounded-md bg-muted/30 p-3">
                      <summary className="cursor-pointer break-all text-sm">
                        <Badge variant="outline" className="mr-2">
                          {o.status}
                        </Badge>
                        GET {o.path} · {o.succeeded && "Acceso indebido confirmado"}
                        {!o.succeeded && o.expected_attack && "Acceso bloqueado"}
                        {!o.succeeded && !o.expected_attack && "Control normal"}
                      </summary>
                      <p className="mt-3 font-mono text-xs">
                        {o.id} · {r.target}
                        {o.path}
                      </p>
                      <Capture content={o.body} digest={o.sha256} />
                    </details>
                  ))}
                </div>
              </details>
            ))}
            {[...posture].reverse().map((p) => (
              <details className="rounded-lg border p-4" key={p.id}>
                <summary className="cursor-pointer font-medium text-sm">
                  Auditoría {p.secured ? "corregida" : "inicial"} · {time(p.at)} · {p.findings.length} hallazgos
                </summary>
                <p className="mt-3 break-all text-xs">
                  GET {p.url} · {p.id}
                </p>
                {p.findings.map((f) => (
                  <p key={f.rule} className="mt-2 text-sm">
                    {names[f.rule]?.[0] || f.summary}
                    <SeverityBadge value={f.severity} />
                    <span className="block text-muted-foreground text-xs">
                      {f.cwe} · {f.evidence_id}
                    </span>
                  </p>
                ))}
                <Capture content={p.capture} digest={p.sha256} />
              </details>
            ))}
          </Card>
        </TabsContent>
        <TabsContent value="report" className="mt-5 space-y-4">
          <Card className="gap-4 p-6">
            <h2 className="font-semibold text-lg">Informe revisable para el jurado</h2>
            <p className="text-muted-foreground text-sm">
              Incluye el historial, respuestas capturadas, hallazgos, recomendaciones y huellas SHA-256. Cada acción
              completa guarda también un respaldo en el servidor. La vista conserva las últimas 20 ejecuciones de cada
              recorrido durante la sesión.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button
                variant="outline"
                disabled={Boolean(busy) || (!runs.length && !posture.length)}
                onClick={() => exportReport("preview")}
              >
                Ver informe aquí
              </Button>
              <Button disabled={Boolean(busy) || (!runs.length && !posture.length)} onClick={() => exportReport("md")}>
                Descargar informe
              </Button>
              <Button
                variant="outline"
                disabled={Boolean(busy) || (!runs.length && !posture.length)}
                onClick={() => exportReport("json")}
              >
                Descargar evidencias JSON
              </Button>
            </div>
            {preview && (
              <section aria-label="Contenido del informe">
                <pre className="max-h-96 overflow-auto whitespace-pre-wrap break-words rounded-lg border p-4 text-xs">
                  {preview}
                </pre>
              </section>
            )}
            <div className="rounded-lg bg-muted p-4 text-sm">
              <p className="font-medium">Qué demuestra este recorrido</p>
              <p className="mt-2 text-muted-foreground">
                Peticiones y análisis reales sobre fallos deliberados, correcciones preimplementadas y evidencia
                verificable. No acredita auditoría de cualquier dominio, eficacia en producción ni autonomía permanente.
                El chat con IA usa un puente supervisado y se comprueba por separado.
              </p>
            </div>
            <p className="text-muted-foreground text-xs">
              Proyecto derivado de ARTEX y norma. Atribuciones y licencias en CREDITS.md y LICENSE del repositorio.
            </p>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
