/* =====================================================================
   Miza v1.0 · Modo de avaliação (separado da conversa)
   Mostra os eventos anónimos da sessão e os indicadores observados.
   Permite simular falhas para testar a recuperação de erros.
   ===================================================================== */
import { h } from "./components.js";
import { computeIndicators, INDICATOR_DEFINITIONS } from "../analytics/events.js";
import { SCENARIOS } from "./scenarios.js";
import { localToday } from "./widget.js";

const LABELS = {
  session_start: "Início de sessão", session_reset: "Reinício da conversa", intent: "Intenção identificada", clarification: "Pedido de clarificação",
  fallback: "Resposta de contingência", flow_start: "Fluxo iniciado", flow_complete: "Fluxo concluído", flow_abandon: "Fluxo abandonado",
  booking_submitted: "Pedido de reserva simulado submetido", change_submitted: "Solicitação de alteração submetida", compare: "Comparação de alojamentos",
  no_availability: "Sem disponibilidade", validation_error: "Erro de validação", auth_success: "Autenticação simulada válida", auth_failed: "Autenticação falhada",
  handoff: "Encaminhamento humano", handoff_ticket: "Pedido de assistência (ticket simulado)", tech_failure: "Falha técnica", test_failure_armed: "Falha de teste ativada", guardrail: "Guardrail aplicado",
  kb_answer: "Resposta da base de conhecimento", itinerary_shown: "Itinerário apresentado", plan_adjust: "Itinerário ajustado", csat: "Avaliação de satisfação",
  feedback_skipped: "Avaliação ignorada"
};

/** Executa um cenário na conversa visível, passo a passo, como um visitante. */
export async function runScenario(miza, scenario, { pause = 500 } = {}) {
  miza.reset();
  const steps = scenario.build(localToday());
  for (const st of steps) {
    while (miza.isBusy()) await new Promise((r) => setTimeout(r, 30));
    if (st.fail) { miza.services.setFailNext(st.fail); continue; }
    await new Promise((r) => setTimeout(r, pause));
    if (st.say) await miza.say(st.say);
    else if (st.act) await miza.act(st.act, st.payload || {}, st.label);
  }
}

export function mountEvalPanel(miza, triggers) {
  const body = h("div", { class: "ev-body" });
  const dialog = h("dialog", { class: "ev-dialog", "aria-labelledby": "ev-title" },
    h("div", { class: "ev-head" }, h("h2", { id: "ev-title" }, "Modo de avaliação"),
      h("button", { type: "button", class: "ev-close", "aria-label": "Fechar modo de avaliação", onclick: () => dialog.close() }, "×")),
    h("p", { class: "ev-lead" }, "Área reservada à avaliação académica, separada da experiência do visitante. Não é um sistema real de administração nem tem autenticação. Os eventos são anónimos, ficam apenas neste separador do navegador e não são enviados para nenhum servidor: não há recolha centralizada de dados de diferentes utilizadores."),
    body);
  document.body.append(dialog);

  function render() {
    const ev = miza.analytics.events();
    const ind = computeIndicators(ev);
    const tickets = miza.tickets();
    const failSel = h("select", { id: "ev-fail", "aria-label": "Sistema a fazer falhar" },
      h("option", { value: "true" }, "Próxima operação (qualquer)"), h("option", { value: "reservas" }, "Sistema de reservas"),
      h("option", { value: "crm" }, "Registo de pedidos (CRM)"), h("option", { value: "autenticacao" }, "Autenticação"), h("option", { value: "atendimento" }, "Atendimento (pedidos de contacto)"));
    const groups = [...new Set(SCENARIOS.map((x) => x.group))];
    body.replaceChildren(
      h("h3", {}, "Cenários de teste reproduzíveis"),
      h("p", { class: "ev-note" }, "Cada cenário reinicia a conversa e envia as mensagens de um visitante ao motor real. As datas são calculadas a partir de hoje. Feche este painel para acompanhar a conversa."),
      ...groups.map((g) => h("details", { class: "ev-scen", open: g === "Conversas completas" }, h("summary", {}, g),
        h("ul", {}, SCENARIOS.filter((x) => x.group === g).map((x) => h("li", {},
          h("span", {}, x.title),
          h("button", { type: "button", class: "ev-btn", "data-scenario": x.id, onclick: () => { dialog.close(); runScenario(miza, x); } }, "Executar")))))),
      h("h3", {}, "Indicadores observados nesta sessão"),
      h("div", { class: "ev-kpis" }, ind.map((k) => h("div", { class: `ev-kpi ${k.main ? "is-main" : ""}` },
        h("span", { class: "ev-kpi-name" }, k.name, k.main ? " · principal" : ""),
        h("strong", {}, k.value == null ? "—" : `${k.value}%`),
        h("span", { class: "ev-kpi-detail" }, k.detail),
        h("span", { class: "ev-kpi-detail" }, `Meta proposta: ${k.target}`)))),
      h("p", { class: "ev-note" }, "Valores observados apenas nesta sessão de demonstração. As metas são propostas no documento do grupo e só podem ser validadas numa implementação real. Pedidos simulados não são conversões comerciais."),
      h("details", { class: "ev-scen" }, h("summary", {}, "Fórmulas, fontes de dados e condições de medição"),
        h("div", { class: "ev-table-wrap" }, h("table", {}, h("thead", {}, h("tr", {}, h("th", {}, "Indicador"), h("th", {}, "Fórmula no protótipo"), h("th", {}, "Medição numa implementação real"))),
          h("tbody", {}, INDICATOR_DEFINITIONS.map((d) => h("tr", {}, h("td", {}, d.name), h("td", {}, d.prototype), h("td", {}, d.real))))))),
      h("h3", {}, `Pedidos de contacto da equipa · tickets simulados (${tickets.length})`),
      h("p", { class: "ev-note" }, "Demonstração conceptual de uma futura integração com CRM, email ou sistema de atendimento. Os tickets e alertas existem apenas neste separador do navegador: nenhuma mensagem foi enviada e a equipa do hotel não foi notificada."),
      tickets.length ? h("div", { class: "ev-tickets" }, [...tickets].reverse().map((t) => h("article", { class: "ev-ticket" },
        h("div", { class: "ev-row ev-between" }, h("strong", {}, t.ref), h("span", { class: "ev-kpi-detail" }, `${t.statusLabel} · ${new Date(t.createdAt).toLocaleString("pt-PT")}`)),
        h("p", { class: "ev-note" }, `Motivo: ${t.reasonLabel}${t.requestRef ? ` · Pedido: ${t.requestRef}` : ""}`),
        h("details", { class: "ev-scen" }, h("summary", {}, "Alerta interno simulado"),
          h("dl", { class: "ev-alert" },
            h("dt", {}, "Canal"), h("dd", {}, t.alert.channel),
            h("dt", {}, "Destino"), h("dd", {}, t.alert.to),
            h("dt", {}, "Assunto"), h("dd", {}, t.alert.subject),
            h("dt", {}, "Estado do envio"), h("dd", {}, "Não enviado (simulação)")),
          h("pre", { class: "ev-pre" }, t.alert.body))))) : h("p", { class: "ev-note" }, "Ainda não há pedidos de contacto nesta sessão. Experimente o cenário J3."),
      h("h3", {}, "Testes de robustez"),
      h("div", { class: "ev-row" }, failSel,
        h("button", { type: "button", class: "ev-btn", onclick: () => { const v = failSel.value; miza.services.setFailNext(v === "true" ? true : v); flash("Falha ativada para a próxima operação do sistema escolhido."); } }, "Simular falha"),
        h("button", { type: "button", class: "ev-btn ev-ghost", onclick: () => { miza.services.clearFail(); flash("Simulação de falha desativada."); } }, "Desativar")),
      h("p", { class: "ev-flash", role: "status" }),
      h("div", { class: "ev-row ev-between" }, h("h3", {}, `Eventos (${ev.length})`),
        h("button", { type: "button", class: "ev-btn ev-ghost", onclick: () => { if (confirm("Apagar os eventos desta sessão?")) miza.analytics.clear(); } }, "Apagar eventos")),
      h("div", { class: "ev-table-wrap", tabindex: "0", role: "region", "aria-label": "Eventos" },
        h("table", {}, h("thead", {}, h("tr", {}, h("th", {}, "Hora"), h("th", {}, "Evento"), h("th", {}, "Detalhe"))),
          h("tbody", {}, [...ev].reverse().map((e) => h("tr", {},
            h("td", {}, new Date(e.t).toLocaleTimeString("pt-PT")),
            h("td", {}, LABELS[e.type] || e.type),
            h("td", {}, Object.entries(e).filter(([k]) => !["t", "type"].includes(k)).map(([k, v]) => `${k}: ${v}`).join(" · ") || "—")))))));
  }
  function flash(t) { const f = body.querySelector(".ev-flash"); if (f) f.textContent = t; }
  miza.analytics.onChange(() => { if (dialog.open) render(); });
  const open = () => { render(); dialog.showModal(); };
  for (const t of [].concat(triggers)) t?.addEventListener("click", (e) => { e.preventDefault(); open(); });
  if (location.hash === "#avaliacao") open();
  return { open };
}
