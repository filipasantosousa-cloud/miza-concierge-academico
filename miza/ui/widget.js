/* =====================================================================
   Miza · Interface de chat
   Apresentação autónoma (página inteira), com acesso imediato à conversa.
   Liga a interface ao motor determinístico; sem chamadas a APIs de IA.
   ===================================================================== */
import { createEngine, VERSION } from "../engine/engine.js";
import { createServices, evaluationTickets } from "../sim/services.js";
import { createAnalytics } from "../analytics/events.js";
import { redact } from "../engine/nlu.js";
import { KB } from "../knowledge/kb.js";
import { h, renderBlock, avatar } from "./components.js";

function sessionStore() {
  try {
    const ss = window.sessionStorage;
    ss.setItem("miza.probe", "1"); ss.removeItem("miza.probe");
    return { get: (k) => { const v = ss.getItem(k); return v == null ? null : JSON.parse(v); }, set: (k, v) => ss.setItem(k, JSON.stringify(v)), del: (k) => ss.removeItem(k) };
  } catch {
    const m = new Map();
    return { get: (k) => (m.has(k) ? JSON.parse(m.get(k)) : null), set: (k, v) => m.set(k, JSON.stringify(v)), del: (k) => m.delete(k) };
  }
}

export const localToday = () => {
  const cfg = window.__MIZA_TEST__ || {};
  if (cfg.today) return cfg.today;
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const ICON = {
  reset: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4.5h4.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  person: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 20c1.5-4 4.5-6 8-6s6.5 2 8 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  info: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 11v6M12 7.5v.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  send: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12l16-8-6 16-2.5-6.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>'
};
const svg = (s) => { const t = document.createElement("template"); t.innerHTML = s; return t.content.firstChild; };

/**
 * Monta a Miza dentro de `root`.
 * @param {HTMLElement} root
 * @param {object} [opts]
 * @param {() => void} [opts.onAbout] abre o painel «Sobre este protótipo»
 */
export function mountMiza(root, { onAbout } = {}) {
  const store = sessionStore();
  const analytics = createAnalytics(store);
  const services = createServices({ rooms: KB.hotel.rooms, store, today: localToday });
  const engine = createEngine({ kb: KB, services, today: localToday, analytics });
  const fast = Boolean((window.__MIZA_TEST__ || {}).fast) || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let busy = false;

  /* ------------------------------ estrutura ------------------------------ */
  const log = h("div", { class: "mz-log", role: "log", "aria-live": "polite", "aria-relevant": "additions", "aria-label": "Conversa com a Miza", tabindex: "0" });
  const quick = h("div", { class: "mz-quick", role: "group", "aria-label": "Respostas rápidas" });
  const input = h("textarea", { class: "mz-input", rows: 1, maxlength: 500, placeholder: "Escreva a sua mensagem…", "aria-label": "Mensagem para a Miza" });
  const sendBtn = h("button", { class: "mz-send", type: "submit", "aria-label": "Enviar mensagem" }, svg(ICON.send));
  const composer = h("form", { class: "mz-composer" }, input, sendBtn);
  const status = h("p", { class: "mz-sr", role: "status", "aria-live": "polite" });
  const iconBtn = (label, icon, onclick, extra = "") => h("button", { type: "button", class: `mz-icon-btn ${extra}`, "aria-label": label, title: label, onclick }, svg(icon));

  const resetBtn = iconBtn("Reiniciar conversa e eliminar dados da sessão", ICON.reset, () => confirmReset());

  const panel = h("section", { id: "miza-panel", class: "mz-panel", "aria-labelledby": "miza-title" },
    h("header", { class: "mz-head" },
      avatar("mz-avatar"),
      h("div", { class: "mz-id" },
        h("div", { class: "mz-name-row" }, h("h2", { id: "miza-title" }, "Miza"), h("p", { class: "mz-tagline" }, "A Freita começa aqui!")),
        h("p", { class: "mz-ai" }, h("span", { class: "mz-dot", "aria-hidden": "true" }), "Concierge digital — Serra da Freita")),
      h("div", { class: "mz-head-actions" },
        iconBtn("Falar com a equipa", ICON.person, () => send({ type: "action", action: "handoff", payload: { reason: "explicit" } }, "Falar com a equipa")),
        resetBtn,
        onAbout ? iconBtn("Sobre este protótipo", ICON.info, () => onAbout(), "mz-only-narrow") : null)),
    log, status, quick, composer,
    h("footer", { class: "mz-foot" },
      h("span", {}, `Miza ${VERSION.split(".").slice(0, 2).join(".")} · Sem IA generativa · Protótipo académico não oficial · ISVOUGA`),
      h("button", { type: "button", class: "mz-linkbtn", onclick: () => send({ type: "action", action: "feedback.open" }, "Avaliar a conversa") }, "Avaliar conversa")));

  root.append(panel);

  // Confirmação dentro do próprio painel, sem window.confirm(): em páginas incorporadas (iframes com
  // sandbox, como a pré-visualização) as caixas de diálogo nativas podem ser bloqueadas e o botão
  // deixaria de responder.
  let resetBar = null;
  function closeResetBar(focusBack = true) {
    if (!resetBar) return;
    resetBar.remove();
    resetBar = null;
    if (focusBack) resetBtn.focus();
  }
  function confirmReset(ask = true) {
    if (!ask) return doReset();
    if (resetBar) { resetBar.querySelector(".mz-primary").focus(); return; }
    const yes = h("button", { type: "button", class: "mz-btn mz-primary", onclick: () => doReset() }, "Reiniciar");
    const no = h("button", { type: "button", class: "mz-btn mz-ghost", onclick: () => closeResetBar() }, "Cancelar");
    resetBar = h("div", { class: "mz-resetbar", role: "alertdialog", "aria-modal": "false", "aria-labelledby": "mz-reset-q", onkeydown: (e) => { if (e.key === "Escape") closeResetBar(); } },
      h("p", { id: "mz-reset-q" }, "Reiniciar a conversa? Os dados desta sessão serão eliminados."),
      h("div", { class: "mz-actions" }, yes, no));
    panel.querySelector(".mz-head").after(resetBar);
    yes.focus();
  }
  function doReset() {
    closeResetBar(false);
    log.replaceChildren();
    quick.replaceChildren();
    renderTurns(engine.reset(), true);
    status.textContent = "Conversa reiniciada.";
    if (document.activeElement === document.body) resetBtn.focus();
  }

  /* ------------------------------ mensagens ------------------------------ */
  function userBubble(text) {
    log.append(h("div", { class: "mz-msg mz-user" }, h("p", {}, h("span", { class: "mz-sr" }, "Você: "), redact(text))));
    scroll();
  }

  function scroll() { requestAnimationFrame(() => { log.scrollTop = log.scrollHeight; }); }

  function retireOld() {
    quick.replaceChildren();
    log.querySelectorAll(".mz-msg.mz-bot.is-current").forEach((m) => m.classList.remove("is-current"));
  }

  function renderTurns(turns) {
    retireOld();
    let lastQuick = [];
    let first = null;
    for (const t of turns) {
      if (!t.blocks.length) continue;
      // formulários e resumos antigos do mesmo tipo deixam de estar ativos
      for (const b of t.blocks) if (b.id) log.querySelectorAll(`[data-form-id="${b.id}"]`).forEach(disableEl);
      const els = t.blocks.map((b) => { const el = renderBlock(b, ctx); if (b.id) el.dataset.formId = b.id; return el; });
      const msg = h("div", { class: "mz-msg mz-bot is-current" },
        avatar("mz-avatar mz-avatar-sm"),
        h("div", { class: "mz-bubble" }, h("span", { class: "mz-sr" }, "Miza: "), els));
      log.append(msg);
      first = first || msg;
      if (t.quick?.length) lastQuick = t.quick;
    }
    lastQuick.forEach((q) => quick.append(h("button", { type: "button", class: "mz-chip", onclick: () => q.action ? send({ type: "action", action: q.action, payload: q.payload || {} }, q.label) : send({ type: "text", text: q.text }, q.text) }, q.label)));
    // Mostra o início da nova resposta (não o fim), para ser lida do princípio
    requestAnimationFrame(() => {
      const prev = first?.previousElementSibling;
      const target = prev && prev.classList.contains("mz-user") ? prev : first;
      log.scrollTop = target ? Math.max(target.offsetTop - 8, 0) : log.scrollHeight;
    });
  }

  function disableEl(el) {
    el.classList.add("is-done");
    el.querySelectorAll("input,select,textarea,button").forEach((x) => { x.disabled = true; });
  }

  const ctx = {
    act(action, payload, label, ev, container) {
      if (busy) return;
      if (container) disableEl(container);
      send({ type: "action", action, payload }, label);
    }
  };

  async function send(msg, label) {
    if (busy) return;
    busy = true;
    composer.classList.add("is-busy");
    sendBtn.disabled = true;
    if (label) userBubble(label);
    quick.replaceChildren();
    const typing = h("div", { class: "mz-msg mz-bot mz-typing-row" }, avatar("mz-avatar mz-avatar-sm"),
      h("div", { class: "mz-typing", "aria-label": "A Miza está a processar" }, h("i"), h("i"), h("i")));
    log.append(typing);
    status.textContent = "A Miza está a processar…";
    scroll();
    let turns;
    try {
      const [res] = await Promise.all([engine.handle(msg), new Promise((r) => setTimeout(r, fast ? 0 : 350 + Math.random() * 300))]);
      turns = res;
    } catch {
      turns = [{ blocks: [{ kind: "error", title: "Falha técnica", text: "Ocorreu um erro inesperado na interface. Tente novamente ou contacte a equipa do hotel." }], quick: [{ label: "Falar com a equipa", action: "handoff", payload: { reason: "tech_failure" } }] }];
    }
    typing.remove();
    renderTurns(turns);
    status.textContent = "Nova resposta da Miza.";
    busy = false;
    composer.classList.remove("is-busy");
    sendBtn.disabled = false;
  }

  composer.addEventListener("submit", (e) => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text || busy) return;
    input.value = "";
    autosize();
    send({ type: "text", text }, text);
  });
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); composer.requestSubmit(); }
  });
  const autosize = () => { input.style.height = "auto"; input.style.height = Math.min(input.scrollHeight, 120) + "px"; };
  input.addEventListener("input", autosize);

  // Pontos de entrada a partir da página (ex.: atalhos no painel lateral)
  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-miza]");
    if (!t) return;
    e.preventDefault();
    const [action, item] = t.dataset.miza.split(":");
    send({ type: "action", action, payload: action === "menu" ? { item } : action === "kb.topic" ? { topic: item } : {} }, t.dataset.mizaLabel || t.textContent.trim());
    input.focus();
  });

  // Acesso imediato à conversa: a mensagem de boas-vindas é apresentada ao carregar
  renderTurns(engine.start());

  const api = {
    analytics, services, engine, version: VERSION,
    tickets: () => evaluationTickets(store),
    /** Usado pelos cenários de teste do modo de avaliação. */
    say: (text) => send({ type: "text", text }, text),
    act: (action, payload = {}, label = null) => send({ type: "action", action, payload }, label),
    reset: () => confirmReset(false),
    isBusy: () => busy,
    focus: () => input.focus()
  };
  window.miza = api;
  return api;
}
