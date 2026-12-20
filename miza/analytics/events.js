/* =====================================================================
   Miza v1.0 · Monitorização anónima da sessão
   Só regista tipos de evento e valores enumerados. Nunca regista
   mensagens livres, comentários, credenciais, emails ou outros dados
   pessoais. Os eventos ficam apenas no sessionStorage do separador.
   ===================================================================== */

export const EVENT_TYPES = [
  "session_start", "session_reset", "intent", "clarification", "fallback", "flow_start", "flow_complete", "flow_abandon",
  "booking_submitted", "change_submitted", "compare", "no_availability", "validation_error", "auth_success", "auth_failed",
  "handoff", "handoff_ticket", "tech_failure", "test_failure_armed", "guardrail", "kb_answer", "itinerary_shown", "plan_adjust", "csat", "feedback_skipped"
];
const SAFE_VALUE = /^[a-z0-9_]{1,40}$/;
const SAFE_KEYS = ["intent", "flow", "reason", "system", "rule", "topic", "code", "op", "rating"];

export function sanitizeEvent(type, data = {}) {
  if (!EVENT_TYPES.includes(type)) return null;
  const clean = {};
  for (const k of SAFE_KEYS) {
    if (!(k in data)) continue;
    const v = data[k];
    if (k === "rating") { if (Number.isInteger(v) && v >= 1 && v <= 5) clean.rating = v; continue; }
    if (typeof v === "string" && SAFE_VALUE.test(v)) clean[k] = v;
  }
  return { type, ...clean };
}

export function createAnalytics(store, now = () => Date.now()) {
  const KEY = "miza.events";
  const list = () => store.get(KEY) || [];
  const listeners = new Set();
  return {
    track(type, data) {
      const e = sanitizeEvent(type, data);
      if (!e) return;
      const all = list();
      all.push({ t: now(), ...e });
      store.set(KEY, all.slice(-500));
      listeners.forEach((fn) => fn());
    },
    events: list,
    clear() { store.del(KEY); listeners.forEach((fn) => fn()); },
    onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }
  };
}

/**
 * Indicadores observados na sessão (não são resultados comerciais reais).
 * Definições operacionais alinhadas com os cinco indicadores estratégicos.
 */
export function computeIndicators(events) {
  const count = (type, pred = () => true) => events.filter((e) => e.type === type && pred(e)).length;
  const starts = count("flow_start", (e) => e.flow === "booking");
  const submitted = count("booking_submitted");
  const flowsStarted = count("flow_start");
  const flowsDone = count("flow_complete");
  const handoffs = count("handoff");
  const intents = count("intent") + count("kb_answer");
  const fallbacks = count("fallback");
  const failures = count("tech_failure");
  const ratings = events.filter((e) => e.type === "csat").map((e) => e.rating);
  const csat = ratings.length ? ratings.filter((r) => r >= 4).length / ratings.length : null;
  const ops = submitted + count("change_submitted") + count("auth_success") + count("auth_failed") + count("no_availability") + count("compare") + failures;
  const pct = (a, b) => (b ? Math.round((a / b) * 100) : null);
  return [
    { id: "conversion", name: "Conversão em pedidos de reserva direta (simulada)", value: pct(submitted, starts), detail: `${submitted} pedido(s) simulado(s) em ${starts} consulta(s) iniciada(s)`, target: "+10% relativo (pedidos diretos)", main: true },
    { id: "autonomy", name: "Resolução autónoma", value: pct(Math.max(flowsDone - 0, 0), flowsDone + handoffs), detail: `${flowsDone} fluxo(s) concluído(s), ${handoffs} encaminhamento(s) humano(s)`, target: "≥ 70%" },
    { id: "accuracy", name: "Rigor factual e operacional (proxy)", value: pct(intents, intents + fallbacks), detail: `${fallbacks} resposta(s) de contingência em ${intents + fallbacks} pedido(s) interpretado(s); a validação factual exige revisão humana`, target: "≥ 95%; zero erros críticos" },
    { id: "csat", name: "CSAT (avaliações 4 ou 5)", value: csat == null ? null : Math.round(csat * 100), detail: `${ratings.length} avaliação(ões)`, target: "≥ 80%" },
    { id: "technical", name: "Sucesso técnico", value: pct(Math.max(ops - failures, 0), ops), detail: `${failures} falha(s) técnica(s) em ${ops} operação(ões)`, target: "≥ 99%" }
  ].map((k) => ({ ...k, flowsStarted }));
}

/** Fórmulas, fontes e condições de medição dos indicadores (mostradas no modo de avaliação). */
export const INDICATOR_DEFINITIONS = [
  { name: "Conversão em pedidos de reserva direta (principal)",
    prototype: "Eventos booking_submitted ÷ eventos flow_start (flow = booking) × 100, na sessão do navegador.",
    real: "Sessões únicas com intenção de reserva e pedido submetido ÷ sessões únicas com intenção de reserva × 100. Meta: +10% relativo face a uma linha de base de 4 semanas, controlando sazonalidade, campanhas e origem do tráfego." },
  { name: "Resolução autónoma",
    prototype: "Eventos flow_complete ÷ (flow_complete + handoff) × 100.",
    real: "Conversas elegíveis resolvidas sem intervenção humana ÷ conversas elegíveis × 100. Meta: ≥ 70%." },
  { name: "Exatidão factual",
    prototype: "Proxy: pedidos interpretados ÷ (interpretados + respostas de contingência) × 100. A exatidão factual exige auditoria humana das respostas.",
    real: "Respostas corretas ÷ respostas auditadas (amostra semanal) × 100. Meta: ≥ 95%, sem erros críticos." },
  { name: "CSAT",
    prototype: "Avaliações de 4 ou 5 ÷ avaliações recebidas × 100 (eventos csat).",
    real: "Igual, sobre as avaliações voluntárias no fim das conversas. Meta: ≥ 80% de avaliações positivas." },
  { name: "Sucesso técnico",
    prototype: "(Operações simuladas − falhas técnicas) ÷ operações simuladas × 100.",
    real: "Operações válidas concluídas corretamente ÷ operações válidas iniciadas × 100, com registos do sistema. Meta: ≥ 99%." }
];
