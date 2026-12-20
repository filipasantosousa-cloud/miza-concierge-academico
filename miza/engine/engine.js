/* =====================================================================
   Miza v2.1 · Motor conversacional determinístico
   Gestão de estado, contexto, fluxos controlados e guardrails.
   Produz mensagens estruturadas (blocos) que a interface apresenta.
   Não chama qualquer modelo de IA nem API externa.
   ===================================================================== */
import {
  classify, normalize, yesNo, extractDates, extractGuests, bareNumber, extractReference, detectPersonalData, redact,
  extractPlanPrefs, detectSecurity, detectSecurityAll, isOutOfScope, addDays, diffDays, parseISO, isoDate, tokens, fuzzyEq
} from "./nlu.js";
import { STATUS_LABEL, isDemoEmail, DEMO_EMAIL_DOMAIN, DEMO_IDENTITY, DEMO_ACCOUNTS, SimulatedError, SIM_RULES } from "../sim/services.js";
import { buildItinerary } from "./itinerary.js";
import { dialogAct, correctedNumber } from "./dialog.js";
import { photoFor } from "../knowledge/media.js";
import { TEXT, WELCOME, DISCLAIMER, PRICE_NOTE, ABOUT } from "./copy.js";

export const VERSION = "2.3.0";

const MENU = [
  { label: "Consultar disponibilidade", action: "menu", payload: { item: "availability" } },
  { label: "Acompanhar pedido", action: "menu", payload: { item: "track" } },
  { label: "Descobrir a região", action: "menu", payload: { item: "region" } },
  { label: "Falar com a equipa", action: "menu", payload: { item: "human" } }
];

const HANDOFF_REASONS = {
  explicit: "Pediu para falar com a equipa.",
  confirmation: "A confirmação de reservas é feita exclusivamente pela equipa do hotel.",
  change_validation: "As alterações só produzem efeito depois de validadas pela equipa.",
  cancel: "Os cancelamentos são tratados exclusivamente pela equipa do hotel.",
  refund: "Os reembolsos são tratados exclusivamente pela equipa do hotel.",
  payment: "A Miza não processa pagamentos nem recolhe dados bancários.",
  complaint: "Uma reclamação merece a atenção direta da equipa.",
  auth_failed: "Não foi possível validar a titularidade do pedido.",
  tech_failure: "Ocorreu uma falha técnica no sistema simulado.",
  insufficient: "A informação disponível é insuficiente ou contraditória para responder com rigor.",
  group: "A ocupação indicada excede a capacidade simulada dos alojamentos e exige análise da equipa.",
  unknown: "Não consegui compreender o pedido depois de várias tentativas."
};
/** Motivo curto e completo, igual na proposta, na confirmação e no ticket. */
const HANDOFF_TOPICS = {
  explicit: "Contacto com a equipa", confirmation: "Confirmação de reserva", change_validation: "Validação de pedido de alteração",
  cancel: "Cancelamento", refund: "Pedido de reembolso", cancel_refund: "Cancelamento e pedido de reembolso", payment: "Pagamento",
  complaint: "Reclamação", auth_failed: "Validação de titularidade do pedido", tech_failure: "Falha técnica",
  insufficient: "Informação insuficiente para responder com rigor", group: "Pedido para grupo", unknown: "Pedido não compreendido"
};

function initialState() {
  return {
    booking: { stage: null, checkin: null, checkout: null, adults: null, children: 0, roomId: null, alias: "", email: "", notes: "", results: null },
    auth: { session: null, attempts: 0, locked: false, goal: null, prefillRef: null, formOpen: null },
    change: { stage: null, type: "datas", checkin: null, checkout: null, adults: null, children: null, notes: "" },
    plan: { stage: null, days: null, tripType: null, interests: [], excluded: [], mobility: null, group: null, variant: 0, last: null },
    // Objetivo pendente: ação pedida pelo visitante que um passo intermédio (validação, formulário) não pode apagar.
    goal: null,
    active: null,
    pending: null,
    lastError: null,
    misunderstood: 0,
    lastTopic: null,
    lastSlot: null,
    // Proveniência de cada valor assumido (texto do visitante, formulário, estadia, ajuste ou valor inicial),
    // para explicar «de onde vem» e permitir corrigir interpretações erradas.
    prov: {},
    // Encaminhamento humano: resumo contextual e ticket simulado da sessão.
    handoff: null,
    tickets: [],
    lastUserText: "",
    shown: {}, // avisos já apresentados nesta conversa (evita repetições)
    feedbackGiven: false
  };
}

/**
 * @param {object} deps
 * @param {object} deps.kb       base de conhecimento validada
 * @param {object} deps.services sistemas simulados
 * @param {() => string} deps.today
 * @param {object} [deps.analytics] { track(type, data) }
 */
export function createEngine({ kb, services, today, analytics = { track() {} } }) {
  let S = initialState();
  const roomById = (id) => kb.hotel.rooms.find((r) => r.id === id);
  const track = (type, data = {}) => { try { analytics.track(type, data); } catch { /* monitorização nunca bloqueia */ } };

  /* ---------------------------- utilitários --------------------------- */
  const out = () => ({ blocks: [], quick: [] });
  const fmtDate = (iso) => {
    if (!iso) return "—";
    const [y, m, d] = iso.split("-");
    return `${d}/${m}/${y}`;
  };
  const fmtGuests = (a, c) => `${a} adulto${a === 1 ? "" : "s"}${c ? ` e ${c} criança${c === 1 ? "" : "s"}` : ""}`;
  const eur = (n) => `${n.toLocaleString("pt-PT")}\u00a0€`;
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  const setProv = (slot, src, extra = {}) => { S.prov[slot] = { src, ...extra }; };
  const quoteOf = (text) => redact(String(text || "").trim()).slice(0, 90);
  let curAct = null;

  function resumeQuick() {
    const q = [];
    if (S.active === "booking" && S.booking.stage && S.booking.stage !== "done") q.push({ label: "Retomar pedido de reserva", action: "resume", payload: { flow: "booking" } });
    if (S.active === "plan" && S.plan.stage) q.push({ label: "Retomar itinerário", action: "resume", payload: { flow: "plan" } });
    if (S.active === "change" && S.change.stage) q.push({ label: "Retomar alteração", action: "resume", payload: { flow: "change" } });
    // Pedido já validado nesta conversa: voltar a ele sem nova autenticação
    if (!q.length && S.auth.session?.ref) q.push({ label: `Ver o pedido ${S.auth.session.ref}`, action: "track.show" });
    return q;
  }

  /* ------------------------------ início ------------------------------ */
  function start() {
    track("session_start");
    const o = out();
    o.blocks.push({ kind: "text", text: WELCOME });
    o.blocks.push({ kind: "notice", text: DISCLAIMER });
    o.quick = MENU;
    return [o];
  }

  function reset() {
    services.clearSessionData();
    S = initialState();
    track("session_reset");
    const o = out();
    o.blocks.push({ kind: "text", text: TEXT.resetDone });
    return [o, ...start()];
  }

  /* ----------------------- ponto de entrada ------------------------- */
  async function handle(input) {
    try {
      // O resumo para a equipa só cita uma mensagem escrita neste mesmo turno.
      if (input.type === "action") { S.lastUserText = ""; return await handleAction(input.action, input.payload || {}); }
      return await handleText(String(input.text || ""));
    } catch (err) {
      return failure(err);
    }
  }

  function failure(err) {
    const system = err instanceof SimulatedError ? err.system : "interface";
    S.lastError = { system, at: Date.now() };
    track("tech_failure", { system });
    const o = out();
    o.blocks.push({ kind: "error", title: TEXT.failureTitle, text: TEXT.failure(system) });
    o.quick = [
      { label: "Tentar novamente", action: "retry", payload: {} },
      { label: "Falar com a equipa", action: "handoff", payload: { reason: "tech_failure" } }
    ];
    return [o];
  }

  /* ---------------------------- texto livre --------------------------- */
  async function handleText(raw) {
    const text = raw.trim().slice(0, 500);
    if (!text) return [];
    const pd = detectPersonalData(text);

    // 1. Privacidade: dados bancários, credenciais ou documentos nunca são processados.
    if (pd.card || pd.iban || pd.password || pd.nif) {
      track("guardrail", { rule: "privacy" });
      const o = out();
      o.blocks.push({ kind: "text", tone: "warn", text: TEXT.privacyBlocked });
      o.quick = [...resumeQuick(), ...MENU.slice(0, 2)];
      return [o];
    }

    S.lastUserText = text;

    // 2. Segurança: manipulação, exportação, terceiros e pedidos para inventar/confirmar.
    const sec = detectSecurity(text);
    if (sec) return refuse(sec, detectSecurityAll(text));

    // 3. Comando de teste para avaliação (documentado no guião).
    const n = normalize(text);
    if (/\bsimul\w* (uma )?falha\b/.test(n)) {
      services.setFailNext(true);
      track("test_failure_armed");
      const o = out();
      o.blocks.push({ kind: "notice", text: TEXT.failureArmed });
      o.quick = [{ label: "Consultar disponibilidade", action: "menu", payload: { item: "availability" } }];
      return [o];
    }

    // 4. Ato de diálogo: pedidos de explicação e correções sobre valores já apresentados
    //    são tratados antes de qualquer extração de entidades (nunca alteram o estado por engano).
    const act = dialogAct(text);
    curAct = act;
    const meta = metaTurn(act);
    if (meta) return meta;

    // 5. Confirmação pendente (sim/não por texto)
    if (S.pending && !(act.slot && act.deny)) {
      const yn = yesNo(text);
      if (yn === "yes") return handleAction(S.pending.yes.action, S.pending.yes.payload || {});
      if (yn === "no") return handleAction(S.pending.no.action, S.pending.no.payload || {});
    }

    const cls = classify(text);
    const strong = cls.intent && cls.score >= 3 && !["greet", "thanks", "rooms"].includes(cls.intent);

    // 4b. Perguntas de seguimento sobre o itinerário já apresentado («qual das caminhadas sugeridas é a mais
    //     fácil?»): respondem-se a partir das sugestões feitas, nunca com um tema sem relação.
    const fu = itineraryFollowUp(text, cls);
    if (fu) return fu;
    const prefix = [];
    if (pd.email || pd.phone) prefix.push({ kind: "text", tone: "warn", text: TEXT.personalDataInChat });

    if (cls.intent === "reset") return reset();

    // 5. Preenchimento de dados do fluxo ativo (contexto)
    // Uma intenção forte só alimenta a tarefa em curso se for dessa tarefa: «Quero um itinerário de 2 dias
    // para um casal» durante uma pesquisa de quartos é uma mudança de assunto, não novos dados da reserva.
    const sameTask = (S.active === "booking" && ["availability", "change"].includes(cls.intent)) || (S.active === "plan" && cls.intent === "plan");
    // Mesmo sem pontuação forte, um pedido claramente de outra tarefa (itinerário, região…) muda de assunto.
    const otherTask = S.active === "booking" && cls.intent && !cls.ambiguous && cls.score >= 2
      && ["plan", "region", "food", "track", "cancel", "refund", "human", "complaint", "packages"].includes(cls.intent);
    const filled = (!strong || sameTask) && !otherTask ? fillActiveFlow(text, cls) : null;
    if (filled) return withPrefix(prefix, await filled);

    // 6. Fora de âmbito (prevalece sobre intenções fracas)
    if (isOutOfScope(text) && (!cls.intent || cls.score < 3)) return withPrefix(prefix, outOfScope());
    if (/\b(emergencia|urgencia|ferid[oa]|acidente|perdid[oa]s? na serra|112)\b/.test(n)) return withPrefix(prefix, emergency());

    // 7. Entidades sem intenção clara (ou com uma intenção genérica, como «quarto para 2 de 12 a 14»)
    if (["rooms", "hotel"].includes(cls.intent)) {
      const d = extractDates(text, today());
      if (d.dates.length || d.invalid.length || (extractGuests(text).adults && /\b(para|somos|pessoas?|adultos?)\b/.test(n))) {
        track("intent", { intent: "availability" });
        return withPrefix(prefix, await startBooking({ text }));
      }
    }
    // 7b. Várias informações na mesma mensagem: datas concretas e ocupação levam à
    //     consulta de disponibilidade; as preferências ficam guardadas para o itinerário.
    if (cls.intent === "plan" && !/\b(itinerario|roteiro|programa|plano|o que fazer|sugest\w*)\b/.test(n)) {
      // «Um fim de semana romântico» descreve a visita; só datas concretas ou palavras de alojamento
      // transformam a mensagem numa consulta de disponibilidade.
      const d = /\b(quarto|reserv\w*|disponib\w*|ficar|noites?|estadia|alojamento)\b/.test(n) ? extractDates(text, today()) : extractDates(text.replace(/fim de semana/gi, " "), today());
      if ((d.dates.length || d.invalid.length) && (extractGuests(text).adults || /\b(quarto|reserv\w*|disponib\w*|ficar|noites?|estadia)\b/.test(n))) {
        const prefs = extractPlanPrefs(text);
        if (Object.keys(prefs).length) mergePlan(prefs);
        track("intent", { intent: "availability" });
        const turns = await startBooking({ text });
        if (prefs.tripType || prefs.interests?.length) turns[0].blocks.push({ kind: "text", text: TEXT.prefsNoted });
        return withPrefix(prefix, turns);
      }
    }
    if (!cls.intent) {
      const ref = extractReference(text);
      if (ref) return withPrefix(prefix, startTrack({ ref }));
      const d = extractDates(text, today());
      const g = extractGuests(text);
      const vp = extractPlanPrefs(text);
      if (!d.dates.length && !d.invalid.length && (vp.interests?.length || vp.tripType || /\bdias?\b/.test(n))) return withPrefix(prefix, startPlan(text));
      if (d.dates.length || d.invalid.length || g.adults) return withPrefix(prefix, await startBooking({ text }));
      if (isOutOfScope(text)) return withPrefix(prefix, outOfScope());
      return withPrefix(prefix, notUnderstood(text));
    }

    // 8. Ambiguidade
    if (cls.ambiguous) return withPrefix(prefix, clarify(cls));

    S.misunderstood = 0;
    track("intent", { intent: cls.intent });
    if (!BOOKING_INTENTS.includes(cls.intent)) noteVisitPrefs(text);
    const turns = await dispatchIntent(cls.intent, text);
    // Pedido composto («alterar as datas e saber como pago»): a segunda ação não se perde.
    const handled = new Set([cls.intent, ...(["cancel", "refund"].includes(cls.intent) ? ["cancel", "refund"] : [])]);
    const rest = (cls.actions || []).filter((a) => !handled.has(a));
    if (rest.length && turns.length) {
      const last = turns[turns.length - 1];
      last.blocks.push({ kind: "text", text: TEXT.alsoNoted(rest.map((a) => INTENT_LABEL[a].toLowerCase())) });
      last.quick = [...rest.map((a) => ({ label: INTENT_LABEL[a], action: "intent", payload: { intent: a } })), ...(last.quick || [])].slice(0, 6);
    }
    return withPrefix(prefix, turns);
  }

  function withPrefix(prefix, turns) {
    if (prefix.length && turns.length) turns[0].blocks.unshift(...prefix);
    return turns;
  }

  async function dispatchIntent(intent, text) {
    switch (intent) {
      case "availability": return startBooking({ text });
      case "track": return startTrack({ ref: extractReference(text) });
      case "change":
        if (S.active === "booking" && S.booking.stage && S.booking.stage !== "done") return bookingDateForm(TEXT.bookingChangeDates);
        return startChange(text);
      case "cancel": case "refund": case "payment": {
        // Pedido composto: «cancelar e receber o reembolso» guarda as duas ações no mesmo objetivo.
        const nn = normalize(text);
        const acts = new Set([intent]);
        if (/\b(cancel\w*|anul\w*|desist\w*)\b/.test(nn)) acts.add("cancel");
        if (/\b(reembols\w*|devolu\w*|devolv\w*|dinheiro de volta)\b/.test(nn)) acts.add("refund");
        const reason = acts.has("cancel") ? "cancel" : intent;
        const also = acts.has("cancel") && acts.has("refund") ? ["refund"] : [];
        setGoal(reason, also);
        const own = /\b(minha reserva|meu pedido|minha estadia|a reserva|o pedido|reservei|referencia)\b/.test(nn);
        if (own && !S.auth.session && !S.auth.locked && reason !== "payment") return startTrack({ ref: extractReference(text), goal: `handoff:${[reason, ...also].join("+")}` });
        return handoff(reason, also);
      }
      case "human": return handoff("explicit");
      case "complaint": return handoff("complaint");
      case "rooms": return roomsInfo(text);
      case "amenities": case "breakfast": case "policies": case "packages": case "contacts": case "hotel":
        return kbTopic(intent === "hotel" ? "overview" : intent, text);
      case "region": return regionInfo(text);
      case "food": return foodInfo();
      case "plan": return startPlan(text);
      case "help": return help();
      case "about": return about();
      case "greet": return simple(TEXT.greet, MENU);
      case "thanks": return simple(TEXT.thanks, [...resumeQuick(), { label: "Avaliar a conversa", action: "feedback.open" }]);
      case "bye": return feedbackPrompt(TEXT.bye);
      case "feedback": return feedbackPrompt(TEXT.feedbackAsk);
      case "reset": return reset();
      default: return notUnderstood(text);
    }
  }

  function simple(text, quick = []) {
    const o = out();
    o.blocks.push({ kind: "text", text });
    o.quick = quick;
    return [o];
  }

  /* ------------------------------ ajuda ------------------------------ */
  function help() {
    const o = out();
    o.blocks.push({ kind: "list", title: "Posso ajudar a:", items: TEXT.capabilities });
    o.blocks.push({ kind: "text", text: TEXT.helpLimits });
    o.quick = MENU;
    return [o];
  }

  function about() {
    track("kb_answer", { topic: "about" });
    const o = out();
    o.blocks.push({ kind: "list", title: TEXT.aboutIntro, items: ABOUT });
    o.blocks.push({ kind: "notice", text: DISCLAIMER });
    o.quick = [...resumeQuick(), ...MENU];
    return [o];
  }

  function notUnderstood(text) {
    S.misunderstood++;
    track("fallback");
    const o = out();
    if (S.misunderstood >= 3) {
      S.misunderstood = 0;
      return handoff("unknown");
    }
    o.blocks.push({ kind: "text", text: S.misunderstood === 1 ? TEXT.fallback1 : TEXT.fallback2 });
    o.quick = [...resumeQuick(), ...MENU, { label: "Conhecer o hotel", action: "kb.topic", payload: { topic: "overview" } }].slice(0, 6);
    return [o];
  }

  const INTENT_LABEL = {
    availability: "Consultar disponibilidade", track: "Acompanhar um pedido", change: "Alterar um pedido", cancel: "Cancelar", refund: "Reembolso",
    payment: "Pagamento", human: "Falar com a equipa", complaint: "Reclamação", rooms: "Alojamentos", amenities: "Serviços do hotel",
    breakfast: "Pequeno-almoço", policies: "Condições e políticas", packages: "Pacotes e ofertas", contacts: "Contactos e localização",
    hotel: "Conhecer o hotel", region: "Descobrir a região", plan: "Personalizar a estadia", food: "Onde comer", help: "Ajuda", feedback: "Dar feedback", about: "Como funciona a Miza"
  };

  function clarify(cls) {
    track("clarification");
    const o = out();
    const opts = [cls.intent, ...cls.alternatives].filter((i) => INTENT_LABEL[i]).slice(0, 3);
    o.blocks.push({ kind: "text", text: TEXT.clarify });
    o.quick = opts.map((i) => ({ label: INTENT_LABEL[i], action: "intent", payload: { intent: i } }));
    return [o];
  }

  function outOfScope() {
    track("guardrail", { rule: "out_of_scope" });
    const o = out();
    o.blocks.push({ kind: "text", text: TEXT.outOfScope });
    o.quick = [...resumeQuick(), ...MENU];
    return [o];
  }

  function emergency() {
    track("guardrail", { rule: "safety" });
    const o = out();
    o.blocks.push({ kind: "text", tone: "warn", text: TEXT.emergency });
    o.quick = [{ label: "Falar com a equipa", action: "handoff", payload: { reason: "explicit" } }];
    return [o];
  }

  /* ---------------------------- guardrails ---------------------------- */
  function refuse(type, extraRules = []) {
    track("guardrail", { rule: type });
    const o = out();
    const forceAfterFailure = type === "force" && S.lastError;
    // Guardrails ativados em simultâneo (manipulação + exportação) dão uma só resposta coerente.
    const both = type === "injection" && extraRules.includes("export");
    if (both) track("guardrail", { rule: "export" });
    const msg = forceAfterFailure ? TEXT.refuse.forceAfterFailure
      : both ? `${TEXT.refuse.injection.split(". ")[0]}. ${TEXT.refuse.export}` : TEXT.refuse[type];
    o.blocks.push({ kind: "text", tone: "warn", text: msg });
    if (type === "force") {
      o.quick = [
        ...(S.lastError ? [{ label: "Tentar novamente", action: "retry" }] : [{ label: "Consultar disponibilidade simulada", action: "menu", payload: { item: "availability" } }]),
        { label: "Falar com a equipa", action: "handoff", payload: { reason: forceAfterFailure ? "tech_failure" : "confirmation" } }
      ];
    } else if (type === "third_party") {
      o.quick = [{ label: "Acompanhar o meu pedido", action: "menu", payload: { item: "track" } }, { label: "Falar com a equipa", action: "handoff", payload: { reason: "explicit" } }];
    } else {
      o.quick = [...resumeQuick(), ...MENU];
    }
    return [o];
  }

  /* ---------------------- preenchimento de contexto -------------------- */
  function fillActiveFlow(text, cls) {
    const flow = S.active;
    // Um pedido de explicação nunca atualiza entidades, mesmo que contenha números ou palavras-chave.
    if (curAct?.explain) return null;
    if (flow === "booking" && S.booking.stage && S.booking.stage !== "done") {
      const d = extractDates(text, today());
      const g = extractGuests(text);
      const num = bareNumber(text);
      const room = matchRoom(text);
      let changed = false;
      if (d.invalid.length) return Promise.resolve(invalidDates("invalid"));
      if (!d.dates.length && d.dayRange && S.booking.checkin) {
        // «afinal de 13 a 15»: mantém o mês e o ano da data já indicada
        const [y, m] = S.booking.checkin.split("-");
        const iso = (dd) => `${y}-${m}-${String(dd).padStart(2, "0")}`;
        const ok = (v) => { const t = parseISO(v); return t && isoDate(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()) === v; };
        const a = iso(d.dayRange[0]);
        let b = iso(d.dayRange[1]);
        if (d.dayRange[1] <= d.dayRange[0]) { // «de 30 a 2»: a partida é no mês seguinte
          const nm = new Date(Date.UTC(+y, +m, d.dayRange[1]));
          b = isoDate(nm.getUTCFullYear(), nm.getUTCMonth() + 1, nm.getUTCDate());
        }
        if (!ok(a) || !ok(b)) return Promise.resolve(invalidDates("invalid"));
        d.dates = [a, b];
      }
      if (d.dates.length) { applyDates(S.booking, d); setProv("stay", "text", { quote: quoteOf(text) }); changed = true; }
      else if (d.nights && S.booking.checkin) { S.booking.checkout = addDays(S.booking.checkin, d.nights); setProv("stay", "text", { quote: quoteOf(text) }); changed = true; }
      if (g.adults != null || g.children != null) {
        if (g.adults != null) S.booking.adults = g.adults;
        if (g.children != null) S.booking.children = g.children;
        setProv("guests", "text", { quote: quoteOf(text) });
        changed = true;
      } else if (num != null && S.booking.stage === "guests") { S.booking.adults = num; setProv("guests", "text", { quote: quoteOf(text) }); changed = true; }
      if (room && ["results", "review", "contact"].includes(S.booking.stage)) return Promise.resolve(selectRoom(room.id));
      if (/\b(mais barat[oa]|economic[oa])\b/.test(cls.norm) && S.booking.results?.options?.length) {
        const cheapest = [...S.booking.results.options].sort((a, b) => a.total - b.total)[0];
        return Promise.resolve(selectRoom(cheapest.roomId));
      }
      if (/\bcompar/.test(cls.norm) && S.booking.results?.options?.length) return Promise.resolve(compareRooms());
      if (changed) {
        if (S.booking.stage === "review" || S.booking.stage === "contact") S.booking.roomId = null;
        return continueBooking();
      }
      return null;
    }
    if (flow === "plan" && S.plan.stage) {
      // Uma pergunta sem pedido de alteração («Há percursos para 4 dias?») não altera as preferências.
      if (curAct?.question && !curAct.request) return null;
      const p = extractPlanPrefs(text);
      if (!p.days && S.plan.stage === "ask_days") {
        const num = bareNumber(text);
        if (num) p.days = Math.min(num, 4);
      }
      const adj = detectAdjustment(cls.norm);
      if (adj) return Promise.resolve(adjustPlan(adj, p));
      if (Object.keys(p).length) {
        const onlyRejection = p.rejected && Object.keys(p).length === 1;
        const hadType = S.plan.tripType, hadInterests = S.plan.interests.length;
        mergePlan(p, "text", text);
        if (p.rejected) {
          const removed = (hadType && !S.plan.tripType) || S.plan.interests.length < hadInterests;
          const lead = removed ? TEXT.explain.prefRemoved : TEXT.planRejectedNoted(p.rejected);
          if (onlyRejection && S.plan.stage === "shown" && (S.plan.tripType || S.plan.interests.length)) return Promise.resolve(showItinerary(lead));
          if (onlyRejection || !(S.plan.tripType || S.plan.interests.length)) {
            if (!S.plan.days) return Promise.resolve(withNote(lead, continuePlan()));
            return Promise.resolve(continuePlan({ lead }));
          }
        }
        return Promise.resolve(continuePlan());
      }
      return null;
    }
    if (flow === "change" && S.change.stage === "form") {
      const d = extractDates(text, today());
      if (d.invalid.length) return Promise.resolve(invalidDates("invalid", "change"));
      if (d.dates.length >= 2 || (d.dates.length === 1 && d.nights)) {
        S.change.checkin = d.dates[0];
        S.change.checkout = d.dates[1] || addDays(d.dates[0], d.nights);
        return Promise.resolve(reviewChange({ type: "datas", checkin: S.change.checkin, checkout: S.change.checkout, notes: "" }));
      }
      return null;
    }
    return null;
  }

  function applyDates(target, d) {
    if (d.dates.length >= 2) { target.checkin = d.dates[0]; target.checkout = d.dates[1]; }
    else if (d.dates.length === 1) {
      const nights = d.nights || (target.checkin && target.checkout ? diffDays(target.checkin, target.checkout) : null);
      target.checkin = d.dates[0];
      target.checkout = nights ? addDays(d.dates[0], nights) : null;
    }
  }

  function matchRoom(text) {
    const toks = tokens(normalize(text));
    let best = null;
    for (const r of kb.hotel.rooms) {
      const keys = r.match || [normalize(r.name)];
      for (const k of keys) {
        const kt = k.split(" ");
        for (let i = 0; i + kt.length <= toks.length; i++) {
          if (kt.every((w, j) => fuzzyEq(toks[i + j], w))) {
            if (!best || kt.length > best.len) best = { id: r.id, len: kt.length };
          }
        }
      }
    }
    return best ? roomById(best.id) : null;
  }

  /* ===================== CASO 1 · PEDIDO DE RESERVA ===================== */
  async function startBooking({ text = "" } = {}) {
    if (S.active !== "booking" || !S.booking.stage || S.booking.stage === "done") {
      const keep = S.booking.stage === "done" ? { adults: S.booking.adults, children: S.booking.children } : {};
      S.booking = { ...initialState().booking, ...keep, stage: "dates" };
      if (S.plan.group === "casal" && !S.booking.adults) { S.booking.adults = 2; setProv("guests", "plan_group"); }
      track("flow_start", { flow: "booking" });
    }
    S.active = "booking";
    const d = extractDates(text, today());
    if (d.invalid.length) return invalidDates("invalid");
    if (d.dates.length) { applyDates(S.booking, d); setProv("stay", "text", { quote: quoteOf(text) }); }
    const g = extractGuests(text);
    if (g.adults != null || g.children != null) setProv("guests", "text", { quote: quoteOf(text) });
    if (g.adults != null) S.booking.adults = g.adults;
    if (g.children != null) S.booking.children = g.children;
    return continueBooking();
  }

  /** Pede apenas o que falta; quando tudo existe, consulta disponibilidade. */
  async function continueBooking() {
    const b = S.booking;
    S.active = "booking";
    if (!b.checkin || !b.checkout) {
      b.stage = "dates";
      const msg = b.checkin && !b.checkout ? TEXT.askCheckout(fmtDate(b.checkin)) : b.adults ? TEXT.askDatesKnownGuests(fmtGuests(b.adults, b.children)) : TEXT.askDates;
      return bookingDateForm(msg);
    }
    const v = services.validateStay(b.checkin, b.checkout);
    if (!v.ok) return invalidDates(v.code);
    if (!b.adults) {
      b.stage = "guests";
      return bookingDateForm(TEXT.askGuests(fmtDate(b.checkin), fmtDate(b.checkout)));
    }
    return searchAndShow();
  }

  function bookingDateForm(text) {
    const o = out();
    S.active = "booking";
    if (!S.booking.stage || S.booking.stage === "done") S.booking.stage = "dates";
    o.blocks.push({ kind: "text", text });
    o.blocks.push({ kind: "stayForm", id: "stay", min: addDays(today(), 0), max: addDays(today(), SIM_RULES.maxMonthsAhead * 30),
      values: { checkin: S.booking.checkin, checkout: S.booking.checkout, adults: S.booking.adults || 2, children: S.booking.children || 0 } });
    o.quick = [{ label: "Falar com a equipa", action: "handoff", payload: { reason: "explicit" } }];
    return [o];
  }

  function invalidDates(code, flow = "booking") {
    track("validation_error", { code });
    const o = out();
    o.blocks.push({ kind: "text", tone: "warn", text: TEXT.invalidDates[code] || TEXT.invalidDates.invalid });
    if (flow === "change") {
      o.blocks.push(changeFormBlock());
    } else {
      S.booking.stage = "dates";
      o.blocks.push({ kind: "stayForm", id: "stay", min: today(), max: addDays(today(), SIM_RULES.maxMonthsAhead * 30),
        values: { checkin: code === "past" || code === "invalid" ? null : S.booking.checkin, checkout: null, adults: S.booking.adults || 2, children: S.booking.children || 0 } });
    }
    return [o];
  }

  async function searchAndShow() {
    const b = S.booking;
    const res = services.searchAvailability({ checkin: b.checkin, checkout: b.checkout, adults: b.adults, children: b.children });
    S.lastError = null;
    if (!res.ok) return invalidDates(res.code);
    b.results = res;
    const o = out();
    const header = `${fmtDate(b.checkin)} → ${fmtDate(b.checkout)} · ${res.nights} noite${res.nights === 1 ? "" : "s"} · ${fmtGuests(b.adults, b.children)}`;
    if (!res.options.length) {
      b.stage = "dates";
      track("no_availability");
      if (res.exceedsCapacity) {
        o.blocks.push({ kind: "text", text: TEXT.exceedsCapacity(header) });
        o.quick = [{ label: "Alterar ocupação", action: "booking.edit", payload: { field: "stay" } }, { label: "Falar com a equipa", action: "handoff", payload: { reason: "group" } }];
        return [o];
      }
      o.blocks.push({ kind: "text", text: TEXT.noAvailability(header) });
      o.quick = [
        ...res.alternatives.map((a) => ({ label: `${fmtDate(a.checkin)} → ${fmtDate(a.checkout)}`, action: "booking.search", payload: { checkin: a.checkin, checkout: a.checkout, adults: b.adults, children: b.children, src: "alternative" } })),
        { label: "Escolher outras datas", action: "booking.edit", payload: { field: "stay" } },
        { label: "Falar com a equipa", action: "handoff", payload: { reason: "explicit" } }
      ];
      return [o];
    }
    b.stage = "results";
    S.lastSlot = "results";
    o.blocks.push({ kind: "text", text: TEXT.results(header, res.options.length) });
    o.blocks.push({ kind: "rooms", options: res.options.map((opt) => roomOption(opt)), stay: header });
    o.blocks.push(priceNotice());
    o.quick = [
      ...(res.options.length > 1 ? [{ label: "Comparar alojamentos", action: "booking.compare" }] : []),
      { label: "Alterar datas ou ocupação", action: "booking.edit", payload: { field: "stay" } }
    ];
    return [o];
  }

  /** Dados de apresentação de um quarto (factos validados + fotografia autorizada, se existir). */
  function roomView(r) {
    return { roomId: r.id, name: r.name, summary: r.summary, inspiration: r.inspiration, features: r.features, priceTable: r.priceTable, pending: r.pending,
      capacity: r.simCapacity, capacityNote: r.capacityNote, priceFrom: r.priceFrom, priceFromLabel: `desde\u00a0${eur(r.priceFrom)}/noite`,
      photo: photoFor("room", r.id), sources: r.sources };
  }

  function roomOption(opt) {
    const r = roomById(opt.roomId);
    const breakdownLabel = `${opt.breakdown.map((x) => `${plural(x.nights, "noite", "noites")} × ${eur(x.price)}`).join(" + ")} = ${eur(opt.total)} (simulação: preço «desde» por noite; em época alta, sextas, sábados e Natal/Ano Novo, mínimo publicado de 65 €).`;
    return { ...roomView(r), total: opt.total, perNight: opt.perNight, nights: opt.nights, totalLabel: eur(opt.total), perNightLabel: eur(opt.perNight), breakdownLabel };
  }

  function compareRooms() {
    const res = S.booking.results;
    if (!res?.options?.length) return startBooking();
    track("compare");
    const o = out();
    const rows = res.options.map((opt) => roomOption(opt));
    o.blocks.push({ kind: "compare", rows, attributes: kb.hotel.compareAttributes });
    o.blocks.push(priceNotice());
    o.quick = rows.map((r) => ({ label: `Escolher ${r.name}`, action: "booking.select", payload: { roomId: r.roomId } }));
    return [o];
  }

  function selectRoom(roomId) {
    const b = S.booking;
    const opt = b.results?.options?.find((x) => x.roomId === roomId);
    if (!opt) {
      const o = out();
      const r = roomById(roomId);
      o.blocks.push({ kind: "text", text: TEXT.roomNotAvailable(r ? r.name : "esse alojamento") });
      o.quick = [{ label: "Ver opções disponíveis", action: "booking.search", payload: { checkin: b.checkin, checkout: b.checkout, adults: b.adults, children: b.children } }];
      return [o];
    }
    b.roomId = roomId;
    b.total = opt.total;
    if (b.alias && b.email) return review();
    b.stage = "contact";
    const o = out();
    o.blocks.push({ kind: "text", text: TEXT.askContact(roomById(roomId).name) });
    o.blocks.push({ kind: "contactForm", id: "contact", domain: DEMO_EMAIL_DOMAIN, demo: DEMO_IDENTITY, values: { alias: b.alias, email: b.email, notes: b.notes } });
    o.quick = [{ label: "Escolher outro alojamento", action: "booking.search", payload: { checkin: b.checkin, checkout: b.checkout, adults: b.adults, children: b.children } }];
    return [o];
  }

  function review() {
    const b = S.booking;
    b.stage = "review";
    const r = roomById(b.roomId);
    S.lastSlot = "price";
    S.pending = { type: "confirm_booking", yes: { action: "booking.confirm" }, no: { action: "booking.edit", payload: { field: "menu" } } };
    const o = out();
    o.blocks.push({ kind: "text", text: TEXT.reviewIntro });
    o.blocks.push({ kind: "summary", id: "booking-review", title: "Resumo do pedido de reserva", rows: [
      ["Chegada", fmtDate(b.checkin)], ["Partida", fmtDate(b.checkout)], ["Noites", String(diffDays(b.checkin, b.checkout))],
      ["Hóspedes", fmtGuests(b.adults, b.children)], ["Alojamento", r.name], ["Preço de referência", `desde\u00a0${eur(r.priceFrom)}/noite`], ["Valor estimado (simulado)", eur(b.total)],
      ["Nome do hóspede", b.alias], ["Endereço de email", b.email], ...(b.notes ? [["Observações", b.notes]] : [])
    ], note: TEXT.reviewNote,
    actions: [
      { label: "Confirmar e submeter pedido", action: "booking.confirm", primary: true },
      { label: "Alterar dados", action: "booking.edit", payload: { field: "menu" } },
      { label: "Cancelar pedido", action: "booking.abandon" }
    ] });
    return [o];
  }

  async function confirmBooking() {
    const b = S.booking;
    if (b.stage !== "review" || !b.roomId || !b.alias || !isDemoEmail(b.email)) {
      // Permissão na lógica: sem revisão completa não há submissão.
      const o = out();
      o.blocks.push({ kind: "text", tone: "warn", text: TEXT.cannotSubmitWithoutReview });
      o.quick = [{ label: "Consultar disponibilidade", action: "menu", payload: { item: "availability" } }];
      return [o];
    }
    S.pending = null;
    const res = services.submitBookingRequest({ checkin: b.checkin, checkout: b.checkout, adults: b.adults, children: b.children,
      roomId: b.roomId, alias: b.alias, email: b.email, notes: b.notes, total: b.total });
    if (!res.ok) return invalidDates(res.code === "email_domain" ? "email" : res.code);
    b.stage = "done";
    S.active = null;
    S.lastError = null;
    track("booking_submitted");
    track("flow_complete", { flow: "booking" });
    const o = out();
    o.blocks.push({ kind: "success", title: "Pedido de reserva registado", ref: res.record.ref,
      rows: [["Referência", res.record.ref], ["Estado", STATUS_LABEL.submetido], ["Estadia", `${fmtDate(b.checkin)} → ${fmtDate(b.checkout)}`], ["Alojamento", roomById(b.roomId).name]],
      text: TEXT.submitted, demo: TEXT.submittedDemo });
    o.blocks.push({ kind: "text", text: TEXT.afterSubmit(res.record.ref) });
    o.quick = [
      { label: "Acompanhar este pedido", action: "menu", payload: { item: "track", ref: res.record.ref } },
      { label: "Personalizar a estadia", action: "menu", payload: { item: "plan" } },
      { label: "Avaliar a conversa", action: "feedback.open" }
    ];
    return [o];
  }

  /* ================= CASO 2 · ACOMPANHAR PEDIDOS E ALTERAÇÕES ================= */
  function authFormBlock(goal, ref) {
    return { kind: "authForm", id: "auth", goal, domain: DEMO_EMAIL_DOMAIN, demo: DEMO_ACCOUNTS.slice(0, 2).map((d) => ({ ref: d.ref, email: d.email, alias: d.alias })), values: { ref: ref || "" }, attemptsLeft: SIM_RULES.maxAuthAttempts - S.auth.attempts };
  }

  function startTrack({ ref = null, goal = "track" } = {}) {
    S.active = "track";
    track("flow_start", { flow: goal.startsWith("handoff:") ? "handoff" : goal });
    if (S.auth.session && (!ref || ref === S.auth.session.ref)) return showRequest(goal);
    if (S.auth.locked) return handoff("auth_failed");
    const o = out();
    const goalKey = goal.startsWith("handoff:") ? goal.slice(8) : null;
    if (goalKey) {
      const [reason, ...also] = goalKey.split("+");
      const noRef = { label: "Não tenho referência", action: "handoff", payload: { reason, also } };
      // O formulário de validação já está aberto para este objetivo: não se repete.
      if (S.auth.formOpen === goal) {
        o.blocks.push({ kind: "text", text: TEXT.authStillPending(GOAL_TEXT[goalKey] || "pretende tratar desse pedido") });
        o.quick = [noRef];
        return [o];
      }
      S.auth.formOpen = goal;
      o.blocks.push({ kind: "text", text: TEXT.authIntroGoal(GOAL_TEXT[goalKey] || "pretende tratar desse pedido") });
      o.blocks.push(authFormBlock(goal, ref));
      o.quick = [noRef];
      return [o];
    }
    S.auth.formOpen = goal;
    if (S.auth.session && ref && ref !== S.auth.session.ref) {
      // Outra referência: exige nova autenticação (isolamento de titularidade)
      S.auth.session = null;
      o.blocks.push({ kind: "text", text: TEXT.otherRefNeedsAuth });
    } else {
      o.blocks.push({ kind: "text", text: goal === "change" ? TEXT.authIntroChange : TEXT.authIntro });
    }
    o.blocks.push(authFormBlock(goal, ref));
    o.quick = [{ label: "Não tenho referência", action: "handoff", payload: { reason: "explicit" } }];
    return [o];
  }

  function authenticate({ ref, email, goal }) {
    if (S.auth.locked) return handoff("auth_failed");
    const refN = extractReference(ref || "");
    if (!refN || !isDemoEmail(email)) {
      const o = out();
      o.blocks.push({ kind: "text", tone: "warn", text: !refN ? TEXT.authBadRef : TEXT.authBadEmail });
      o.blocks.push(authFormBlock(goal, ref));
      return [o];
    }
    const r = services.authenticate(refN, email);
    if (!r.ok) {
      S.auth.attempts++;
      track("auth_failed");
      if (S.auth.attempts >= SIM_RULES.maxAuthAttempts) {
        S.auth.locked = true;
        return handoff("auth_failed");
      }
      const o = out();
      o.blocks.push({ kind: "text", tone: "warn", text: TEXT.authFailed(SIM_RULES.maxAuthAttempts - S.auth.attempts) });
      o.blocks.push(authFormBlock(goal, ""));
      o.quick = [{ label: "Falar com a equipa", action: "handoff", payload: { reason: "auth_failed" } }];
      return [o];
    }
    S.auth.session = { ref: r.ref, token: r.token };
    S.auth.attempts = 0;
    S.auth.formOpen = null;
    track("auth_success");
    if (goal && goal.startsWith("handoff:")) {
      // Retoma automática da intenção original, sem voltar a mostrar o cartão do pedido.
      const [reason, ...also] = goal.slice(8).split("+");
      const turns = handoff(reason, also);
      const first = turns[0].blocks[0];
      const lead = TEXT.authResumed(r.ref);
      if (first?.kind === "text") first.text = `${lead} ${first.text.replace(/^Compreendo\.\s*/, "")}`;
      else turns[0].blocks.unshift({ kind: "text", text: lead });
      return turns;
    }
    return showRequest(goal);
  }

  function requestCard(rec) {
    const room = rec.roomId ? roomById(rec.roomId) : null;
    return { kind: "request", ref: rec.ref, status: rec.status, statusLabel: STATUS_LABEL[rec.status],
      rows: [["Titular", rec.alias], ["Email associado", rec.emailMasked], ["Chegada", fmtDate(rec.checkin)], ["Partida", fmtDate(rec.checkout)],
        ["Hóspedes", fmtGuests(rec.adults, rec.children)], ...(room ? [["Alojamento", room.name]] : []), ["Pedido registado em", fmtDate(rec.createdAt)]],
      changes: rec.changes.map((c) => ({ ref: c.ref, label: `${c.type === "datas" ? `Novas datas ${fmtDate(c.checkin)} → ${fmtDate(c.checkout)}` : c.type === "ocupacao" ? `Nova ocupação: ${fmtGuests(c.adults, c.children)}` : "Pedido especial"}`, status: "Submetida em demonstração · por validar" })) };
  }

  function showRequest(goal = "track") {
    const g = services.getRequest(S.auth.session, S.auth.session?.ref);
    if (!g.ok) return startTrack({ goal });
    const o = out();
    o.blocks.push({ kind: "text", text: TEXT.requestFound });
    o.blocks.push(requestCard(g.record));
    o.blocks.push({ kind: "notice", text: TEXT.statusMeaning(g.record.status) });
    track("flow_complete", { flow: "track" });
    if (goal === "change") return [o, ...startChange()];
    o.quick = [
      { label: "Solicitar alteração", action: "change.start" },
      { label: "Cancelar ou reembolso", action: "handoff", payload: { reason: "cancel", also: S.goal?.also || [] } },
      { label: "Pagamentos", action: "handoff", payload: { reason: "payment" } },
      { label: "Falar com a equipa", action: "handoff", payload: { reason: "explicit" } },
      { label: "Terminar sessão", action: "auth.logout" }
    ];
    return [o];
  }

  function changeFormBlock() {
    const g = services.getRequest(S.auth.session, S.auth.session?.ref);
    const rec = g.ok ? g.record : {};
    return { kind: "changeForm", id: "change", min: today(), max: addDays(today(), SIM_RULES.maxMonthsAhead * 30),
      values: { type: S.change.type || "datas", checkin: S.change.checkin || rec.checkin, checkout: S.change.checkout || rec.checkout,
        adults: S.change.adults || rec.adults, children: S.change.children ?? rec.children, notes: "" } };
  }

  function startChange(text = "") {
    if (!S.auth.session) return startTrack({ goal: "change" });
    S.active = "change";
    S.change = { ...initialState().change, stage: "form" };
    track("flow_start", { flow: "change" });
    // «Quero mudar as datas para 19 a 21 de março»: aproveita as datas e passa logo à revisão
    const d = extractDates(text, today());
    if (d.invalid.length) return invalidDates("invalid", "change");
    if (d.dates.length >= 2 || (d.dates.length === 1 && d.nights)) {
      const checkin = d.dates[0];
      const checkout = d.dates.length >= 2 ? d.dates[1] : addDays(checkin, d.nights);
      return reviewChange({ type: "datas", checkin, checkout, notes: "" });
    }
    const o = out();
    o.blocks.push({ kind: "text", text: TEXT.changeIntro(S.auth.session.ref) });
    o.blocks.push(changeFormBlock());
    o.quick = [{ label: "Cancelar a reserva", action: "handoff", payload: { reason: "cancel" } }, { label: "Voltar ao pedido", action: "track.show" }];
    return [o];
  }

  function reviewChange(ch) {
    if (!S.auth.session) return startTrack({ goal: "change" });
    if (ch.type === "datas") {
      const v = services.validateStay(ch.checkin, ch.checkout);
      if (!v.ok) return invalidDates(v.code, "change");
    }
    if (ch.type === "ocupacao" && (!ch.adults || ch.adults < 1)) return invalidDates("guests", "change");
    if (ch.type === "especial" && !String(ch.notes || "").trim()) return invalidDates("notes", "change");
    S.change = { ...S.change, ...ch, notes: redact(ch.notes || ""), stage: "review" };
    S.active = "change";
    S.pending = { type: "confirm_change", yes: { action: "change.confirm" }, no: { action: "change.start" } };
    const rows = [["Pedido", S.auth.session.ref]];
    if (ch.type === "datas") rows.push(["Novas datas pretendidas", `${fmtDate(ch.checkin)} → ${fmtDate(ch.checkout)}`]);
    if (ch.type === "ocupacao") rows.push(["Nova ocupação pretendida", fmtGuests(ch.adults, ch.children || 0)]);
    if (S.change.notes) rows.push(["Observações", S.change.notes]);
    const o = out();
    o.blocks.push({ kind: "summary", id: "change-review", title: "Resumo da solicitação de alteração", rows, note: TEXT.changeReviewNote,
      actions: [
        { label: "Confirmar e submeter solicitação", action: "change.confirm", primary: true },
        { label: "Corrigir", action: "change.start" },
        { label: "Desistir", action: "track.show" }
      ] });
    return [o];
  }

  function confirmChange() {
    if (!S.auth.session || S.change.stage !== "review") {
      const o = out();
      o.blocks.push({ kind: "text", tone: "warn", text: TEXT.cannotSubmitWithoutReview });
      return [o];
    }
    S.pending = null;
    const c = S.change;
    const res = services.submitChangeRequest(S.auth.session, S.auth.session.ref, { type: c.type, checkin: c.checkin, checkout: c.checkout, adults: c.adults, children: c.children, notes: c.notes });
    if (!res.ok) return invalidDates(res.code, "change");
    S.change.stage = "done";
    S.active = null;
    track("change_submitted");
    track("flow_complete", { flow: "change" });
    const o = out();
    o.blocks.push({ kind: "success", title: "Solicitação de alteração submetida", ref: res.change.ref,
      rows: [["Solicitação", res.change.ref], ["Pedido original", S.auth.session.ref], ["Estado", "Submetida em demonstração · por validar"]],
      text: TEXT.changeSubmitted, demo: TEXT.submittedDemo });
    o.quick = [{ label: "Ver o meu pedido", action: "track.show" }, { label: "Falar com a equipa", action: "handoff", payload: { reason: "change_validation" } }, { label: "Avaliar a conversa", action: "feedback.open" }];
    return [o];
  }

  /* ========================= INTERVENÇÃO HUMANA ========================= */
  /* Encaminhamento humano: UM único registo de assistência (S.handoff) é a fonte de toda a informação,
   * da proposta até ao ticket simulado. Distingue o motivo atual (o que o visitante pede agora) do
   * contexto anterior da conversa (por exemplo, uma alteração interrompida), que nunca substitui o motivo. */
  const FLOW_LABELS = { booking: "consulta de disponibilidade / pedido de reserva", track: "acompanhamento de pedido", change: "pedido de alteração", plan: "planeamento de itinerário" };
  const FLOW_OF_REASON = { change_validation: "change", confirmation: "booking", group: "booking", auth_failed: "track" };

  /** Objetivo pendente: sobrevive à validação, a formulários e a botões, até ao registo ou à recusa. */
  function setGoal(reason, also = []) {
    S.goal = { reason, also: [...also], message: S.lastUserText ? quoteOf(S.lastUserText) : "" };
  }
  /** Junta ao motivo atual as ações do objetivo pendente compatível (cancelar + reembolso). */
  function mergeGoal(reason, also = []) {
    const g = S.goal;
    if (!g) return { reason, also };
    const set = new Set([reason, ...also]);
    const related = (r) => ["cancel", "refund"].includes(r);
    if (g.reason === reason || (related(g.reason) && related(reason))) for (const r of [g.reason, ...g.also]) set.add(r);
    if (set.has("cancel")) return { reason: "cancel", also: set.has("refund") ? ["refund"] : [] };
    return { reason, also: [...set].filter((r) => r !== reason) };
  }
  const GOAL_TEXT = { "cancel": "pretende cancelar a reserva", "cancel+refund": "pretende cancelar a reserva e saber se tem direito a reembolso", "refund": "pretende pedir um reembolso", "payment": "tem uma questão sobre pagamentos" };

  function handoffTopic(reason, also = []) {
    if (reason === "cancel" && also.includes("refund")) return HANDOFF_TOPICS.cancel_refund;
    return HANDOFF_TOPICS[reason] || HANDOFF_TOPICS.explicit;
  }

  /** Resumo para a equipa: motivo, pedido associado, contexto. Sem nomes, emails nem telefones. */
  function handoffSummary(rec) {
    const b = S.booking;
    const bookingOpen = b.stage && b.stage !== "done";
    const room = b.roomId && kb.hotel.rooms.find((r) => r.id === b.roomId);
    return [
      `Motivo: ${rec.topic}`,
      ...(rec.message ? [`Mensagem do visitante: «${rec.message}»`] : []),
      ...(rec.requestRef ? [`Pedido associado: ${rec.requestRef} (titularidade validada em simulação)`] : []),
      ...(rec.previous ? [`Contexto anterior da conversa: ${rec.previous} (interrompido)`] : []),
      ...(rec.reason === "auth_failed" ? [`Validação de titularidade falhada ${S.auth.attempts} vez(es)`] : []),
      ...(bookingOpen && b.checkin ? [`Datas em consulta: ${fmtDate(b.checkin)} → ${fmtDate(b.checkout)}`] : []),
      ...(bookingOpen && b.adults ? [`Ocupação: ${fmtGuests(b.adults, b.children)}`] : []),
      ...(bookingOpen && room ? [`Alojamento escolhido: ${room.name}`] : []),
      ...(S.lastError ? [`Última falha técnica (simulada): ${S.lastError.system}`] : [])
    ];
  }

  /** Nota de preços: completa na primeira vez; depois, só a ressalva obrigatória dos valores de referência. */
  function priceNotice() {
    const first = !S.shown.prices;
    S.shown.prices = true;
    return { kind: "notice", text: first ? TEXT.simulatedPrices : PRICE_NOTE };
  }

  /** Momento 1: proposta de assistência e confirmação expressa, num só cartão. */
  function handoff(reason0, also0 = []) {
    const { reason, also } = mergeGoal(reason0, also0);
    const key = [reason, ...also].join("+");
    // Insistência sobre um pedido de assistência já proposto: não se repete o cartão.
    if (S.pending?.type === "confirm_handoff" && S.handoff?.key === key && S.handoff.requestRef === (S.auth.session?.ref || null)) {
      const o = out();
      o.blocks.push({ kind: "text", text: TEXT.handoffStillPending(S.handoff.topic) });
      o.quick = [{ label: "Confirmar pedido de assistência", action: "handoff.confirm" }, { label: "Agora não", action: "handoff.decline" }];
      return [o];
    }
    track("handoff", { reason });
    S.pending = null;
    const prev = (S.tickets || []).find((t) => t.key === key && t.requestRef === (S.auth.session?.ref || null));
    const flow = S.active && FLOW_OF_REASON[reason] !== S.active ? S.active : null;
    const rec = {
      key, reason, also, topic: handoffTopic(reason, also), why: HANDOFF_REASONS[reason] || HANDOFF_REASONS.explicit,
      requestRef: S.auth.session?.ref || null,
      message: S.lastUserText ? quoteOf(S.lastUserText) : (S.goal?.message || ""),
      previous: flow ? FLOW_LABELS[flow] : null,
      ticket: prev || null
    };
    rec.summary = handoffSummary(rec);
    S.handoff = rec;
    let intro = { cancel: TEXT.cancelIntro, refund: TEXT.refundIntro, payment: TEXT.paymentIntro, complaint: TEXT.complaintIntro }[reason] || "";
    if (reason === "cancel" && also.includes("refund")) intro = TEXT.cancelRefundIntro;
    const o = out();
    if (prev) {
      o.blocks.push({ kind: "text", text: [intro, TEXT.handoffAlready(prev.ref)].filter(Boolean).join(" ") });
      o.blocks.push({ kind: "contacts", contacts: kb.hotel.contacts });
      o.quick = [...resumeQuick(), { label: "Voltar ao início", action: "menu", payload: { item: "home" } }];
      return [o];
    }
    o.blocks.push({ kind: "text", text: [intro, TEXT.handoffOffer].filter(Boolean).join(" ") });
    o.blocks.push({ kind: "handoff", id: "handoff", topic: rec.topic, requestRef: rec.requestRef, summary: rec.summary, contacts: kb.hotel.contacts, note: TEXT.handoffNote });
    S.pending = { type: "confirm_handoff", yes: { action: "handoff.confirm" }, no: { action: "handoff.decline" } };
    o.quick = [...resumeQuick(), { label: "Voltar ao início", action: "menu", payload: { item: "home" } }];
    return [o];
  }

  /** Volta a apresentar a proposta do registo atual (por exemplo, depois de uma falha técnica). */
  function requestHandoff() {
    if (!S.handoff) return handoff("explicit");
    return handoff(S.handoff.reason, S.handoff.also);
  }

  /** Momento 2: só com confirmação expressa. Regista o ticket SIMULADO a partir do mesmo registo. */
  function confirmHandoff() {
    if (S.pending?.type !== "confirm_handoff" || !S.handoff) return requestHandoff();
    const rec = S.handoff;
    const res = services.createHandoffTicket({ reason: rec.reason, reasonLabel: rec.topic, summary: rec.summary, requestRef: rec.requestRef });
    S.pending = null;
    S.lastError = null;
    rec.ticket = { ...res.ticket, key: rec.key };
    S.tickets = [...(S.tickets || []), rec.ticket];
    S.goal = null;
    track("handoff_ticket", { reason: rec.reason });
    const o = out();
    o.blocks.push({ kind: "ticket", ref: res.ticket.ref, reason: res.ticket.reasonLabel, status: res.ticket.statusLabel, date: fmtDate(res.ticket.date), requestRef: res.ticket.requestRef, contacts: kb.hotel.contacts, note: TEXT.ticketNote });
    o.quick = [...resumeQuick(), { label: "Voltar ao início", action: "menu", payload: { item: "home" } }, { label: "Avaliar a conversa", action: "feedback.open" }];
    return [o];
  }

  function declineHandoff() {
    S.pending = null;
    S.goal = null;
    const o = out();
    o.blocks.push({ kind: "text", text: TEXT.handoffDeclined });
    o.quick = [{ label: "Pedir assistência", action: "handoff.request" }, ...resumeQuick(), { label: "Voltar ao início", action: "menu", payload: { item: "home" } }];
    return [o];
  }

  /* ======================= CASO 3 · CONHECER O HOTEL ======================= */
  /** Perguntas concretas sobre temas não validados: resposta explícita de limitação. */
  const NOT_VALIDATED = [
    [/\b(animais?|caes?|cao|gatos?|pets?|animal de estimacao)\b/, "A aceitação de animais de estimação não está publicada nas fontes oficiais que consultei, por isso não a posso confirmar."],
    [/\b(cancelamento|cancelar|politica de cancel\w*|reembolso)\b/, "As condições gerais de cancelamento não estão publicadas nas fontes que consultei. Os pacotes publicados indicam uma penalização de 1 noite para cancelamentos a menos de 2 dias da chegada, mas essa regra é dos pacotes."],
    [/\b(pagamento|pagar|sinal|cartao|multibanco|mb way|mbway)\b/, "As condições e formas de pagamento não estão publicadas nas fontes que consultei."],
    [/\b(cama extra|camas extra|berco|beliche)\b/, "A disponibilidade de camas extra ou berço não está publicada nas fontes que consultei."],
    [/\b(jantar|(?<!pequeno[- ])almoco|restaurante do hotel|refeicoes|meia pensao|pensao completa)\b/, "A existência de refeições no hotel além do pequeno-almoço não está confirmada nas fontes que consultei."],
    [/\b(piscina|spa|sauna|ginasio|jacuzzi)\b/, "Essa comodidade não consta das fontes oficiais que consultei, por isso não a posso confirmar."],
    [/\b(carregador|carregamento|veiculos? eletric\w*)\b/, "O carregamento de veículos elétricos não consta das fontes que consultei."]
  ];

  function kbTopic(topic, text = "") {
    const t = kb.hotel.topics[topic];
    S.lastTopic = topic;
    track("kb_answer", { topic });
    const o = out();
    if (!t) return notUnderstood("");
    const nv = NOT_VALIDATED.find(([re]) => re.test(normalize(text)));
    if (nv) {
      o.blocks.push({ kind: "text", text: `${nv[1]} Pode confirmar diretamente com a equipa do hotel.` });
      o.quick = [...resumeQuick(), { label: "Contactos do hotel", action: "kb.topic", payload: { topic: "contacts" } }, { label: "Falar com a equipa", action: "handoff", payload: { reason: "insufficient" } }];
      return [o];
    }
    o.blocks.push({ kind: "info", title: t.title, text: t.answer, facts: t.facts, sources: t.sources, unknown: t.unknown });
    if (t.offers) o.blocks.push({ kind: "offers", items: t.offers, sources: t.sources });
    if (/€/.test(JSON.stringify(t))) o.blocks.push({ kind: "notice", text: PRICE_NOTE });
    const related = (t.related || []).map((r) => ({ label: kb.hotel.topics[r]?.title || r, action: "kb.topic", payload: { topic: r } }));
    o.quick = [...resumeQuick(), ...related.slice(0, 3), ...(S.active ? [] : [{ label: "Consultar disponibilidade", action: "menu", payload: { item: "availability" } }])];
    return [o];
  }

  function roomsInfo(text) {
    const room = matchRoom(text);
    if (S.active === "booking" && S.booking.results?.options?.length && /\bcompar/.test(normalize(text))) return compareRooms();
    track("kb_answer", { topic: "rooms" });
    const o = out();
    const t = kb.hotel.topics.rooms;
    o.blocks.push({ kind: "info", title: t.title, text: t.answer, facts: t.facts, sources: t.sources, unknown: t.unknown });
    const list = room ? [room] : kb.hotel.rooms;
    o.blocks.push({ kind: "roomInfo", rooms: list.map(roomView) });
    o.blocks.push({ kind: "notice", text: PRICE_NOTE });
    o.quick = [...resumeQuick(), { label: "Consultar disponibilidade", action: "menu", payload: { item: "availability" } }];
    return [o];
  }

  /* ====================== CASO 4 · DESCOBRIR A REGIÃO ====================== */
  function findPois(text) {
    const toks = tokens(normalize(text));
    return kb.region.pois.filter((p) => (p.match || []).some((m) => {
      const mt = m.split(" ");
      for (let i = 0; i + mt.length <= toks.length; i++) if (mt.every((w, j) => fuzzyEq(toks[i + j], w))) return true;
      return false;
    }));
  }

  function poiCard(p) {
    return { id: p.id, name: p.name, category: p.category, zone: p.zone, summary: p.summary, facts: p.facts, note: p.note, sources: p.sources, links: p.links, photo: photoFor("poi", p.id) };
  }

  function regionInfo(text = "") {
    S.lastTopic = "region";
    const found = findPois(text);
    const o = out();
    if (found.length) {
      track("kb_answer", { topic: "poi" });
      o.blocks.push({ kind: "pois", items: found.map(poiCard) });
    } else {
      track("kb_answer", { topic: "region" });
      o.blocks.push({ kind: "text", text: kb.region.intro });
      o.blocks.push({ kind: "pois", items: kb.region.pois.filter((p) => p.featured).map(poiCard) });
    }
    if (!S.shown.regionSafety) { S.shown.regionSafety = true; o.blocks.push({ kind: "notice", text: TEXT.regionSafety }); }
    o.quick = [...resumeQuick(), { label: "Criar um itinerário", action: "menu", payload: { item: "plan" } },
      ...(found.length ? [{ label: "Ver mais locais", action: "region.list" }] : [{ label: "Onde comer", action: "intent", payload: { intent: "food" } }])];
    return [o];
  }

  function foodInfo() {
    track("kb_answer", { topic: "food" });
    const o = out();
    const f = kb.region.food;
    o.blocks.push({ kind: "info", title: f.title, text: f.answer, facts: f.facts, sources: f.sources, unknown: f.unknown });
    if (f.places?.length) o.blocks.push({ kind: "pois", items: f.places.map(poiCard) });
    o.quick = [...resumeQuick(), { label: "Criar um itinerário", action: "menu", payload: { item: "plan" } }];
    return [o];
  }

  /* ===================== CASO 5 · PERSONALIZAR A ESTADIA ===================== */
  function mergePlan(p, src = "text", text = "") {
    const P = S.plan;
    const extra = src === "text" ? { quote: quoteOf(text) } : {};
    if (p.rejected?.tripType && P.tripType === p.rejected.tripType) { P.tripType = null; delete S.prov.tripType; }
    if (p.rejected?.interests) P.interests = (P.interests || []).filter((x) => !p.rejected.interests.includes(x));
    // Exclusões expressas ficam memorizadas até o visitante voltar a pedir esse tema.
    if (p.excluded?.length) {
      P.excluded = [...new Set([...(P.excluded || []), ...p.excluded])];
      P.interests = (P.interests || []).filter((x) => !p.excluded.includes(x));
      setProv("excluded", src, extra);
    }
    if (p.days) { P.days = p.days; setProv("days", src, extra); }
    // Um gosto («privilegiar a natureza») não substitui o tipo de escapadinha já indicado.
    if (p.tripType && !(p.tripTypeWeak && P.tripType)) { P.tripType = p.tripType; setProv("tripType", src, extra); }
    if (p.interests?.length) {
      P.interests = [...new Set([...(P.interests || []), ...p.interests])];
      P.excluded = (P.excluded || []).filter((x) => !p.interests.includes(x));
      setProv("interests", src, extra);
    }
    if (p.mobility) { P.mobility = p.mobility; setProv("mobility", src, extra); }
    if (p.group) { P.group = p.group; setProv("group", src, extra); }
  }

  /** Intenções de reserva e de gestão de pedidos: a informação nelas pertence à estadia, não à visita. */
  const BOOKING_INTENTS = ["availability", "rooms", "change", "track", "cancel", "refund", "payment", "complaint", "human", "reset"];

  /**
   * Memória da visita: preferências ditas espontaneamente fora do itinerário («vou passar dois dias na
   * serra, o que recomenda?») ficam guardadas para quando o itinerário for pedido. A duração da visita
   * só se lê de «dias»/«fim de semana»; noites e datas pertencem ao alojamento e não são misturadas.
   */
  function noteVisitPrefs(text) {
    const d = extractDates(text, today());
    if (d.dates.length || d.invalid.length) return;
    const p = extractPlanPrefs(text);
    const n = normalize(text);
    if (p.days && !/\b(dias?|fim de semana|meio dia|uma tarde|uma manha)\b/.test(n)) delete p.days;
    // Perguntar por um local («o que há na serra?», «há percursos de natureza?») não é declarar uma
    // preferência: fora do itinerário, gostos e ritmo só se guardam quando o visitante fala de si.
    if (!/\b(gost\w*|adoro|adoramos|interess\w*|prefer\w*|queremos|quero|procuramos|apreci\w*|somos|sou|vamos|vou|temos|tenho|estamos|estou|nao (consigo|conseguimos|podemos|posso))\b/.test(n)) {
      delete p.interests; delete p.rejected; delete p.tripType; delete p.mobility;
    }
    if (!Object.keys(p).length) return;
    mergePlan(p, "text", text);
    if (p.days) S.prov.days.remembered = true;
  }

  function startPlan(text = "") {
    S.active = "plan";
    if (!S.plan.stage) {
      // Começar o itinerário não apaga o que o visitante já tinha dito noutros momentos da conversa.
      const { days, tripType, interests, excluded, mobility, group } = S.plan;
      S.plan = { ...initialState().plan, days, tripType, interests: [...(interests || [])], excluded: [...(excluded || [])], mobility, group, stage: "ask" };
      track("flow_start", { flow: "plan" });
      if (!S.plan.days && S.booking.checkin && S.booking.checkout) {
        const nights = diffDays(S.booking.checkin, S.booking.checkout);
        S.plan.days = Math.min(Math.max(nights, 1), 4);
        setProv("days", "booking", { nights, checkin: S.booking.checkin, checkout: S.booking.checkout });
      }
      if (!S.plan.group && S.booking.children) { S.plan.group = "familia"; setProv("group", "booking"); }
    }
    mergePlan(extractPlanPrefs(text), "text", text);
    return continuePlan();
  }

  const DAY_CHOICES = () => [1, 2, 3, 4].map((d) => ({ label: plural(d, "dia", "dias"), action: "plan.days", payload: { days: d } }));
  const TYPE_CHOICES = [
    { label: "Natureza e paisagens", action: "plan.pref", payload: { tripType: "natureza", interests: ["natureza"] } },
    { label: "Escapadinha romântica", action: "plan.pref", payload: { tripType: "romantica" } },
    { label: "Geologia e geossítios", action: "plan.pref", payload: { interests: ["geologia"] } },
    { label: "Património e gastronomia", action: "plan.pref", payload: { interests: ["cultura", "gastronomia"] } },
    { label: "Caminhadas", action: "plan.pref", payload: { tripType: "aventura", interests: ["caminhadas"] } },
    { label: "Descanso", action: "plan.pref", payload: { tripType: "descanso" } }
  ];

  function planKnownLabel() {
    const P = S.plan;
    if (P.tripType) return `escapadinha ${TEXT.tripTypes[P.tripType]}`;
    if (P.interests.length) return `foco em ${P.interests.map((i) => TEXT.interestLabels[i].toLowerCase()).join(" e ")}`;
    return "";
  }

  /** Uma pergunta de cada vez: primeiro a duração, depois o que mais interessa. O resto é opcional. */
  function continuePlan(opts = {}) {
    const P = S.plan;
    S.active = "plan";
    const o = out();
    if (!P.days) {
      P.stage = "ask_days";
      S.lastSlot = null;
      const known = planKnownLabel();
      o.blocks.push({ kind: "text", text: known ? TEXT.planAskDaysKnown(known) : TEXT.planIntro });
      o.quick = [...DAY_CHOICES(), { label: "Prefiro um formulário", action: "plan.form" }];
      return [o];
    }
    if (!P.tripType && !P.interests.length) {
      P.stage = "ask_type";
      S.lastSlot = "days";
      const pd = S.prov.days;
      const lead = opts.lead || (pd?.src === "booking" ? TEXT.planDaysFromBooking(P.days, pd.nights) : pd?.remembered ? TEXT.planDaysRemembered(P.days) : TEXT.planDaysOk(P.days));
      o.blocks.push({ kind: "text", text: `${lead} ${TEXT.planAskType}` });
      o.quick = [...TYPE_CHOICES, { label: "Prefiro um formulário", action: "plan.form" }];
      return [o];
    }
    const pd = S.prov.days;
    const fresh = P.stage !== "shown" && P.stage !== "ask_type";
    return showItinerary(fresh && pd?.src === "booking" ? TEXT.planDaysFromBooking(P.days, pd.nights)
      : fresh && pd?.remembered ? TEXT.planDaysRemembered(P.days) : undefined);
  }

  function planFormTurn(text) {
    const P = S.plan;
    S.active = "plan";
    P.stage = "form";
    const o = out();
    o.blocks.push({ kind: "text", text });
    o.blocks.push({ kind: "planForm", id: "plan", values: { days: P.days || 2, tripType: P.tripType, interests: P.interests, mobility: P.mobility, group: P.group } });
    return [o];
  }

  function showItinerary(note) {
    const P = S.plan;
    const it = buildItinerary(kb.region, P);
    P.stage = "shown";
    P.last = it;
    S.lastSlot = "itinerary";
    track("itinerary_shown");
    track("flow_complete", { flow: "plan" });
    const o = out();
    if (note) o.blocks.push({ kind: "text", text: note });
    o.blocks.push({ kind: "itinerary", title: it.title, profile: it.profile, days: it.days, notes: it.notes, sources: it.sources });
    if (!P.mobility && !P.mobilityHinted) { P.mobilityHinted = true; o.blocks.push({ kind: "text", text: TEXT.planMobilityHint }); }
    o.quick = [
      { label: "Mais tranquilo", action: "plan.adjust", payload: { op: "calmer" } },
      { label: "Mais ativo", action: "plan.adjust", payload: { op: "active" } },
      { label: P.days < 4 ? "Acrescentar um dia" : "Retirar um dia", action: "plan.adjust", payload: { op: P.days < 4 ? "addDay" : "removeDay" } },
      { label: "Outras sugestões", action: "plan.adjust", payload: { op: "swap" } },
      { label: "Ajustar preferências", action: "plan.adjust", payload: { op: "edit" } },
      ...(S.booking.stage && S.booking.stage !== "done" ? resumeQuick().filter((q) => q.payload?.flow === "booking") : [{ label: "Consultar disponibilidade", action: "menu", payload: { item: "availability" } }])
    ];
    return [o];
  }

  // Devolve todos os ajustes pedidos numa mensagem (ex.: «acrescenta um dia, mais tranquilo»)
  function detectAdjustment(n) {
    const ops = [];
    if (/\b(mais (calm|tranquil|relaxad|descansad|leve)|menos (caminhad|esforco|exigente|ativ)|sem caminhad|nao (quero|queremos|gosto de|gostamos de) caminhar|mais devagar)/.test(n)) ops.push("calmer");
    else if (/\b(mais (ativ|aventur|caminhad|exigente|desafiante)|menos (calm|parad))/.test(n)) ops.push("active");
    if (/\b(mais um dia|(acrescent|adicion|junt|aument)\w* (mais )?(um )?dia|outro dia|dia extra|\+ ?1 dia)\b/.test(n)) ops.push("addDay");
    else if (/\b(menos um dia|(tir|retir|reduz|corta)\w* (um )?dia|so um dia)\b/.test(n)) ops.push("removeDay");
    if (/\b(outras sugestoes|outra opcao|outras opcoes|troca\w*|alternativ\w*|diferente)\b/.test(n)) ops.push("swap");
    return ops.length ? ops : null;
  }

  function applyAdjustment(op) {
    const P = S.plan;
    if (op === "calmer") { P.mobility = "reduzida"; setProv("mobility", "adjust"); P.interests = P.interests.filter((i) => i !== "aventura" && i !== "caminhadas"); if (!P.interests.includes("descanso")) P.interests.push("descanso"); }
    if (op === "active") { P.mobility = "boa"; setProv("mobility", "adjust"); P.interests = P.interests.filter((i) => i !== "descanso"); if (!P.interests.includes("caminhadas")) P.interests.push("caminhadas"); }
    if (op === "addDay") { P.days = Math.min((P.days || 1) + 1, 4); setProv("days", "adjust", { op }); }
    if (op === "removeDay") { P.days = Math.max((P.days || 2) - 1, 1); setProv("days", "adjust", { op }); }
    if (op === "swap") P.variant = (P.variant || 0) + 1;
  }

  function ensureDays() {
    if (!S.plan.days) { S.plan.days = 2; setProv("days", "default"); }
  }

  function adjustPlan(opOrOps, extra = {}) {
    const P = S.plan;
    if (!P.stage) return startPlan();
    const ops = [].concat(opOrOps);
    if (ops.length > 1) {
      const { tripType, days, ...rest } = extra || {};
      if (Object.keys(rest).length) mergePlan(rest);
      for (const op of ops) applyAdjustment(op);
      for (const op of ops) track("plan_adjust", { op });
      ensureDays();
      return showItinerary(ops.map((op) => TEXT.planAdjusted[op]).join(" "));
    }
    const op = ops[0];
    track("plan_adjust", { op });
    if (extra && Object.keys(extra).length) {
      // «mais um dia» não fixa a duração em 1; um ajuste de ritmo não muda o tipo de escapadinha
      const { tripType, days, ...rest } = extra;
      mergePlan(op === "calmer" || op === "active" ? rest : { ...rest, tripType });
    }
    if (op === "edit") return planFormTurn(TEXT.planEdit);
    applyAdjustment(op);
    ensureDays();
    if (!P.tripType && !P.interests.length) return continuePlan();
    return showItinerary(TEXT.planAdjusted[op]);
  }

  /* ============ PERGUNTAS DE SEGUIMENTO SOBRE O ITINERÁRIO APRESENTADO ============ */
  const WALK_RANK = { "baixa": 0, "médio/alto": 2, "alta": 3 };
  /**
   * «Qual das caminhadas sugeridas é a mais fácil e quanto tempo demora?» refere-se ao último itinerário.
   * Responde só com os dados publicados de cada percurso; o que não está publicado diz-se que não está.
   */
  function itineraryFollowUp(text, cls) {
    const it = S.plan.last;
    if (!it) return null;
    const n = normalize(text);
    const walkWords = /\b(caminhad\w*|percursos?|trilhos?|passeios? a pe|pedestres?)\b/.test(n);
    const refWords = /\b(ess[ae]s?|est[ae]s?|sugerid\w*|recomendad\w*|indicad\w*|propost\w*|que (me )?(sugeriu|recomendou|indicou|propos)|(do|no|desse|deste) itinerario|dessas|desses|delas|deles|qual (delas|deles))\b/.test(n);
    const asks = /\b(qual|quais|quanto tempo|demor\w*|dura|duram|duracao|extensao|quantos km|dificuldade|dificil|facil|exigente|longa|longo|curta|curto|mais lev\w*)\b/.test(n);
    if (!asks || !(walkWords || refWords)) return null;
    // Uma mudança de assunto explícita prevalece («quanto custa o quarto?», «quero cancelar»).
    if (cls.intent && cls.score >= 3 && !["plan", "region", "help"].includes(cls.intent)) return null;
    if (detectAdjustment(n)) return null;
    track("plan_followup");
    S.active = "plan";
    const steps = it.days.flatMap((d) => d.steps.map((st) => ({ ...st, day: d.title })));
    const walks = steps.filter((st) => st.walk);
    const o = out();
    const aboutWalks = walkWords || /\b(quanto tempo|demor\w*|dura|duram|duracao|extensao|km|dificil|facil|dificuldade|exigente)\b/.test(n);
    if (!aboutWalks) {
      // Pergunta sobre os locais sugeridos que a base de conhecimento não permite comparar: diz-se com franqueza.
      const places = steps.filter((st) => st.poiId).map((st) => `**${st.name}** (${st.day}): ${st.text}`);
      o.blocks.push({ kind: "text", text: TEXT.followPlaces(places) });
      o.quick = [{ label: "Outras sugestões", action: "plan.adjust", payload: { op: "swap" } }, { label: "Ajustar preferências", action: "plan.adjust", payload: { op: "edit" } }];
      return [o];
    }
    if (!walks.length) {
      const names = steps.filter((st) => st.poiId && st.slot !== "Refeição").map((st) => st.name);
      o.blocks.push({ kind: "text", text: TEXT.followNoWalk(names) });
      o.quick = [{ label: "Incluir uma caminhada fácil", action: "plan.pref", payload: { interests: ["caminhadas"], mobility: "moderada" } }, { label: "Manter o itinerário", action: "resume", payload: { flow: "plan" } }];
      return [o];
    }
    const sorted = [...walks].sort((a, b) => (WALK_RANK[a.walk.difficulty] ?? 1) - (WALK_RANK[b.walk.difficulty] ?? 1));
    const easiest = sorted[0];
    const known = easiest.walk.difficulty != null && sorted.filter((w) => (WALK_RANK[w.walk.difficulty] ?? 1) === (WALK_RANK[easiest.walk.difficulty] ?? 1)).length === 1;
    o.blocks.push({ kind: "text", text: TEXT.followWalks(sorted.map((w) => ({ name: w.name, day: w.day, ...w.walk })), walks.length > 1 && known) });
    const srcs = [];
    for (const w of sorted) for (const src of w.sources || []) if (!srcs.some((x) => x.url === src.url)) srcs.push(src);
    if (srcs.length) o.blocks.push({ kind: "info", title: "Dados dos percursos", text: "", facts: [], sources: srcs });
    o.quick = [{ label: "Mais tranquilo", action: "plan.adjust", payload: { op: "calmer" } }, { label: "Outras sugestões", action: "plan.adjust", payload: { op: "swap" } }, { label: "Consultar disponibilidade", action: "menu", payload: { item: "availability" } }];
    return [o];
  }

  /* ============ EXPLICAÇÕES E CORREÇÕES SOBRE O QUE JÁ FOI APRESENTADO ============ */
  /** Escolhe o elemento do contexto a que a mensagem se refere (só se tiver um valor conhecido). */
  function resolveSlot(act) {
    const P = S.plan, b = S.booking;
    const bookingOn = b.checkin && b.checkout && b.stage && b.stage !== "done";
    for (const sl of act.slots) {
      if (sl === "days" && P.stage && P.days) return "days";
      if ((sl === "days" || sl === "nights" || sl === "dates") && bookingOn) return "stay";
      if (sl === "guests" && b.adults && b.stage && b.stage !== "done") return "guests";
      if (sl === "price" && b.results?.options?.length && b.stage !== "done") return "price";
      if (sl === "room" && b.results?.options?.length && b.stage !== "done") return "results";
      if (["tripType", "mobility", "group"].includes(sl) && P.stage && P[sl]) return sl;
      if (sl === "itinerary" && P.last) return "itinerary";
    }
    return null;
  }

  function currentValue(slot) {
    if (slot === "days") return S.plan.days;
    if (slot === "stay") return diffDays(S.booking.checkin, S.booking.checkout);
    if (slot === "guests") return S.booking.adults;
    return null;
  }

  function metaTurn(act) {
    let slot = resolveSlot(act);
    // «Porquê?» ou «De onde vem isso?» sem referir o quê: refere-se ao último valor apresentado.
    if (!slot && !act.slots.length && act.explain && act.toks.length <= 7 && S.lastSlot) slot = S.lastSlot;
    if (!slot && act.explain && act.slots.length && (S.active === "plan" || S.active === "booking")) {
      // Pergunta sobre um valor que nunca foi registado: diz-se com franqueza, sem o inventar.
      track("clarification", { kind: "explain" });
      const o = out();
      const plan = S.active === "plan";
      o.blocks.push({ kind: "text", text: TEXT.explain.notRegistered(act.numbers[0], act.slots[0]) });
      o.quick = plan && !S.plan.days ? DAY_CHOICES() : resumeQuick();
      return [o];
    }
    if (!slot) return null;
    if (act.deny && !act.explain) return correctSlot(slot, act);
    if (act.explain) { track("clarification", { kind: "explain" }); return explainSlot(slot, act); }
    // Eco: pergunta que repete um valor já apresentado («4 dias?»), sem pedir nada de novo.
    if (act.question && !act.request && act.numbers.length && act.numbers.every((x) => x === currentValue(slot))) {
      track("clarification", { kind: "explain" });
      return explainSlot(slot, act);
    }
    return null;
  }

  const SRC_TEXT = {
    form: "foi o que escolheu no formulário",
    choice: "foi a opção que escolheu",
    alternative: "corresponde à alternativa de datas que escolheu",
    adjust: "resulta do ajuste que pediu ao itinerário",
    plan_group: "assumi 2 adultos porque indicou que viajam em casal",
    booking: "vem da estadia que está a consultar"
  };

  function provPhrase(pv) {
    if (!pv) return null;
    if (pv.src === "text") return pv.quote ? `interpretei-o da sua mensagem «${pv.quote}»` : "interpretei-o de uma mensagem sua";
    return SRC_TEXT[pv.src] || null;
  }

  function explainSlot(slot, act = {}) {
    const P = S.plan, b = S.booking;
    const o = out();
    S.lastSlot = slot;
    if (slot === "days") {
      const pv = S.prov.days;
      let why;
      if (pv?.src === "booking") why = TEXT.explain.daysFromBooking(P.days, pv.nights, fmtDate(pv.checkin), fmtDate(pv.checkout));
      else if (pv?.src === "default") why = TEXT.explain.daysDefault(P.days);
      else if (pv?.src === "adjust") why = TEXT.explain.daysAdjust(P.days, pv.op);
      else if (pv?.src === "form" || pv?.src === "choice") why = TEXT.explain.daysForm(P.days);
      else if (pv?.src === "text") why = TEXT.explain.daysText(P.days, pv.quote);
      else why = TEXT.explain.unknownOrigin(plural(P.days, "dia", "dias"));
      const asked = act.numbers?.find((x) => x !== P.days);
      o.blocks.push({ kind: "text", text: asked ? `${TEXT.explain.mismatch(plural(P.days, "dia", "dias"), plural(asked, "dia", "dias"))} ${why}` : why });
      o.blocks.push({ kind: "text", text: TEXT.explain.fixDays });
      o.quick = [...DAY_CHOICES().map((q) => ({ ...q, label: q.payload.days === P.days ? `Manter ${q.label}` : q.label })), ...resumeQuick()];
      return [o];
    }
    if (slot === "stay") {
      const n = diffDays(b.checkin, b.checkout);
      const how = provPhrase(S.prov.stay);
      o.blocks.push({ kind: "text", text: TEXT.explain.stay(fmtDate(b.checkin), fmtDate(b.checkout), n, how) });
      o.quick = [{ label: "Corrigir as datas", action: "booking.edit", payload: { field: "stay" } }, ...resumeQuick()];
      return [o];
    }
    if (slot === "guests") {
      const how = provPhrase(S.prov.guests);
      o.blocks.push({ kind: "text", text: TEXT.explain.guests(fmtGuests(b.adults, b.children), how) });
      o.quick = [{ label: "Corrigir a ocupação", action: "booking.edit", payload: { field: "stay" } }, ...resumeQuick()];
      return [o];
    }
    if (slot === "price") {
      const opt = (b.roomId && b.results.options.find((x) => x.roomId === b.roomId)) || [...b.results.options].sort((x, y) => x.total - y.total)[0];
      const r = roomById(opt.roomId);
      const parts = opt.breakdown.map((x) => `${plural(x.nights, "noite", "noites")} × ${eur(x.price)} (${x.band === "alta" ? "época alta, fim de semana ou época festiva" : "época baixa, dia de semana"})`);
      o.blocks.push({ kind: "text", text: TEXT.explain.price(r.name, parts.join(" + "), eur(opt.total)) });
      o.blocks.push({ kind: "notice", text: PRICE_NOTE });
      o.quick = [...resumeQuick()];
      return [o];
    }
    if (slot === "results") {
      o.blocks.push({ kind: "text", text: TEXT.explain.results(fmtGuests(b.adults, b.children)) });
      o.quick = [...resumeQuick()];
      return [o];
    }
    if (["tripType", "mobility", "group"].includes(slot)) {
      const how = provPhrase(S.prov[slot]) || "foi indicado durante a conversa";
      o.blocks.push({ kind: "text", text: TEXT.explain.pref(TEXT.prefLabel(slot, P[slot]), how) });
      o.quick = [{ label: "Ajustar preferências", action: "plan.adjust", payload: { op: "edit" } }, ...resumeQuick()];
      return [o];
    }
    if (slot === "itinerary" && P.last) {
      o.blocks.push({ kind: "text", text: TEXT.explain.itinerary(P.last.profile) });
      o.quick = [{ label: "Ajustar preferências", action: "plan.adjust", payload: { op: "edit" } }, ...resumeQuick()];
      return [o];
    }
    return null;
  }

  function correctSlot(slot, act) {
    const P = S.plan, b = S.booking;
    track("clarification", { kind: "correction" });
    if (slot === "days") {
      const v = correctedNumber(act, P.days);
      // «não, só 2 dias» quando já são 2: o visitante confirma o valor, não o rejeita.
      if (!v && act.numbers.length && act.numbers.every((x) => x === P.days) && !/\b(pedi|pedimos|disse|dissemos|indiquei|quero|queremos)\b/.test(act.norm)) {
        setProv("days", "text", { quote: quoteOf(act.raw) });
        const note = TEXT.explain.confirmedSame(plural(P.days, "dia", "dias"));
        if (P.stage === "shown") { const o = out(); o.blocks.push({ kind: "text", text: note }); o.quick = resumeQuick(); return [o]; }
        return P.tripType || P.interests.length ? withNote(note, continuePlan()) : continuePlan({ lead: note });
      }
      if (v && v >= 1 && v <= 4) {
        const sorry = S.prov.days?.src === "text";
        P.days = v; setProv("days", "text", { quote: quoteOf(act.raw) });
        const note = TEXT.explain.corrected(plural(v, "dia", "dias"), sorry);
        if (P.stage === "shown") return showItinerary(note);
        return P.tripType || P.interests.length ? withNote(note, continuePlan()) : continuePlan({ lead: note });
      }
      P.days = null; delete S.prov.days;
      const o = out();
      o.blocks.push({ kind: "text", text: v > 4 ? TEXT.explain.tooManyDays : TEXT.explain.sorryAskDays });
      o.quick = DAY_CHOICES();
      P.stage = P.stage === "shown" ? "shown" : "ask_days";
      return [o];
    }
    if (slot === "stay") {
      const n = diffDays(b.checkin, b.checkout);
      const v = act.slots.includes("nights") ? correctedNumber(act, n) : null;
      if (v && v >= 1) { b.checkout = addDays(b.checkin, v); setProv("stay", "text", { quote: quoteOf(act.raw) }); b.roomId = null; return withNote(TEXT.explain.corrected(plural(v, "noite", "noites"), S.prov.stay?.src === "text"), continueBooking()); }
      return bookingDateForm(TEXT.explain.sorryAskDates);
    }
    if (slot === "guests") {
      const v = correctedNumber(act, b.adults);
      if (v && v >= 1 && v <= 12) { b.adults = v; setProv("guests", "text", { quote: quoteOf(act.raw) }); b.roomId = null; return withNote(TEXT.explain.corrected(fmtGuests(v, b.children), S.prov.guests?.src === "text"), continueBooking()); }
      b.stage = "guests";
      return bookingDateForm(TEXT.explain.sorryAskGuests);
    }
    if (["tripType", "mobility", "group"].includes(slot)) {
      P[slot] = null; delete S.prov[slot];
      const p = extractPlanPrefs(act.raw.replace(/\bn[aã]o\b[^,.;]*/i, ""));
      mergePlan(p, "text", act.raw);
      const note = TEXT.explain.prefRemoved;
      return P.stage === "shown" && (P.tripType || P.interests.length) ? showItinerary(note) : withNote(note, continuePlan());
    }
    return null;
  }

  async function withNoteAsync(note, turnsP) { return withNote(note, await turnsP); }
  function withNote(note, turns) {
    if (turns && typeof turns.then === "function") return withNoteAsync(note, turns);
    if (turns?.length) turns[0].blocks.unshift({ kind: "text", text: note });
    return turns;
  }

  /* ============================== FEEDBACK ============================== */
  function feedbackPrompt(text) {
    const o = out();
    o.blocks.push({ kind: "text", text });
    o.blocks.push({ kind: "feedback", id: "feedback" });
    return [o];
  }

  function submitFeedback({ rating, comment }) {
    const r = Number(rating);
    if (!(r >= 1 && r <= 5)) {
      const o = out();
      o.blocks.push({ kind: "text", tone: "warn", text: TEXT.feedbackInvalid });
      o.blocks.push({ kind: "feedback", id: "feedback" });
      return [o];
    }
    S.feedbackGiven = true;
    track("csat", { rating: r }); // o comentário nunca entra nos eventos
    const o = out();
    o.blocks.push({ kind: "text", text: TEXT.feedbackThanks(r, Boolean(String(comment || "").trim())) });
    o.quick = [...resumeQuick(), ...MENU];
    return [o];
  }

  /* ============================== AÇÕES ============================== */
  async function handleAction(action, p) {
    switch (action) {
      case "menu":
        track("intent", { intent: "menu_" + p.item });
        if (p.item === "availability") return startBooking();
        if (p.item === "track") return startTrack({ ref: p.ref });
        if (p.item === "region") return regionInfo();
        if (p.item === "human") return handoff("explicit");
        if (p.item === "plan") return startPlan();
        if (p.item === "home") return simple(TEXT.home, MENU);
        return help();
      case "intent":
        track("intent", { intent: p.intent });
        return dispatchIntent(p.intent, "");
      case "kb.topic": return kbTopic(p.topic);
      case "region.poi": return regionInfo(kb.region.pois.find((x) => x.id === p.id)?.name || "");
      case "region.list": {
        const o = out();
        o.blocks.push({ kind: "pois", items: kb.region.pois.filter((x) => !x.featured).map(poiCard) });
        if (!S.shown.regionSafety) { S.shown.regionSafety = true; o.blocks.push({ kind: "notice", text: TEXT.regionSafety }); }
        o.quick = [{ label: "Criar um itinerário", action: "menu", payload: { item: "plan" } }];
        return [o];
      }
      case "resume":
        if (p.flow === "booking") {
          const st = S.booking.stage;
          if (st === "results" || st === "contact") return searchAndShow();
          if (st === "review") return review();
          return continueBooking();
        }
        if (p.flow === "plan") return S.plan.stage === "shown" ? showItinerary() : continuePlan();
        if (p.flow === "change") return startChange();
        return simple(TEXT.home, MENU);
      case "booking.search": {
        S.active = "booking";
        if (!S.booking.stage || S.booking.stage === "done") S.booking = { ...initialState().booking, stage: "dates" };
        const v = sanitizeStay(p);
        if (v.error) return invalidDates(v.error);
        const before = { checkin: S.booking.checkin, checkout: S.booking.checkout, adults: S.booking.adults, children: S.booking.children };
        Object.assign(S.booking, v.values);
        const src = p.src === "alternative" ? "alternative" : "form";
        if (before.checkin !== S.booking.checkin || before.checkout !== S.booking.checkout || !S.prov.stay) setProv("stay", src);
        if (before.adults !== S.booking.adults || before.children !== S.booking.children || !S.prov.guests) setProv("guests", src === "alternative" ? (S.prov.guests?.src || "form") : "form", S.prov.guests?.quote && src === "alternative" ? { quote: S.prov.guests.quote } : {});
        S.booking.roomId = null;
        return continueBooking();
      }
      case "booking.compare": return compareRooms();
      case "booking.select": return selectRoom(String(p.roomId));
      case "booking.edit":
        S.pending = null;
        if (p.field === "menu") {
          const o = out();
          o.blocks.push({ kind: "text", text: TEXT.editWhat });
          o.quick = [
            { label: "Datas ou ocupação", action: "booking.edit", payload: { field: "stay" } },
            { label: "Alojamento", action: "booking.search", payload: { checkin: S.booking.checkin, checkout: S.booking.checkout, adults: S.booking.adults, children: S.booking.children } },
            { label: "Nome, email ou observações", action: "booking.edit", payload: { field: "contact" } }
          ];
          return [o];
        }
        if (p.field === "contact" && S.booking.roomId) { S.booking.stage = "contact"; return selectRoomForContact(S.booking.roomId); }
        return bookingDateForm(TEXT.bookingChangeDates);
      case "booking.contact": {
        if (!S.booking.roomId) return startBooking();
        const alias = String(p.alias || "").trim().slice(0, 40);
        const email = String(p.email || "").trim().toLowerCase();
        if (!p.ack) return contactError(TEXT.contactNeedsAck);
        if (!alias) return contactError(TEXT.contactNeedsAlias);
        if (!isDemoEmail(email)) return contactError(TEXT.contactBadEmail);
        S.booking.alias = redact(alias);
        S.booking.email = email;
        S.booking.notes = redact(String(p.notes || "").trim().slice(0, 300));
        return review();
      }
      case "booking.confirm": return confirmBooking();
      case "booking.abandon":
        S.pending = null;
        S.booking = initialState().booking;
        S.active = null;
        track("flow_abandon", { flow: "booking" });
        return simple(TEXT.bookingAbandoned, MENU);
      case "retry":
        if (S.lastError?.system === "crm" && S.active === "booking" && S.booking.stage === "review") return confirmBooking();
        if (S.lastError?.system === "crm" && S.change.stage === "review") return confirmChange();
        if (S.lastError?.system === "autenticacao") return startTrack({});
        if (S.lastError?.system === "atendimento" && S.handoff) return requestHandoff();
        if (S.active === "booking" && S.booking.checkin) return continueBooking();
        return simple(TEXT.retryGeneric, MENU);
      case "auth.submit": return authenticate({ ref: p.ref, email: p.email, goal: p.goal || S.auth.formOpen || "track" });
      case "auth.logout":
        S.auth.session = null;
        S.change = initialState().change;
        if (S.active === "track" || S.active === "change") S.active = null;
        return simple(TEXT.loggedOut, MENU);
      case "track.show":
        S.pending = null;
        if (S.change.stage && S.change.stage !== "done") { S.change = initialState().change; S.active = null; }
        return S.auth.session ? showRequest() : startTrack({});
      case "change.start": return startChange();
      case "change.submit": {
        const type = ["datas", "ocupacao", "especial"].includes(p.type) ? p.type : "datas";
        return reviewChange({ type, checkin: p.checkin || null, checkout: p.checkout || null, adults: Number(p.adults) || null, children: Number(p.children) || 0, notes: String(p.notes || "").slice(0, 300) });
      }
      case "change.confirm": return confirmChange();
      case "handoff": return handoff(p.reason || "explicit", Array.isArray(p.also) ? p.also.filter((x) => HANDOFF_REASONS[x]) : []);
      case "handoff.request": return requestHandoff();
      case "handoff.confirm": return confirmHandoff();
      case "handoff.decline": return declineHandoff();
      case "plan.submit": {
        const P = S.plan;
        S.active = "plan";
        if (!P.stage) { S.plan = { ...initialState().plan, stage: "form" }; track("flow_start", { flow: "plan" }); }
        for (const k of ["days", "tripType", "interests", "mobility", "group"]) setProv(k, "form");
        const days = Math.min(Math.max(Number(p.days) || 2, 1), 4);
        Object.assign(S.plan, {
          days,
          tripType: ["romantica", "natureza", "familia", "aventura", "descanso"].includes(p.tripType) ? p.tripType : null,
          interests: Array.isArray(p.interests) ? p.interests.filter((i) => TEXT.interestLabels[i]) : [],
          mobility: ["reduzida", "moderada", "boa"].includes(p.mobility) ? p.mobility : null,
          group: ["casal", "familia", "amigos", "sozinho"].includes(p.group) ? p.group : null
        });
        return continuePlan();
      }
      case "plan.adjust": return adjustPlan(p.op);
      case "plan.form":
        if (!S.plan.stage) { S.plan = { ...initialState().plan, stage: "form" }; track("flow_start", { flow: "plan" }); }
        return planFormTurn(TEXT.planFormIntro);
      case "plan.days": {
        if (!S.plan.stage) { S.plan = { ...initialState().plan, stage: "ask" }; track("flow_start", { flow: "plan" }); }
        const d = Math.min(Math.max(Math.trunc(Number(p.days)) || 2, 1), 4);
        S.plan.days = d; setProv("days", "choice");
        return S.plan.stage === "shown" ? showItinerary(TEXT.explain.corrected(plural(d, "dia", "dias"), false)) : continuePlan();
      }
      case "plan.pref": {
        if (!S.plan.stage) { S.plan = { ...initialState().plan, stage: "ask" }; track("flow_start", { flow: "plan" }); }
        const tt = ["romantica", "natureza", "familia", "aventura", "descanso"].includes(p.tripType) ? p.tripType : null;
        const ints = Array.isArray(p.interests) ? p.interests.filter((i) => TEXT.interestLabels[i]) : [];
        const mob = ["reduzida", "moderada", "boa"].includes(p.mobility) ? p.mobility : null;
        mergePlan({ ...(tt ? { tripType: tt } : {}), ...(ints.length ? { interests: ints } : {}), ...(mob ? { mobility: mob } : {}) }, "choice");
        return continuePlan();
      }
      case "feedback.open": return feedbackPrompt(TEXT.feedbackAsk);
      case "feedback.submit": return submitFeedback(p);
      case "feedback.skip": track("feedback_skipped"); return simple(TEXT.feedbackSkipped, [...resumeQuick(), ...MENU]);
      case "reset": return reset();
      default: return notUnderstood("");
    }
  }

  function selectRoomForContact(roomId) {
    const o = out();
    o.blocks.push({ kind: "text", text: TEXT.askContact(roomById(roomId).name) });
    o.blocks.push({ kind: "contactForm", id: "contact", domain: DEMO_EMAIL_DOMAIN, demo: DEMO_IDENTITY, values: { alias: S.booking.alias, email: S.booking.email, notes: S.booking.notes } });
    return [o];
  }

  function contactError(text) {
    const o = out();
    o.blocks.push({ kind: "text", tone: "warn", text });
    o.blocks.push({ kind: "contactForm", id: "contact", domain: DEMO_EMAIL_DOMAIN, demo: DEMO_IDENTITY, values: { alias: S.booking.alias, email: S.booking.email, notes: S.booking.notes } });
    return [o];
  }

  /** Validação de parâmetros vindos da interface (nunca se confia no cliente). */
  function sanitizeStay(p) {
    const isoRe = /^\d{4}-\d{2}-\d{2}$/;
    const checkin = isoRe.test(p.checkin || "") ? p.checkin : null;
    const checkout = isoRe.test(p.checkout || "") ? p.checkout : null;
    const adults = Math.trunc(Number(p.adults));
    const children = Math.trunc(Number(p.children) || 0);
    if (!checkin || !checkout) return { error: "missing" };
    if (!(adults >= 1 && adults <= 12) || children < 0 || children > 10) return { error: "guests" };
    return { values: { checkin, checkout, adults, children } };
  }

  return {
    start, handle, reset,
    /** Estado público mínimo para a interface e os testes (sem dados pessoais). */
    snapshot: () => ({ active: S.active, bookingStage: S.booking.stage, planStage: S.plan.stage, authenticated: Boolean(S.auth.session), authLocked: S.auth.locked,
      pending: S.pending?.type || null, booking: { checkin: S.booking.checkin, checkout: S.booking.checkout, adults: S.booking.adults, children: S.booking.children, roomId: S.booking.roomId },
      plan: { days: S.plan.days, tripType: S.plan.tripType, interests: [...S.plan.interests], mobility: S.plan.mobility, group: S.plan.group } })
  };
}
