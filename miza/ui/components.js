/* =====================================================================
   Miza v2.1 · Componentes de interface
   Cada bloco produzido pelo motor tem um componente. Todo o texto é
   inserido como texto (nunca como HTML), exceto o negrito controlado.
   ===================================================================== */

/** Avatar da Miza: logótipo fornecido pelo grupo, guardado localmente (assets/). */
export const LOGO_SRC = "assets/miza-avatar.png";
export function avatar(cls = "mz-avatar") {
  return h("div", { class: cls, "aria-hidden": "true" }, h("img", { src: LOGO_SRC, alt: "", width: 44, height: 44, decoding: "async" }));
}

/** Criação de elementos. Filhos string viram nós de texto. */
export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === "class") el.className = v;
    else if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2), v);
    else if (k === "dataset") Object.assign(el.dataset, v);
    else if (v === true) el.setAttribute(k, "");
    else el.setAttribute(k, String(v));
  }
  for (const c of children.flat(Infinity)) {
    if (c == null || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

/** Texto com **negrito** e quebras de linha, sem HTML arbitrário. */
export function rich(text) {
  const frag = document.createDocumentFragment();
  String(text).split("\n").forEach((line, i) => {
    if (i) frag.append(document.createElement("br"));
    line.split(/(\*\*[^*]+\*\*)/g).forEach((part) => {
      if (/^\*\*[^*]+\*\*$/.test(part)) frag.append(h("strong", {}, part.slice(2, -2)));
      else if (part) frag.append(document.createTextNode(part));
    });
  });
  return frag;
}

const safeUrl = (u) => (/^https:\/\//.test(u) ? u : null);

/** Fontes discretas e expansíveis: só as relevantes para o bloco, sem repetições. */
function sourcesList(sources, label = "Consultar fontes") {
  const seen = new Set();
  const uniq = (sources || []).filter((s) => s && !seen.has(s.url || s.title) && seen.add(s.url || s.title));
  if (!uniq.length) return null;
  return h("details", { class: "mz-sources" },
    h("summary", {}, uniq.length > 1 ? `${label} (${uniq.length})` : label),
    h("ul", {}, uniq.map((s) => h("li", {},
      safeUrl(s.url) ? h("a", { href: s.url, target: "_blank", rel: "noopener noreferrer" }, s.title) : s.title,
      s.consulted ? h("span", { class: "mz-muted" }, ` · consultado em ${fmt(s.consulted)}`) : null))));
}
const fmt = (iso) => iso.split("-").reverse().join("/");

function badge(text, kind = "") { return h("span", { class: `mz-badge ${kind}` }, text); }

/**
 * Visual do cartão: fotografia autorizada (com crédito) ou, sem ela, um cartão ilustrado
 * com o traço da Miza e as cores da zona. Nunca uma imagem genérica no lugar do local real.
 */
const ZONE_LABEL = { hotel: "Hotel Rural da Freita", freita: "Serra da Freita", paiva: "Vale do Paiva", arouca: "Vila de Arouca" };
function visual(item, zone = "hotel", overlay = {}) {
  const over = (overlay.kicker || overlay.title || overlay.badge)
    ? h("div", { class: "mz-visual-over" },
        overlay.badge || null,
        overlay.kicker ? h("span", { class: "mz-visual-kicker" }, overlay.kicker) : null,
        overlay.title ? h("h3", { class: "mz-visual-title" }, overlay.title) : null)
    : null;
  if (item.photo?.src) {
    return h("figure", { class: "mz-visual mz-photo" },
      h("img", { src: item.photo.src, alt: item.photo.alt || item.name, loading: "lazy", decoding: "async", width: 640, height: 400 }),
      over,
      item.photo.credit ? h("figcaption", {}, item.photo.credit) : null);
  }
  return h("div", { class: `mz-visual mz-illus mz-zone-${zone}${over ? " has-over" : ""}` },
    h("img", { src: LOGO_SRC, alt: "", class: "mz-illus-mark", decoding: "async", "aria-hidden": "true" }),
    h("span", { class: "mz-illus-name", "aria-hidden": "true" }, ZONE_LABEL[zone] || ""),
    over);
}

/** Carrossel horizontal acessível: deslize, setas do teclado e botões anterior/seguinte. */
function carousel(label, cards) {
  const track = h("div", { class: "mz-carousel", role: "list", "aria-label": label, tabindex: "0" }, cards);
  if (cards.length < 2) return track;
  const step = (dir) => track.scrollBy({ left: dir * Math.max(track.clientWidth * 0.8, 220), behavior: "smooth" });
  track.addEventListener("keydown", (e) => { if (e.key === "ArrowRight") { e.preventDefault(); step(1); } if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); } });
  const prev = h("button", { type: "button", class: "mz-car-btn", "aria-label": "Anterior", onclick: () => step(-1) }, "‹");
  const next = h("button", { type: "button", class: "mz-car-btn", "aria-label": "Seguinte", onclick: () => step(1) }, "›");
  const count = h("span", { class: "mz-car-count mz-small mz-muted" }, `${cards.length} opções · deslize para ver todas`);
  const sync = () => { prev.disabled = track.scrollLeft < 8; next.disabled = track.scrollLeft + track.clientWidth > track.scrollWidth - 8; };
  track.addEventListener("scroll", sync, { passive: true });
  requestAnimationFrame(sync);
  return h("div", { class: "mz-car" }, track, h("div", { class: "mz-car-nav" }, count, h("span", { class: "mz-car-arrows" }, prev, next)));
}

function details(summary, ...body) {
  return h("details", { class: "mz-more" }, h("summary", {}, summary), h("div", { class: "mz-more-body" }, body));
}

function roomBody(r) {
  return [
    r.summary ? h("p", { class: "mz-small" }, r.summary) : null,
    r.features?.length ? h("ul", { class: "mz-chips-list", "aria-label": "Equipamento indicado pelo hotel" }, r.features.map((f) => h("li", {}, f))) : null,
    r.pending ? h("p", { class: "mz-small mz-muted" }, r.pending) : null
  ];
}

function roomMore(r) {
  return details("Ver detalhes",
    r.inspiration ? h("p", { class: "mz-small" }, r.inspiration) : null,
    r.priceTable?.length ? h("div", {}, h("p", { class: "mz-small" }, h("strong", {}, "Preçário publicado na página do quarto")),
      h("dl", { class: "mz-mini-dl" }, r.priceTable.map((x) => [h("dt", {}, x.label), h("dd", {}, x.value)]))) : null,
    r.capacityNote ? h("p", { class: "mz-small mz-muted" }, r.capacityNote) : null,
    r.breakdownLabel ? h("p", { class: "mz-small" }, h("strong", {}, "Como é calculada a estimativa: "), r.breakdownLabel) : null,
    sourcesList(r.sources));
}

/* --------------------------- componentes --------------------------- */
const C = {};

C.text = (b) => h("p", { class: `mz-text ${b.tone === "warn" ? "mz-warn" : ""}` }, rich(b.text));

C.notice = (b) => h("p", { class: "mz-notice", role: "note" }, h("span", { class: "mz-notice-icon", "aria-hidden": "true" }, "i"), h("span", {}, b.text));

C.list = (b) => h("div", { class: "mz-card" }, h("p", { class: "mz-card-title" }, b.title), h("ul", { class: "mz-list" }, b.items.map((i) => h("li", {}, i))));

C.error = (b, ctx) => h("div", { class: "mz-card mz-error", role: "alert" }, h("p", { class: "mz-card-title" }, b.title), h("p", {}, b.text));

C.info = (b) => h("article", { class: "mz-card mz-info" },
  h("div", { class: "mz-card-head" }, h("h3", { class: "mz-card-title" }, b.title), badge("Informação validada", "ok")),
  b.text ? h("p", {}, rich(b.text)) : null,
  b.facts?.length ? h("ul", { class: "mz-list" }, b.facts.map((f) => h("li", {}, f))) : null,
  b.unknown ? h("p", { class: "mz-muted mz-small" }, b.unknown) : null,
  sourcesList(b.sources));

C.roomInfo = (b, ctx) => carousel("Alojamentos do hotel", b.rooms.map((r) => h("article", { class: "mz-card mz-room", role: "listitem" },
  visual(r, "hotel", { kicker: "Quarto", title: r.name }),
  h("div", { class: "mz-card-body" },
    roomBody(r),
    r.priceFromLabel ? h("div", { class: "mz-pricebar" },
      h("div", { class: "mz-pricebar-text" },
        h("span", { class: "mz-price-label" }, "Preço de referência"),
        h("p", { class: "mz-refprice" }, h("strong", {}, r.priceFromLabel)))) : null,
    roomMore(r)))));

C.rooms = (b, ctx) => carousel("Alojamentos disponíveis", b.options.map((r) => h("article", { class: "mz-card mz-room", role: "listitem" },
  visual(r, "hotel", { title: r.name, badge: badge("Disponível · simulação", "sim") }),
  h("div", { class: "mz-card-body" },
    roomBody(r),
    h("p", { class: "mz-capacity mz-small mz-muted" }, `Até ${r.capacity} pessoa${r.capacity > 1 ? "s" : ""} (capacidade simulada)`),
    h("div", { class: "mz-pricebar" },
      h("div", { class: "mz-pricebar-text" },
        h("span", { class: "mz-price-label" }, "Preço de referência"),
        h("p", { class: "mz-refprice" }, h("strong", {}, r.priceFromLabel)),
        h("p", { class: "mz-price" }, h("strong", {}, r.totalLabel), h("span", { class: "mz-muted" }, ` estimativa simulada · ${r.nights} noite${r.nights > 1 ? "s" : ""}`)))),
    h("div", { class: "mz-card-actions" },
      h("button", { class: "mz-btn mz-primary", type: "button", onclick: (e) => ctx.act("booking.select", { roomId: r.roomId }, `Escolher ${r.name}`, e) }, "Escolher este alojamento")),
    roomMore(r)))));

C.compare = (b, ctx) => {
  const attrs = b.attributes || [];
  return h("div", { class: "mz-card mz-compare" },
    h("p", { class: "mz-card-title" }, "Comparação de alojamentos"),
    h("div", { class: "mz-table-wrap", tabindex: "0", role: "region", "aria-label": "Tabela de comparação" },
      h("table", {},
        h("thead", {}, h("tr", {}, h("th", { scope: "col" }, ""), b.rows.map((r) => h("th", { scope: "col" }, r.name)))),
        h("tbody", {},
          attrs.map((a) => h("tr", {}, h("th", { scope: "row" }, a.label), b.rows.map((r) => h("td", {}, a.key === "capacity" ? `Até ${r.capacity}` : (r.features || []).some((f) => a.match.test(f)) ? "Sim" : "—")))),
          h("tr", {}, h("th", { scope: "row" }, "Preço de referência"), b.rows.map((r) => h("td", {}, r.priceFromLabel))),
          h("tr", {}, h("th", { scope: "row" }, "Estimativa total (simulada)"), b.rows.map((r) => h("td", {}, h("strong", {}, r.totalLabel)))),
          h("tr", {}, h("th", { scope: "row" }, "Média por noite (simulada)"), b.rows.map((r) => h("td", {}, r.perNightLabel)))))),
    h("p", { class: "mz-muted mz-small" }, "«—» significa que a característica não consta das fontes consultadas, não que não exista."));
};

function field(label, input, hint) {
  const id = input.id;
  return h("div", { class: "mz-field" }, h("label", { for: id }, label), input, hint ? h("span", { class: "mz-hint", id: id + "-hint" }, hint) : null);
}
let uid = 0;
const nid = (p) => `${p}-${++uid}`;

function stepper(name, label, value, min, max) {
  const id = nid(name);
  const input = h("input", { id, name, type: "number", inputmode: "numeric", min, max, value, required: true });
  const dec = h("button", { type: "button", class: "mz-step", "aria-label": `Diminuir ${label.toLowerCase()}`, onclick: () => { input.value = Math.max(min, (+input.value || 0) - 1); } }, "−");
  const inc = h("button", { type: "button", class: "mz-step", "aria-label": `Aumentar ${label.toLowerCase()}`, onclick: () => { input.value = Math.min(max, (+input.value || 0) + 1); } }, "+");
  return h("div", { class: "mz-field" }, h("label", { for: id }, label), h("div", { class: "mz-stepper" }, dec, input, inc));
}

C.stayForm = (b, ctx) => {
  const ci = h("input", { id: nid("checkin"), name: "checkin", type: "date", min: b.min, max: b.max, value: b.values.checkin || "", required: true });
  const co = h("input", { id: nid("checkout"), name: "checkout", type: "date", min: b.min, max: b.max, value: b.values.checkout || "", required: true });
  ci.addEventListener("change", () => { co.min = ci.value || b.min; });
  const form = h("form", { class: "mz-card mz-form", "aria-label": "Datas e ocupação", novalidate: true },
    h("div", { class: "mz-row" }, field("Chegada", ci), field("Partida", co)),
    h("div", { class: "mz-row" }, stepper("adults", "Adultos", b.values.adults ?? 2, 1, 12), stepper("children", "Crianças", b.values.children ?? 0, 0, 10)),
    h("p", { class: "mz-form-error", role: "alert", hidden: true }),
    h("button", { class: "mz-btn mz-primary", type: "submit" }, "Ver disponibilidade"));
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const err = form.querySelector(".mz-form-error");
    if (!fd.get("checkin") || !fd.get("checkout")) { err.textContent = "Indique as datas de chegada e de partida."; err.hidden = false; return; }
    const p = { checkin: fd.get("checkin"), checkout: fd.get("checkout"), adults: +fd.get("adults"), children: +fd.get("children") };
    ctx.act("booking.search", p, `${fmt(p.checkin)} → ${fmt(p.checkout)} · ${p.adults} adulto${p.adults > 1 ? "s" : ""}${p.children ? ` e ${p.children} criança${p.children > 1 ? "s" : ""}` : ""}`, e, form);
  });
  return form;
};

C.contactForm = (b, ctx) => {
  const alias = h("input", { id: nid("alias"), name: "alias", type: "text", maxlength: 40, autocomplete: "off", value: b.values.alias || "", placeholder: "Ex.: Ana Demo" });
  const email = h("input", { id: nid("email"), name: "email", type: "email", autocomplete: "off", value: b.values.email || "", placeholder: `nome.demo@${b.domain}`, "aria-describedby": "" });
  const notes = h("textarea", { id: nid("notes"), name: "notes", rows: 2, maxlength: 300, placeholder: "Opcional. Não inclua dados pessoais ou de saúde." }, b.values.notes || "");
  const ackId = nid("ack");
  const form = h("form", { class: "mz-card mz-form", "aria-label": "Dados do pedido de reserva", novalidate: true },
    b.demo ? h("button", { type: "button", class: "mz-btn mz-ghost mz-small mz-fill", onclick: () => { alias.value = b.demo.alias; email.value = b.demo.email; form.querySelector("input[name=ack]").checked = true; alias.focus(); } }, "Usar identidade de demonstração") : null,
    field("Nome do hóspede", alias),
    field("Endereço de email", email, `Demonstração: use um email fictício terminado em @${b.domain} (ex.: ${b.demo ? b.demo.email : `ana.demo@${b.domain}`}).`),
    field("Observações (opcional)", notes),
    h("div", { class: "mz-check" }, h("input", { type: "checkbox", id: ackId, name: "ack" }), h("label", { for: ackId }, "Confirmo que utilizo dados fictícios (demonstração).")),
    h("p", { class: "mz-form-error", role: "alert", hidden: true }),
    h("button", { class: "mz-btn mz-primary", type: "submit" }, "Rever pedido"));
  email.setAttribute("aria-describedby", email.id + "-hint");
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const err = form.querySelector(".mz-form-error");
    const em = String(fd.get("email") || "").trim();
    if (!String(fd.get("alias") || "").trim()) { err.textContent = "Indique, por favor, o nome do hóspede."; err.hidden = false; return; }
    if (!new RegExp(`@${b.domain.replace(".", "\\.")}$`, "i").test(em)) { err.textContent = `Use um email fictício terminado em @${b.domain}.`; err.hidden = false; return; }
    if (!fd.get("ack")) { err.textContent = "Confirme que utiliza dados fictícios (demonstração)."; err.hidden = false; return; }
    ctx.act("booking.contact", { alias: fd.get("alias"), email: em, notes: fd.get("notes"), ack: true }, "Dados de contacto enviados (demonstração)", e, form);
  });
  return form;
};

C.summary = (b, ctx) => {
  const card = h("section", { class: "mz-card mz-summary", "aria-label": b.title },
    h("h3", { class: "mz-card-title" }, b.title),
    h("dl", {}, b.rows.map(([k, v]) => [h("dt", {}, k), h("dd", {}, v)])),
    h("p", { class: "mz-small mz-muted" }, b.note));
  const actions = h("div", { class: "mz-actions" }, b.actions.map((a) => h("button", { type: "button", class: `mz-btn ${a.primary ? "mz-primary" : "mz-ghost"}`,
    onclick: (e) => ctx.act(a.action, a.payload || {}, a.label, e, card) }, a.label)));
  card.append(actions);
  return card;
};

C.success = (b) => h("section", { class: "mz-card mz-success", role: "status" },
  h("div", { class: "mz-card-head" }, h("h3", { class: "mz-card-title" }, b.title), badge("Simulado", "sim")),
  h("p", {}, b.text),
  h("dl", {}, b.rows.map(([k, v]) => [h("dt", {}, k), h("dd", {}, v)])),
  h("p", { class: "mz-small mz-demo" }, b.demo));

C.authForm = (b, ctx) => {
  const ref = h("input", { id: nid("ref"), name: "ref", type: "text", autocomplete: "off", spellcheck: "false", value: b.values.ref || "", placeholder: "MZ-2026-0417", maxlength: 14 });
  const email = h("input", { id: nid("authemail"), name: "email", type: "email", autocomplete: "off", placeholder: `nome.demo@${b.domain}` });
  const form = h("form", { class: "mz-card mz-form mz-auth", "aria-label": "Validação de titularidade (simulada)", novalidate: true },
    h("div", { class: "mz-card-head" }, h("h3", { class: "mz-card-title" }, "Validar titularidade"), badge("Autenticação simulada", "sim")),
    field("Referência do pedido", ref),
    field("Email associado ao pedido", email),
    b.demo?.length ? h("div", { class: "mz-demo-fill" }, h("span", { class: "mz-small mz-muted" }, "Pedidos fictícios de demonstração:"),
      b.demo.map((d) => h("button", { type: "button", class: "mz-btn mz-ghost mz-small mz-fill", onclick: () => { ref.value = d.ref; email.value = d.email; ref.focus(); } }, `${d.ref} · ${d.alias}`))) : null,
    h("p", { class: "mz-form-error", role: "alert", hidden: true }),
    h("button", { class: "mz-btn mz-primary", type: "submit" }, "Validar e consultar"));
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const err = form.querySelector(".mz-form-error");
    if (!String(fd.get("ref")).trim() || !String(fd.get("email")).trim()) { err.textContent = "Preencha a referência e o email."; err.hidden = false; return; }
    ctx.act("auth.submit", { ref: fd.get("ref"), email: fd.get("email"), goal: b.goal }, "Dados de validação enviados", e, form);
  });
  return form;
};

C.request = (b) => h("section", { class: "mz-card mz-request", "aria-label": `Pedido ${b.ref}` },
  h("div", { class: "mz-card-head" }, h("h3", { class: "mz-card-title" }, `Pedido ${b.ref}`), badge(b.statusLabel, b.status === "confirmada" ? "ok" : "pending")),
  h("dl", {}, b.rows.map(([k, v]) => [h("dt", {}, k), h("dd", {}, v)])),
  b.changes.length ? h("div", {}, h("p", { class: "mz-small" }, h("strong", {}, "Solicitações registadas")),
    h("ul", { class: "mz-list" }, b.changes.map((c) => h("li", {}, `${c.ref} · ${c.label} · ${c.status}`)))) : null,
  h("p", { class: "mz-small mz-demo" }, "Dados fictícios de demonstração."));

C.changeForm = (b, ctx) => {
  const typeId = nid("type");
  const type = h("select", { id: typeId, name: "type" },
    h("option", { value: "datas" }, "Alterar datas"), h("option", { value: "ocupacao" }, "Alterar ocupação"), h("option", { value: "especial" }, "Pedido especial"));
  type.value = b.values.type || "datas";
  const ci = h("input", { id: nid("nci"), name: "checkin", type: "date", min: b.min, max: b.max, value: b.values.checkin || "" });
  const co = h("input", { id: nid("nco"), name: "checkout", type: "date", min: b.min, max: b.max, value: b.values.checkout || "" });
  const dates = h("div", { class: "mz-row", dataset: { for: "datas" } }, field("Nova chegada", ci), field("Nova partida", co));
  const occ = h("div", { class: "mz-row", dataset: { for: "ocupacao" } }, stepper("adults", "Adultos", b.values.adults || 2, 1, 12), stepper("children", "Crianças", b.values.children || 0, 0, 10));
  const notes = h("textarea", { id: nid("cnotes"), name: "notes", rows: 2, maxlength: 300, placeholder: "Descreva o pedido. Não inclua dados pessoais ou de saúde." });
  const notesF = h("div", { dataset: { for: "especial" } }, field("Descrição", notes));
  const sync = () => { for (const el of [dates, occ, notesF]) el.hidden = el.dataset.for !== type.value; };
  type.addEventListener("change", sync);
  sync();
  const form = h("form", { class: "mz-card mz-form", "aria-label": "Solicitação de alteração", novalidate: true },
    field("Tipo de alteração", type), dates, occ, notesF,
    h("p", { class: "mz-form-error", role: "alert", hidden: true }),
    h("button", { class: "mz-btn mz-primary", type: "submit" }, "Rever solicitação"));
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    ctx.act("change.submit", { type: fd.get("type"), checkin: fd.get("checkin"), checkout: fd.get("checkout"), adults: fd.get("adults"), children: fd.get("children"), notes: fd.get("notes") }, "Solicitação de alteração preenchida", e, form);
  });
  return form;
};

/** Lista dos contactos oficiais validados (contacto direto com o hotel). */
function contactList(c) {
  return h("ul", { class: "mz-contacts" },
    (c.items || []).map((it) => h("li", {}, h("span", { class: "mz-muted" }, it.label + ": "),
      it.href ? h("a", { href: it.href, ...(it.href.startsWith("https") ? { target: "_blank", rel: "noopener noreferrer" } : {}) }, it.value) : it.value, it.note ? h("span", { class: "mz-muted mz-small" }, ` (${it.note})`) : null)));
}

C.contacts = (b) => h("section", { class: "mz-card mz-handoff", "aria-label": "Contactos oficiais do hotel" },
  h("h3", { class: "mz-card-title" }, "Contactos oficiais do hotel"),
  contactList(b.contacts),
  sourcesList(b.contacts.sources, "Fontes dos contactos"));

/** Momento 1 do encaminhamento: proposta de assistência e confirmação expressa, num só cartão. */
C.handoff = (b, ctx) => {
  const card = h("section", { class: "mz-card mz-handoff", "aria-label": "Pedido de assistência" },
    h("div", { class: "mz-card-head" }, h("h3", { class: "mz-card-title" }, "Pedido de assistência"), badge("Demonstração", "sim")),
    h("dl", { class: "mz-mini-dl" },
      h("dt", {}, "Motivo"), h("dd", {}, b.topic),
      ...(b.requestRef ? [h("dt", {}, "Pedido associado"), h("dd", {}, b.requestRef)] : [])),
    details("O que fica registado", h("ul", { class: "mz-list mz-small" }, b.summary.map((l) => h("li", {}, l))),
      h("p", { class: "mz-small mz-muted" }, "Sem nomes, emails ou telefones.")),
    details("Contactar o hotel diretamente", contactList(b.contacts), sourcesList(b.contacts.sources, "Fontes dos contactos")),
    h("p", { class: "mz-small mz-muted" }, b.note));
  card.append(h("div", { class: "mz-actions" },
    h("button", { type: "button", class: "mz-btn mz-primary", onclick: (e) => ctx.act("handoff.confirm", {}, "Confirmar pedido de assistência", e, card) }, "Confirmar pedido de assistência"),
    h("button", { type: "button", class: "mz-btn mz-ghost", onclick: (e) => ctx.act("handoff.decline", {}, "Agora não", e, card) }, "Agora não")));
  return card;
};

/** Momento 2: pedido de assistência registado (simulação), a partir do mesmo registo. */
C.ticket = (b) => {
  const c = b.contacts;
  const direct = (c.items || []).filter((it) => it.href && (it.href.startsWith("tel:+351256") || it.href.startsWith("mailto:")));
  return h("section", { class: "mz-card mz-success mz-ticket", role: "status", "aria-label": "Pedido de assistência registado (demonstração)" },
    h("div", { class: "mz-card-head" }, h("h3", { class: "mz-card-title" }, "Pedido de assistência registado"), badge("Demonstração", "sim")),
    h("dl", {},
      h("dt", {}, "Referência"), h("dd", {}, b.ref),
      h("dt", {}, "Motivo"), h("dd", {}, b.reason),
      ...(b.requestRef ? [h("dt", {}, "Pedido associado"), h("dd", {}, b.requestRef)] : []),
      h("dt", {}, "Estado"), h("dd", {}, b.status),
      h("dt", {}, "Data"), h("dd", {}, b.date)),
    h("p", { class: "mz-small mz-demo" }, b.note),
    direct.length ? h("p", { class: "mz-small" }, "Contacto direto: ", direct.map((it, i) => [i ? " · " : "", h("a", { href: it.href }, it.value)])) : null);
};

C.pois = (b, ctx) => carousel("Pontos de interesse", b.items.map((p) => h("article", { class: "mz-card mz-poi", role: "listitem" },
  visual(p, p.zone || "freita", { kicker: p.category, title: p.name }),
  h("div", { class: "mz-card-body" },
    h("p", { class: "mz-small" }, p.summary),
    (p.facts?.length || p.note) ? details("Saber mais",
      p.facts?.length ? h("ul", { class: "mz-feat" }, p.facts.map((f) => h("li", {}, f))) : null,
      p.note ? h("p", { class: "mz-small mz-muted" }, p.note) : null) : null,
    p.links?.length ? h("p", { class: "mz-links" }, p.links.filter((l) => safeUrl(l.url)).map((l) => h("a", { href: l.url, target: "_blank", rel: "noopener noreferrer" }, l.title))) : null,
    sourcesList(p.sources)))));

C.offers = (b) => carousel("Pacotes publicados pelo hotel", b.items.map((o) => h("article", { class: "mz-card mz-offer", role: "listitem" },
  h("div", { class: "mz-card-body" },
    h("p", { class: "mz-kicker" }, "Pacote do hotel"),
    h("h3", { class: "mz-card-title" }, o.name),
    o.price ? h("p", { class: "mz-refprice" }, h("strong", {}, o.price)) : h("p", { class: "mz-small mz-muted" }, "Preço não indicado na página; confirme com a equipa."),
    h("ul", { class: "mz-feat" }, o.items.map((i) => h("li", {}, i))),
    sourcesList(b.sources)))));


C.planForm = (b, ctx) => {
  const v = b.values;
  const radio = (name, value, label, checked) => {
    const id = nid(name);
    return h("span", { class: "mz-chipin" }, h("input", { type: "radio", name, value, id, checked }), h("label", { for: id }, label));
  };
  const check = (name, value, label, checked) => {
    const id = nid(name);
    return h("span", { class: "mz-chipin" }, h("input", { type: "checkbox", name, value, id, checked }), h("label", { for: id }, label));
  };
  const group = (legend, ...kids) => h("fieldset", { class: "mz-fieldset" }, h("legend", {}, legend), h("div", { class: "mz-chips" }, kids));
  const form = h("form", { class: "mz-card mz-form", "aria-label": "Preferências do itinerário", novalidate: true },
    group("Duração", [1, 2, 3, 4].map((d) => radio("days", d, `${d} dia${d > 1 ? "s" : ""}`, (v.days || 2) === d))),
    group("Tipo de escapadinha", [["romantica", "Romântica"], ["natureza", "Natureza"], ["familia", "Família"], ["aventura", "Aventura"], ["descanso", "Descanso"]].map(([k, l]) => radio("tripType", k, l, v.tripType === k))),
    group("Interesses (opcional)", [["natureza", "Natureza"], ["caminhadas", "Caminhadas"], ["geologia", "Geologia"], ["cultura", "Cultura"], ["gastronomia", "Gastronomia"], ["fotografia", "Fotografia"], ["aventura", "Aventura"], ["descanso", "Descanso"]].map(([k, l]) => check("interests", k, l, (v.interests || []).includes(k)))),
    group("Ritmo (opcional)", [["reduzida", "Pouco caminhar"], ["moderada", "Caminhadas fáceis"], ["boa", "Percursos exigentes"]].map(([k, l]) => radio("mobility", k, l, v.mobility === k))),
    group("Grupo (opcional)", [["casal", "Casal"], ["familia", "Família"], ["amigos", "Amigos"], ["sozinho", "Sozinho/a"]].map(([k, l]) => radio("group", k, l, v.group === k))),
    h("p", { class: "mz-small mz-muted" }, "Não peço dados sensíveis (saúde, idade, religião, etc.). Indique só o que quiser."),
    h("p", { class: "mz-form-error", role: "alert", hidden: true }),
    h("button", { class: "mz-btn mz-primary", type: "submit" }, "Criar itinerário"));
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const p = { days: +fd.get("days") || 2, tripType: fd.get("tripType"), interests: fd.getAll("interests"), mobility: fd.get("mobility"), group: fd.get("group") };
    const err = form.querySelector(".mz-form-error");
    if (!p.tripType && !p.interests.length) { err.textContent = "Escolha um tipo de escapadinha ou pelo menos um interesse."; err.hidden = false; return; }
    ctx.act("plan.submit", p, `Itinerário: ${p.days} dia${p.days > 1 ? "s" : ""}${p.tripType ? `, ${form.querySelector(`input[name=tripType][value=${p.tripType}] + label`).textContent.toLowerCase()}` : ""}`, e, form);
  });
  return form;
};

C.itinerary = (b) => h("section", { class: "mz-card mz-itinerary", "aria-label": b.title },
  h("div", { class: "mz-card-head" }, h("h3", { class: "mz-card-title" }, b.title)),
  h("p", { class: "mz-small mz-muted" }, b.profile),
  b.days.map((d) => h("div", { class: "mz-day" },
    h("h4", {}, d.title, d.zone ? h("span", { class: "mz-muted" }, ` · ${d.zone}`) : null),
    h("ol", { class: "mz-steps" }, d.steps.map((s) => h("li", {}, h("span", { class: "mz-slot" }, s.slot), h("strong", {}, s.name), h("span", { class: "mz-small" }, s.text)))))),
  h("ul", { class: "mz-list mz-small mz-muted" }, b.notes.map((n) => h("li", {}, n))),
  sourcesList(b.sources));

C.feedback = (b, ctx) => {
  const form = h("form", { class: "mz-card mz-form mz-feedback", "aria-label": "Avaliação da conversa", novalidate: true });
  const stars = h("fieldset", { class: "mz-fieldset mz-stars" }, h("legend", {}, "Satisfação (1 = nada satisfeito, 5 = muito satisfeito)"),
    h("div", { class: "mz-chips" }, [1, 2, 3, 4, 5].map((n) => {
      const id = nid("rate");
      return h("span", { class: "mz-chipin" }, h("input", { type: "radio", name: "rating", value: n, id }), h("label", { for: id, "aria-label": `${n} de 5` }, String(n)));
    })));
  const cid = nid("comment");
  form.append(stars,
    h("div", { class: "mz-field" }, h("label", { for: cid }, "Comentário (opcional)"), h("textarea", { id: cid, name: "comment", rows: 2, maxlength: 300, placeholder: "Não introduza dados pessoais." })),
    h("p", { class: "mz-form-error", role: "alert", hidden: true }),
    h("div", { class: "mz-actions" },
      h("button", { class: "mz-btn mz-primary", type: "submit" }, "Enviar avaliação"),
      h("button", { class: "mz-btn mz-ghost", type: "button", onclick: (e) => ctx.act("feedback.skip", {}, "Agora não", e, form) }, "Agora não")));
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    if (!fd.get("rating")) { const err = form.querySelector(".mz-form-error"); err.textContent = "Escolha uma avaliação de 1 a 5."; err.hidden = false; return; }
    ctx.act("feedback.submit", { rating: +fd.get("rating"), comment: fd.get("comment") }, `Avaliação: ${fd.get("rating")}/5`, e, form);
  });
  return form;
};

export function renderBlock(block, ctx) {
  const fn = C[block.kind];
  if (!fn) return h("p", { class: "mz-text" }, "");
  const el = fn(block, ctx);
  el.dataset.kind = block.kind;
  return el;
}
