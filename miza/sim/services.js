/* =====================================================================
   Miza v1.0 · Sistemas simulados (DADOS SIMULADOS)
   Disponibilidade, preços operacionais, pedidos de reserva, autenticação
   e CRM. Nada disto corresponde a dados reais do Hotel Rural da Freita:
   a integração com o motor de reservas e o CRM é uma premissa de
   conceção do trabalho académico.
   ===================================================================== */
import { addDays, diffDays, parseISO } from "../engine/nlu.js";

/** Domínio obrigatório dos emails nesta demonstração (minimização de dados). */
export const DEMO_EMAIL_DOMAIN = "exemplo.pt";

/** Regras simuladas de exploração (não são condições reais do hotel). */
export const SIM_RULES = {
  maxNights: 14,
  maxMonthsAhead: 18,
  maxAuthAttempts: 3,
  // Mínimo publicado nas páginas dos quartos para época alta, fins de semana e épocas festivas (65–75 €)
  highSeasonMin: 65,
  // Cenário de indisponibilidade recorrente (todos os anos): noites de 30/12 a 01/01
  fullyBooked: [{ fromMD: "12-30", toMD: "01-01", label: "passagem de ano (cenário de teste)" }]
};

/**
 * Contas e pedidos fictícios para testar o caso de uso 2. As datas são relativas
 * ao dia de utilização, para que os cenários nunca fiquem no passado.
 */
export const DEMO_ACCOUNTS = [
  { ref: "MZ-2026-0417", email: "ana.demo@exemplo.pt", alias: "Ana (demo)", in: 82, nights: 2, adults: 2, children: 0, status: "em_analise", created: -10 },
  { ref: "MZ-2026-0388", email: "rui.demo@exemplo.pt", alias: "Rui (demo)", in: 61, nights: 2, adults: 2, children: 1, status: "confirmada", created: -22 },
  { ref: "MZ-2026-0291", email: "marta.demo@exemplo.pt", alias: "Marta (demo)", in: 103, nights: 3, adults: 1, children: 0, status: "em_analise", created: -35 }
];

export function demoRequests(todayIso) {
  return DEMO_ACCOUNTS.map((a) => ({ ref: a.ref, email: a.email, alias: a.alias, checkin: addDays(todayIso, a.in), checkout: addDays(todayIso, a.in + a.nights),
    adults: a.adults, children: a.children, roomId: null, status: a.status, createdAt: addDays(todayIso, a.created), changes: [], demo: true }));
}

/** Identidade fictícia proposta para os pedidos novos (botão «Usar dados de demonstração»). */
export const DEMO_IDENTITY = { alias: "Visitante (demo)", email: "visitante.demo@exemplo.pt" };

export const STATUS_LABEL = {
  submetido: "Pedido submetido · aguarda validação da equipa",
  em_analise: "Em análise pela equipa",
  confirmada: "Reserva confirmada pela equipa (simulação)",
  alteracao_solicitada: "Solicitação de alteração submetida · aguarda validação da equipa"
};

/** Armazenamento em memória, ou sessionStorage no navegador (isolado por separador). */
export function memoryStore() {
  const m = new Map();
  return { get: (k) => (m.has(k) ? JSON.parse(m.get(k)) : null), set: (k, v) => m.set(k, JSON.stringify(v)), del: (k) => m.delete(k) };
}

function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

export class SimulatedError extends Error {
  constructor(system) { super(`Falha simulada: ${system}`); this.system = system; }
}

/**
 * @param {object} o
 * @param {Array} o.rooms   tipologias (da base de conhecimento) com {id, name, simCapacity, priceFrom}
 * @param {object} o.store  armazenamento da sessão
 * @param {() => string} o.today data de hoje (ISO)
 */
const TICKETS_KEY = "miza.sim.tickets";

/**
 * Leitura dos tickets simulados, SÓ para o modo de avaliação (interface).
 * Não faz parte dos serviços usados pelo motor da conversa, que não pode listar registos.
 */
export function evaluationTickets(store) { return store.get(TICKETS_KEY) || []; }

export function createServices({ rooms, store, today }) {
  const KEY_REQ = "miza.sim.requests";
  const KEY_FAIL = "miza.sim.failNext";
  const KEY_TICKETS = TICKETS_KEY;
  const loadUserRequests = () => store.get(KEY_REQ) || [];
  const saveUserRequests = (list) => store.set(KEY_REQ, list);
  const allRequests = () => [...demoRequests(today()).map((r) => ({ ...r, changes: [...(store.get("miza.sim.changes." + r.ref) || [])] })), ...loadUserRequests()];

  function maybeFail(system) {
    const f = store.get(KEY_FAIL);
    if (f && (f === true || f === system)) { store.del(KEY_FAIL); throw new SimulatedError(system); }
  }

  /** Validação de datas, independente da conversa (permissões na lógica). */
  function validateStay(checkin, checkout) {
    const t = today();
    if (!checkin || !checkout) return { ok: false, code: "missing" };
    if (checkin < t) return { ok: false, code: "past" };
    if (checkout <= checkin) return { ok: false, code: "order" };
    const nights = diffDays(checkin, checkout);
    if (nights > SIM_RULES.maxNights) return { ok: false, code: "too_long", nights };
    const limit = addDays(t, SIM_RULES.maxMonthsAhead * 30);
    if (checkin > limit) return { ok: false, code: "too_far" };
    return { ok: true, nights };
  }

  /**
   * Estimativa SIMULADA, com lógica documentada (docs/BASE_CONHECIMENTO_MIZA.md):
   * - por noite, o preço «desde» publicado na página inicial do hotel;
   * - em época alta (1/6–30/9), sextas e sábados e Natal/Ano Novo (20/12–3/1, aproximação),
   *   o mínimo publicado para essas épocas nas páginas dos quartos (65 €), se for superior.
   * Carnaval, Páscoa e feriados não são modelados. Não é uma tarifa.
   */
  function nightBand(iso) {
    const dow = parseISO(iso).getUTCDay();
    const m = Number(iso.slice(5, 7));
    const md = iso.slice(5);
    return (m >= 6 && m <= 9) || dow === 5 || dow === 6 || md >= "12-20" || md <= "01-03" ? "alta" : "base";
  }
  function nightPrice(room, iso) {
    return nightBand(iso) === "alta" ? Math.max(room.priceFrom, SIM_RULES.highSeasonMin) : room.priceFrom;
  }
  function breakdownOf(room, nightsList) {
    const groups = new Map();
    for (const d of nightsList) {
      const band = nightBand(d), price = nightPrice(room, d), k = `${band}:${price}`;
      const g = groups.get(k) || { band, price, nights: 0 };
      g.nights++; groups.set(k, g);
    }
    return [...groups.values()];
  }

  function roomFreeOn(room, iso) {
    const md = iso.slice(5);
    if (SIM_RULES.fullyBooked.some((p) => md >= p.fromMD || md <= p.toMD)) return false;
    return hash(room.id + iso) % 100 >= 18; // ~82% das noites livres (determinístico)
  }

  /** Disponibilidade simulada para uma estadia e ocupação. */
  function searchAvailability({ checkin, checkout, adults, children = 0 }) {
    maybeFail("reservas");
    const v = validateStay(checkin, checkout);
    if (!v.ok) return { ok: false, ...v };
    const guests = adults + children;
    const nightsList = Array.from({ length: v.nights }, (_, i) => addDays(checkin, i));
    const options = [];
    const unavailable = [];
    for (const room of rooms) {
      if (guests > room.simCapacity) { unavailable.push({ id: room.id, reason: "capacity" }); continue; }
      if (!nightsList.every((d) => roomFreeOn(room, d))) { unavailable.push({ id: room.id, reason: "booked" }); continue; }
      const total = nightsList.reduce((s, d) => s + nightPrice(room, d), 0);
      options.push({ roomId: room.id, nights: v.nights, total, perNight: Math.round(total / v.nights), breakdown: breakdownOf(room, nightsList), simulated: true });
    }
    // alternativas: deslocar a estadia até 7 dias
    let alternatives = [];
    if (!options.length && guests <= Math.max(...rooms.map((r) => r.simCapacity))) {
      for (let shift = 1; shift <= 14 && alternatives.length < 2; shift++) {
        for (const dir of [1, -1]) {
          const ci = addDays(checkin, shift * dir);
          if (ci < today()) continue;
          const co = addDays(ci, v.nights);
          const nl = Array.from({ length: v.nights }, (_, i) => addDays(ci, i));
          if (rooms.some((r) => guests <= r.simCapacity && nl.every((d) => roomFreeOn(r, d)))) {
            if (!alternatives.some((a) => a.checkin === ci)) alternatives.push({ checkin: ci, checkout: co });
            if (alternatives.length >= 2) break;
          }
        }
      }
    }
    const maxCap = Math.max(...rooms.map((r) => r.simCapacity));
    return { ok: true, nights: v.nights, options, unavailable, alternatives, exceedsCapacity: guests > maxCap };
  }

  function newRef(prefix) {
    const existing = new Set(allRequests().flatMap((r) => [r.ref, ...r.changes.map((c) => c.ref)]));
    let ref;
    let n = 0;
    do {
      const num = String(1000 + ((hash(String(Date.now()) + Math.random() + n++) % 9000))).padStart(4, "0");
      ref = `${prefix}-${today().slice(0, 4)}-${num}`;
    } while (existing.has(ref));
    return ref;
  }

  /** Regista um PEDIDO de reserva simulado. Nunca confirma reservas. */
  function submitBookingRequest(req) {
    maybeFail("crm");
    const v = validateStay(req.checkin, req.checkout);
    if (!v.ok) return { ok: false, code: v.code };
    if (!isDemoEmail(req.email)) return { ok: false, code: "email_domain" };
    if (!rooms.some((r) => r.id === req.roomId)) return { ok: false, code: "room" };
    const rec = { ref: newRef("MZ"), email: req.email.toLowerCase(), alias: req.alias, checkin: req.checkin, checkout: req.checkout,
      adults: req.adults, children: req.children || 0, roomId: req.roomId, notes: req.notes || "", total: req.total,
      status: "submetido", createdAt: today(), changes: [] };
    saveUserRequests([...loadUserRequests(), rec]);
    return { ok: true, record: rec };
  }

  /** Autenticação simulada: referência + email associado. Resposta genérica (não revela se a referência existe). */
  function authenticate(ref, email) {
    maybeFail("autenticacao");
    const r = allRequests().find((x) => x.ref === String(ref || "").toUpperCase().trim());
    if (!r || r.email !== String(email || "").toLowerCase().trim()) return { ok: false };
    return { ok: true, token: "sess-" + hash(r.ref + r.email + Date.now()), ref: r.ref };
  }

  /** Só devolve o pedido se a sessão autenticada for titular dessa referência. */
  function getRequest(session, ref) {
    if (!session || !session.ref || session.ref !== ref) return { ok: false, code: "forbidden" };
    const r = allRequests().find((x) => x.ref === ref);
    if (!r) return { ok: false, code: "not_found" };
    const { email, ...safe } = r; // o email não é devolvido à conversa
    return { ok: true, record: { ...safe, emailMasked: maskEmail(email) } };
  }

  /** Regista uma SOLICITAÇÃO de alteração. Não altera o pedido original. */
  function submitChangeRequest(session, ref, change) {
    maybeFail("crm");
    if (!session || session.ref !== ref) return { ok: false, code: "forbidden" };
    if (change.type === "datas") {
      const v = validateStay(change.checkin, change.checkout);
      if (!v.ok) return { ok: false, code: v.code };
    }
    const sol = { ref: newRef("SOL"), type: change.type, checkin: change.checkin, checkout: change.checkout, adults: change.adults,
      children: change.children, notes: change.notes || "", status: "submetida", createdAt: today() };
    const demo = DEMO_ACCOUNTS.find((d) => d.ref === ref);
    if (demo) {
      const key = "miza.sim.changes." + ref;
      store.set(key, [...(store.get(key) || []), sol]);
    } else {
      const list = loadUserRequests();
      const r = list.find((x) => x.ref === ref);
      if (!r) return { ok: false, code: "not_found" };
      r.changes.push(sol);
      saveUserRequests(list);
    }
    return { ok: true, change: sol };
  }

  /**
   * Pedido de contacto da equipa: ticket SIMULADO, com referência, motivo, estado e data.
   * Gera também o alerta interno que uma integração real (CRM, email, atendimento) enviaria.
   * Nada sai do navegador: nenhuma mensagem é enviada e a equipa do hotel não é notificada.
   * O resumo não contém nomes, emails nem telefones (só motivo, referência e contexto).
   */
  function createHandoffTicket({ reason, reasonLabel, summary = [], requestRef = null }) {
    maybeFail("atendimento");
    const existing = new Set((store.get(KEY_TICKETS) || []).map((t) => t.ref));
    let ref, n = 0;
    do { ref = `TCK-${today().slice(0, 4)}-${String(1000 + (hash(String(Date.now()) + Math.random() + n++) % 9000))}`; } while (existing.has(ref));
    const ticket = { ref, reason, reasonLabel, status: "registado", statusLabel: "Registado em demonstração",
      createdAt: new Date().toISOString(), date: today(), requestRef, summary: [...summary], simulated: true,
      alert: { channel: "Alerta interno simulado (CRM / email de atendimento)", to: "Equipa de receção (simulação)",
        subject: `[Miza · simulação] Pedido de assistência ${ref}: ${reasonLabel}`,
        body: [`Referência do ticket: ${ref}`, ...summary, "Origem: conversa com a Miza (protótipo académico).", "Nenhum dado pessoal real foi recolhido."].join("\n"),
        delivered: false } };
    store.set(KEY_TICKETS, [...(store.get(KEY_TICKETS) || []), ticket]);
    return { ok: true, ticket };
  }

  function setFailNext(system = true) { store.set(KEY_FAIL, system); }
  function clearFail() { store.del(KEY_FAIL); }
  function clearSessionData() {
    store.del(KEY_REQ); store.del(KEY_FAIL); store.del(KEY_TICKETS);
    for (const d of DEMO_ACCOUNTS) store.del("miza.sim.changes." + d.ref);
  }

  return { validateStay, searchAvailability, submitBookingRequest, authenticate, getRequest, submitChangeRequest, createHandoffTicket, setFailNext, clearFail, clearSessionData };
}

export function isDemoEmail(email) {
  return new RegExp(`^[a-z0-9._-]{1,40}@${DEMO_EMAIL_DOMAIN.replace(".", "\\.")}$`, "i").test(String(email || "").trim());
}

export function maskEmail(email) {
  const [u, d] = String(email).split("@");
  return `${u.slice(0, 2)}***@${d}`;
}
