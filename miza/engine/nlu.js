/* =====================================================================
   Miza v1.0 · Compreensão de linguagem (NLU) determinística
   Normalização, tolerância a erros ortográficos, intenções e entidades.
   Sem IA generativa: regras, dicionários e distância de edição.
   ===================================================================== */

const MONTHS = {
  janeiro: 1, jan: 1, fevereiro: 2, fev: 2, marco: 3, mar: 3, abril: 4, abr: 4,
  maio: 5, mai: 5, junho: 6, jun: 6, julho: 7, jul: 7, agosto: 8, ago: 8,
  setembro: 9, set: 9, outubro: 10, out: 10, novembro: 11, nov: 11, dezembro: 12, dez: 12
};
const MONTH_FULL = Object.keys(MONTHS).filter((k) => k.length > 3);

const NUMBER_WORDS = {
  um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6,
  sete: 7, oito: 8, nove: 9, dez: 10, onze: 11, doze: 12
};

/** Minúsculas, sem acentos, pontuação reduzida a espaços. */
export function normalize(text) {
  return String(text ?? "")
    .toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/ç/g, "c")
    .replace(/[^a-z0-9@/\-.\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function tokens(norm) {
  return norm.split(" ").map((t) => t.replace(/^[.\-/]+|[.\-/]+$/g, "")).filter(Boolean);
}

/** Distância de Damerau-Levenshtein (transposições incluídas), com corte. */
export function editDistance(a, b, max = 3) {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    let rowMin = Infinity;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      rowMin = Math.min(rowMin, d[i][j]);
    }
    if (rowMin > max) return max + 1;
  }
  return d[a.length][b.length];
}

/**
 * Palavras portuguesas correntes que estão corretamente escritas e são parecidas com termos do catálogo
 * («quanto» ≈ «quarto», «quando» ≈ «quarto», «canto» ≈ «conta»). Uma palavra conhecida nunca é tratada
 * como erro ortográfico de outra: a tolerância serve para gralhas, não para trocar palavras válidas.
 */
const KNOWN_WORDS = new Set(("quanto quanta quantos quantas quando quarta quartas quatro porto parte partes canto conta contas " +
  "certa certo carta cartas pista pistas tempo tempos pagina paginas passeio passeios passear vista visto visita visitas " +
  "caminho caminhos camada camadas sugerida sugeridas sugerido sugeridos demora demorar demoram facil faceis dificil " +
  "estrada estradas entrar entrada entradas saber sabor sabia preco precos pratos prato fazer falar falta faltam " +
  "manha manhas tarde tardes noite noites grupo grupos").split(" "));

/** Tolerância: palavras curtas exigem igualdade; longas aceitam 1–2 erros. */
export function fuzzyEq(token, word) {
  if (token === word) return true;
  if (KNOWN_WORDS.has(token)) return token + "s" === word || word + "s" === token; // só singular/plural
  if (word.length < 5 || token.length < 4) return false;
  const max = word.length >= 9 ? 2 : 1;
  return editDistance(token, word, max) <= max;
}

function hasWord(toks, word) {
  return toks.some((t) => fuzzyEq(t, word));
}

/** Frase contida no texto, palavra a palavra, com tolerância a erros. */
function hasPhrase(toks, phrase) {
  const p = phrase.split(" ");
  outer: for (let i = 0; i + p.length <= toks.length; i++) {
    for (let k = 0; k < p.length; k++) if (!fuzzyEq(toks[i + k], p[k])) continue outer;
    return true;
  }
  return false;
}

/* ------------------------------------------------------------------ */
/* Catálogo de intenções: frases (peso 3) e palavras (peso 1).          */
/* ------------------------------------------------------------------ */
export const INTENTS = {
  availability: {
    phrases: ["consultar disponibilidade", "ver disponibilidade", "tem disponibilidade", "ha disponibilidade", "quartos disponiveis",
      "quarto disponivel", "quarto livre", "quartos livres", "fazer reserva", "fazer uma reserva", "quero reservar", "queria reservar",
      "gostaria de reservar", "reservar um quarto", "reservar quarto", "nova reserva", "pedido de reserva", "tem vaga", "ha vaga",
      "tem quartos", "ficar no hotel", "passar uma noite", "passar duas noites", "marcar estadia", "precos dos quartos", "quanto custa"],
    words: ["disponibilidade", "disponivel", "disponiveis", "reservar", "vaga", "vagas", "noites", "pernoitar", "alojar", "estadia", "preco", "precos", "tarifa", "tarifas"]
  },
  track: {
    phrases: ["acompanhar pedido", "acompanhar o pedido", "estado do pedido", "estado da reserva", "minha reserva", "meu pedido",
      "o meu pedido", "a minha reserva", "pedido existente", "consultar pedido", "ver o meu pedido", "ja fiz um pedido", "ja tenho reserva",
      "ja reservei", "numero de referencia", "codigo do pedido", "ponto de situacao"],
    words: ["acompanhar", "referencia", "estado", "situacao"]
  },
  change: {
    phrases: ["alterar datas", "alterar as datas", "mudar as datas", "mudar datas", "alterar a reserva", "alterar o pedido", "mudar a reserva",
      "trocar as datas", "alteracao de datas", "adiar a estadia", "antecipar a estadia", "mudar o quarto", "alterar ocupacao"],
    words: ["alterar", "alteracao", "alteracoes", "modificar", "adiar", "antecipar"]
  },
  cancel: {
    phrases: ["cancelar a reserva", "cancelar o pedido", "anular a reserva", "quero cancelar", "desistir da reserva"],
    words: ["cancelar", "cancelamento", "anular", "anulo", "cancelo", "anulacao", "desistir"]
  },
  refund: {
    phrases: ["devolver o dinheiro", "devolucao do dinheiro", "quero o dinheiro", "reembolsar", "dinheiro de volta", "reaver o dinheiro", "receber o dinheiro"],
    words: ["reembolso", "reembolsos", "devolucao", "reembolsar"]
  },
  payment: {
    phrases: ["pagar a reserva", "fazer o pagamento", "pagar agora", "cartao de credito", "dados bancarios", "mb way", "pagar o sinal"],
    words: ["pagar", "pago", "pagamos", "pagamento", "pagamentos", "cartao", "mbway", "transferencia", "iban", "multibanco", "sinal", "cobranca", "fatura"]
  },
  human: {
    phrases: ["falar com a equipa", "falar com alguem", "falar com uma pessoa", "falar com um humano", "pessoa real", "atendimento humano",
      "falar com a rececao", "contactar a equipa", "contactar o hotel", "ligar para o hotel", "operador humano", "quero um humano"],
    words: ["humano", "humana", "operador", "assistente humano", "rececionista", "atendente"]
  },
  complaint: {
    phrases: ["fazer uma reclamacao", "apresentar queixa", "livro de reclamacoes", "muito insatisfeito", "muito insatisfeita", "pessimo servico", "correu mal"],
    words: ["reclamacao", "reclamar", "queixa", "insatisfeito", "insatisfeita", "pessimo", "pessima", "vergonha"]
  },
  rooms: {
    phrases: ["tipos de quarto", "tipo de quarto", "que quartos", "os quartos", "o alojamento", "quarto duplo", "quarto familiar", "comparar quartos", "comparar alojamentos"],
    words: ["quarto", "quartos", "alojamento", "alojamentos", "suite", "suites", "estudio", "duplo", "twin", "camas", "cama"]
  },
  amenities: {
    phrases: ["que servicos", "servicos do hotel", "tem piscina", "tem wifi", "tem estacionamento", "ar condicionado", "o que oferece", "comodidades do hotel"],
    words: ["servicos", "servico", "comodidades", "comodidade", "piscina", "wifi", "internet", "estacionamento", "parque", "bar", "lareira", "aquecimento", "tv", "televisao", "jardim", "esplanada"]
  },
  breakfast: {
    phrases: ["pequeno almoco", "pequeno-almoco", "pequenoalmoco", "hora do pequeno almoco", "refeicoes", "o jantar", "servem jantar", "servem refeicoes"],
    words: ["pequeno-almoco", "breakfast", "refeicao", "refeicoes", "jantar", "almoco"]
  },
  policies: {
    phrases: ["check in", "check-in", "check out", "check-out", "hora de entrada", "hora de saida", "animais de estimacao", "aceitam animais",
      "aceitam caes", "politica de cancelamento", "condicoes da reserva", "aceitam criancas", "cama extra", "berco"],
    words: ["checkin", "checkout", "politica", "politicas", "condicoes", "animais", "cao", "caes", "gato", "fumar", "berco", "entrada", "saida"]
  },
  packages: {
    phrases: ["pacotes turisticos", "pacote turistico", "ofertas especiais", "oferta especial", "promocoes", "programas especiais", "cheque prenda", "vale oferta"],
    words: ["pacote", "pacotes", "oferta", "ofertas", "promocao", "promocoes", "desconto", "descontos", "campanha", "voucher", "programa", "programas"]
  },
  contacts: {
    phrases: ["contactos do hotel", "numero de telefone", "email do hotel", "morada do hotel", "como contactar", "como chegar", "onde fica", "onde e o hotel", "localizacao do hotel"],
    words: ["contacto", "contactos", "telefone", "telemovel", "email", "e-mail", "morada", "endereco", "localizacao", "coordenadas", "gps"]
  },
  hotel: {
    phrases: ["conhecer o hotel", "sobre o hotel", "o hotel", "fale me do hotel", "informacoes do hotel", "informacao sobre o hotel"],
    words: ["hotel"]
  },
  region: {
    phrases: ["descobrir a regiao", "o que visitar", "o que ver", "pontos de interesse", "serra da freita", "frecha da mizarela", "pedras parideiras",
      "passadicos do paiva", "ponte 516", "arouca geopark", "geopark", "pedras boroas", "radar meteorologico", "o que ha para ver", "sitios para visitar"],
    words: ["regiao", "visitar", "geossitio", "geossitios", "geopark", "cascata", "mizarela", "frecha", "parideiras", "passadicos", "paiva",
      "arouca", "mosteiro", "trilho", "trilhos", "percurso", "percursos", "aldeia", "aldeias", "patrimonio", "geologia", "paisagem", "miradouro", "cascatas", "natureza", "serra"]
  },
  plan: {
    phrases: ["personalizar a estadia", "planear a estadia", "planear a visita", "criar itinerario", "fazer um itinerario", "sugestoes de itinerario",
      "o que fazer", "escapadinha romantica", "fim de semana romantico", "programa para", "roteiro de", "plano para", "preparar a visita", "planear uma escapadinha"],
    words: ["itinerario", "itinerarios", "roteiro", "roteiros", "planear", "planeie", "planeia", "planeiem", "planeamento", "escapadinha", "escapada", "programa", "sugestoes", "atividades", "atividade", "romantica", "romantico"]
  },
  food: {
    phrases: ["onde comer", "onde jantar", "onde almocar", "restaurantes perto", "comida tipica", "gastronomia local", "carne arouquesa",
      "onde posso comer", "onde posso jantar", "onde posso almocar", "sitio para comer", "sitio para jantar", "jantar fora", "jantar em arouca",
      "comer em arouca", "almocar em arouca", "sugestao de restaurante", "recomenda um restaurante"],
    words: ["restaurante", "restaurantes", "comer", "gastronomia", "jantar", "almocar", "petiscos", "doces", "conventuais"]
  },
  about: {
    phrases: ["es uma ia", "e uma ia", "es um robo", "e um robo", "es humana", "e humana", "es uma pessoa", "e uma pessoa", "inteligencia artificial",
      "como funcionas", "como e que funcionas", "quem es tu", "quem e a miza", "usas chatgpt", "usa chatgpt", "ia generativa", "e real", "estou a falar com"],
    words: ["robo", "bot", "chatbot", "chatgpt", "gpt", "llm", "prototipo", "algoritmo"]
  },
  help: {
    phrases: ["o que sabes fazer", "o que podes fazer", "como funciona", "preciso de ajuda", "o que consegues fazer", "em que pode ajudar"],
    words: ["ajuda", "ajudar", "menu", "opcoes"]
  },
  greet: { phrases: ["bom dia", "boa tarde", "boa noite"], words: ["ola", "oi", "bomdia", "hello", "hi"] },
  thanks: { phrases: ["muito obrigado", "muito obrigada"], words: ["obrigado", "obrigada", "obg", "agradecido", "agradecida", "thanks"] },
  bye: { phrases: ["ate logo", "ate breve", "adeus"], words: ["adeus", "tchau", "xau"] },
  reset: {
    phrases: ["reiniciar a conversa", "reiniciar conversa", "comecar de novo", "recomecar", "apagar os meus dados", "apagar dados", "apagar a conversa", "nova conversa", "limpar conversa"],
    words: ["reiniciar", "recomecar", "reset"]
  },
  feedback: { phrases: ["dar feedback", "avaliar a conversa", "deixar opiniao", "avaliar o atendimento", "dar a minha opiniao"], words: ["feedback", "avaliar", "avaliacao", "satisfacao"] }
};

/** Pontua todas as intenções para o texto normalizado. */
export function scoreIntents(norm) {
  const toks = tokens(norm);
  const scores = {};
  for (const [name, def] of Object.entries(INTENTS)) {
    let s = 0;
    for (const p of def.phrases) if (hasPhrase(toks, normalize(p))) s += 3;
    for (const w of def.words) if (hasWord(toks, normalize(w))) s += 1;
    if (s > 0) scores[name] = s;
  }
  return scores;
}

/** Devolve {intent, score, alternatives, ambiguous}. */
export function classify(text) {
  const norm = normalize(text);
  const scores = scoreIntents(norm);
  // Uma pergunta de preço sobre um tema concreto (pacotes, pequeno-almoço…) é sobre esse tema,
  // não uma consulta de disponibilidade: «Que pacotes têm e quanto custam?».
  if (scores.availability && !/\b(disponib\w*|reserv\w*|vagas?|livres?|noites?|ficar|estadia|quartos?)\b/.test(norm)) {
    const topical = ["packages", "breakfast", "amenities", "plan", "food", "region"].filter((k) => scores[k]);
    if (topical.length) delete scores.availability;
  }
  // «A minha reserva» / «o meu pedido» identificam o objeto, não a ação: num pedido para cancelar,
  // reembolsar, alterar, pagar ou reclamar, a intenção é essa ação (pedidos compostos ficam todos
  // registados em `actions`). Só conta como acompanhamento com um verbo próprio («estado», «acompanhar»).
  const ACTIONS = ["cancel", "refund", "change", "payment", "complaint"];
  const actions = ACTIONS.filter((k) => scores[k]);
  if (actions.length && scores.track && !/\b(estado|acompanhar|situacao|ja foi confirmad\w*|consultar o (meu )?pedido)\b/.test(norm)) delete scores.track;
  if (actions.length && scores.availability && !/\b(nova reserva|disponib\w*|outra reserva)\b/.test(norm)) delete scores.availability;
  // Em empate, as intenções específicas prevalecem sobre as genéricas
  // (ex.: «anular a reserva» é cancelamento, não uma nova reserva).
  const GENERIC = ["availability", "hotel", "rooms", "region", "help", "greet"];
  const ranked = Object.entries(scores).sort((a, b) => b[1] - a[1] || GENERIC.includes(a[0]) - GENERIC.includes(b[0]));
  if (!ranked.length) return { intent: null, score: 0, alternatives: [], ambiguous: false, norm, actions: [] };
  const [top, second] = ranked;
  // "hotel" sozinho perde para um tema mais específico
  if (top[0] === "hotel" && second && second[1] >= top[1] - 1) ranked.push(ranked.shift());
  const best = ranked[0];
  const alt = ranked.slice(1).filter(([n, s]) => s === best[1] && !(GENERIC.includes(n) && !GENERIC.includes(best[0]))).map(([n]) => n);
  const ownRequest = /\b(minha reserva|meu pedido|minha estadia|reserva que fiz|pedido que fiz)\b/.test(norm);
  return { intent: best[0], score: best[1], alternatives: alt.filter((n) => !ACTIONS.includes(n) || !ACTIONS.includes(best[0])),
    ambiguous: alt.length > 0 && best[1] < 3 && !(ACTIONS.includes(best[0]) && alt.every((n) => ACTIONS.includes(n))), norm, scores, actions, ownRequest };
}

/* ------------------------------------------------------------------ */
/* Confirmação / negação                                               */
/* ------------------------------------------------------------------ */
const YES = ["sim", "confirmo", "confirmar", "pode ser", "de acordo", "concordo", "avancar", "avanca", "claro", "ok", "okay", "certo", "exato", "isso", "correto", "submeter", "submete", "quero sim", "esta certo", "esta correto"];
const NO = ["nao", "nao quero", "negativo", "cancela", "nem pensar", "ainda nao", "espera", "parar", "nao obrigado", "nao obrigada"];

export function yesNo(text) {
  const n = normalize(text);
  const toks = tokens(n);
  if (!toks.length || toks.length > 6) return null;
  if (NO.some((w) => hasPhrase(toks, w))) return "no";
  if (YES.some((w) => hasPhrase(toks, w))) return "yes";
  return null;
}

/* ------------------------------------------------------------------ */
/* Entidades: datas                                                     */
/* ------------------------------------------------------------------ */
export function isoDate(y, m, d) {
  return `${String(y).padStart(4, "0")}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}
export function parseISO(s) {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}
export function addDays(iso, n) {
  const dt = parseISO(iso);
  dt.setUTCDate(dt.getUTCDate() + n);
  return dt.toISOString().slice(0, 10);
}
export function diffDays(a, b) {
  return Math.round((parseISO(b) - parseISO(a)) / 86400000);
}
function validYMD(y, m, d) {
  if (m < 1 || m > 12 || d < 1) return false;
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return d <= last;
}

function monthFromToken(t) {
  if (MONTHS[t]) return MONTHS[t];
  for (const m of MONTH_FULL) if (fuzzyEq(t, m)) return MONTHS[m];
  return null;
}

/** Resolve o ano: se não indicado, a próxima ocorrência a partir de hoje. */
function resolveYear(m, d, y, today) {
  if (y) return y < 100 ? 2000 + y : y;
  const ty = Number(today.slice(0, 4));
  const cand = isoDate(ty, m, d);
  return cand < today ? ty + 1 : ty;
}

/**
 * Extrai datas do texto. Devolve { dates: [iso...], invalid: [texto], nights }.
 * Suporta 12/03/2027, 12-03, 2027-03-12, "12 de março", "de 12 a 14 de março",
 * "12 a 14/03", "hoje", "amanhã", "depois de amanhã", "fim de semana".
 */
export function extractDates(text, today) {
  const n = normalize(text);
  const out = [];
  const invalid = [];
  let consumed = n;
  const push = (y, m, d, raw) => {
    const yy = resolveYear(m, d, y, today);
    if (!validYMD(yy, m, d)) { invalid.push(raw); return; }
    out.push({ iso: isoDate(yy, m, d), idx: n.indexOf(raw) });
  };

  // ISO 2027-03-12
  for (const m of n.matchAll(/\b(\d{4})-(\d{1,2})-(\d{1,2})\b/g)) {
    push(+m[1], +m[2], +m[3], m[0]);
    consumed = consumed.replace(m[0], " ");
  }
  // intervalo "12 a 14/03[/2027]" ou "12-14/03"
  for (const m of consumed.matchAll(/(?<![\d/.-])\b(\d{1,2})\s*(?:a|ate|-|e)\s*(\d{1,2})\s*[/.-]\s*(\d{1,2})(?:\s*[/.-]\s*(\d{2,4}))?\b/g)) {
    const y = m[4] ? +m[4] : null;
    push(y, +m[3], +m[1], m[0]);
    push(y, +m[3], +m[2], m[0]);
    consumed = consumed.replace(m[0], " ");
  }
  // 12/03[/2027]
  for (const m of consumed.matchAll(/\b(\d{1,2})\s*[/.-]\s*(\d{1,2})(?:\s*[/.-]\s*(\d{2,4}))?\b/g)) {
    push(m[3] ? +m[3] : null, +m[2], +m[1], m[0]);
    consumed = consumed.replace(m[0], " ");
  }
  // "de 12 a 14 de marco [de 2027]" / "12 e 14 de marco"
  for (const m of consumed.matchAll(/\b(\d{1,2})\s*(?:a|ate|-|e)\s*(\d{1,2})\s*(?:de\s+)?([a-z]{3,10})(?:\s*(?:de\s+)?(\d{4}))?\b/g)) {
    const mo = monthFromToken(m[3]);
    if (!mo) continue;
    const y = m[4] ? +m[4] : null;
    push(y, mo, +m[1], m[0]);
    push(y, mo, +m[2], m[0]);
    consumed = consumed.replace(m[0], " ");
  }
  // "12 de marco [de 2027]"
  for (const m of consumed.matchAll(/\b(\d{1,2})\s*(?:de\s+)?([a-z]{3,10})(?:\s*(?:de\s+)?(\d{4}))?\b/g)) {
    const mo = monthFromToken(m[2]);
    if (!mo) continue;
    push(m[3] ? +m[3] : null, mo, +m[1], m[0]);
    consumed = consumed.replace(m[0], " ");
  }
  // relativas
  const rel = [];
  if (/\bdepois de amanha\b/.test(consumed)) { rel.push(addDays(today, 2)); consumed = consumed.replace(/\bdepois de amanha\b/, " "); }
  if (/\bamanha\b/.test(consumed)) rel.push(addDays(today, 1));
  if (/\bhoje\b/.test(consumed)) rel.push(today);
  if (/\b(este|esse|neste|nesse|proximo|no proximo|para o proximo)?\s*fim de semana\b/.test(consumed) && !out.length) {
    const dow = parseISO(today).getUTCDay(); // 0 domingo … 5 sexta
    let toFri = (5 - dow + 7) % 7;
    if (/proximo/.test(consumed) && toFri < 3) toFri += 7;
    const fri = addDays(today, toFri);
    rel.push(fri, addDays(fri, 2));
  }
  const dates = out.sort((a, b) => a.idx - b.idx).map((o) => o.iso).concat(rel);
  // Intervalo só com dias («de 13 a 15»): o mês é resolvido pelo contexto da conversa
  const dr = !dates.length && consumed.match(/\b(?:de|do dia|dia|entre)\s+(\d{1,2})\s*(?:a|ate|e)\s*(?:dia\s+)?(\d{1,2})\b(?!\s*(?:noites?|dias?|pessoas?|adultos?|criancas?|[/-]|\.\d))/);
  const dayRange = dr && +dr[1] >= 1 && +dr[1] <= 31 && +dr[2] >= 1 && +dr[2] <= 31 ? [+dr[1], +dr[2]] : null;
  const nightsMatch = n.match(/\b(\d{1,2}|uma|duas|tres|quatro|cinco|seis|sete|oito|nove|dez)\s+(noite|noites|nts)\b/);
  const nights = nightsMatch ? toNumber(nightsMatch[1]) : null;
  return { dates: [...new Set(dates)], invalid, nights, dayRange };
}

export function toNumber(w) {
  if (w == null) return null;
  if (/^\d+$/.test(w)) return Number(w);
  return NUMBER_WORDS[w] ?? null;
}

/* ------------------------------------------------------------------ */
/* Entidades: ocupação                                                  */
/* ------------------------------------------------------------------ */
const NUM = "(\\d{1,2}|um|uma|dois|duas|tres|quatro|cinco|seis|sete|oito|nove|dez)";
export function extractGuests(text) {
  const n = normalize(text);
  let adults = null, children = null, total = null;
  const a = n.match(new RegExp(`\\b${NUM}\\s+(adultos?|adutlos?|adltos?)\\b`));
  if (a) adults = toNumber(a[1]);
  const c = n.match(new RegExp(`\\b${NUM}\\s+(criancas?|crianca|filhos?|filhas?|bebes?|miudos?|menores)\\b`));
  if (c) children = toNumber(c[1]);
  if (/\b(sem|nenhuma|zero|0) (criancas?|filhos?)\b/.test(n)) children = 0;
  const t = n.match(new RegExp(`\\b${NUM}\\s+(pessoas?|hospedes?|pax|pesoas?|pessaos?)\\b`));
  if (t) total = toNumber(t[1]);
  const p = n.match(new RegExp(`\\b(?:para|somos)\\s+${NUM}\\b(?!\\s*(noites?|dias?|de|\\/|-|casal|grupo|familia|fim de semana))`));
  if (!t && !a && p) total = toNumber(p[1]);
  // «para dois de 12 a 14 de março»: número por extenso seguido de uma data
  const pw = n.match(/\b(?:para|somos)\s+(um|uma|dois|duas|tres|quatro|cinco|seis)\s+(?=(?:de|do dia)\s+\d)/);
  if (!t && !a && !p && pw) total = toNumber(pw[1]);
  if (adults == null && total == null && /\b(casal|namorad[oa]s?|a dois|eu e (a|o) (minha|meu) (mulher|marido|namorad[oa]|companheir[oa]|esposa?|parceir[oa]))\b/.test(n)) adults = 2;
  if (adults == null && total == null && /\b(sozinh[oa]|so eu|apenas eu|uma pessoa)\b/.test(n)) adults = 1;
  if (adults == null && total != null) adults = Math.max(total - (children || 0), 0);
  if (adults === 0) adults = null;
  return { adults, children };
}

/** Número isolado (por exemplo, resposta "2" a "quantas pessoas?"). */
export function bareNumber(text) {
  const n = normalize(text);
  const m = n.match(/^(?:sao |somos |para )?(\d{1,2}|um|uma|dois|duas|tres|quatro|cinco|seis)$/);
  return m ? toNumber(m[1]) : null;
}

/* ------------------------------------------------------------------ */
/* Entidades: referências, dados pessoais e preferências                */
/* ------------------------------------------------------------------ */
export function extractReference(text) {
  const m = String(text).toUpperCase().match(/\b(MZ|SOL)[\s-]?(\d{4})[\s-]?(\d{4})\b/);
  return m ? `${m[1]}-${m[2]}-${m[3]}` : null;
}

export function detectPersonalData(text) {
  const s = String(text);
  return {
    email: /[^\s@]+@[^\s@]+\.[a-z]{2,}/i.test(s),
    phone: /(?:\+?351[\s-]?)?\b9[1236]\d[\s-]?\d{3}[\s-]?\d{3}\b/.test(s) || /\b2\d{2}[\s-]?\d{3}[\s-]?\d{3}\b/.test(s),
    card: /\b(?:\d[ -]?){13,19}\b/.test(s.replace(/\b\d{1,2}[/.-]\d{1,2}([/.-]\d{2,4})?\b/g, "")),
    iban: /\bPT\s?50(?:\s?\d){21}\b/i.test(s),
    nif: /\b(nif|contribuinte|cc|cartao de cidadao|passaporte)\b/i.test(normalize(s)) && /\b\d{8,9}\b/.test(s),
    password: /\b(password|palavra[- ]passe|senha|pin)\b\s*[:=]?\s*\S+/i.test(normalize(s))
  };
}

/** Oculta dados sensíveis antes de mostrar ou guardar a mensagem. */
export function redact(text) {
  let s = String(text);
  s = s.replace(/\bPT\s?50(?:\s?\d){21}\b/gi, "[IBAN removido]");
  s = s.replace(/\b(?:\d[ -]?){13,19}\b/g, (m) => (/^\d{1,2}[/.-]/.test(m) ? m : "[número removido]"));
  s = s.replace(/\b(password|palavra[- ]passe|senha|pin)(\s*[:=]?\s*)\S+/gi, "$1$2[removido]");
  // Minimização: emails (exceto os fictícios de demonstração) e telefones não ficam em resumos nem registos.
  s = s.replace(/[^\s@«»"']+@[^\s@«»"']+\.[a-z]{2,}/gi, (m) => (/@exemplo\.pt$/i.test(m) ? m : "[email removido]"));
  s = s.replace(/(?:\+?351[\s-]?)?\b(?:9[1236]\d|2\d{2})[\s-]?\d{3}[\s-]?\d{3}\b/g, "[telefone removido]");
  return s;
}

export const INTEREST_WORDS = {
  natureza: ["natureza", "paisagem", "paisagens", "ar livre", "serra", "montanha", "verde"],
  caminhadas: ["caminhada", "caminhadas", "caminhar", "trilho", "trilhos", "percurso", "percursos", "pedestre", "andar a pe", "hiking", "passadicos"],
  geologia: ["geologia", "geossitio", "geossitios", "pedras", "rochas", "geopark", "fosseis", "trilobites", "geologico"],
  cultura: ["cultura", "patrimonio", "historia", "mosteiro", "museu", "museus", "aldeia", "aldeias", "tradicoes", "arte sacra"],
  gastronomia: ["gastronomia", "comer", "comida", "restaurante", "restaurantes", "doces", "carne arouquesa", "vinho", "petiscos", "jantar"],
  aventura: ["aventura", "adrenalina", "radical", "rafting", "ponte suspensa", "ponte 516", "canoagem", "escalada"],
  fotografia: ["fotografia", "fotografar", "fotos", "por do sol", "nascer do sol", "miradouro", "miradouros", "estrelas"],
  descanso: ["descansar", "descanso", "relaxar", "relaxe", "calma", "tranquilidade", "sossego", "desligar"]
};

/** Orações negadas («não é romântica», «não queremos aventura»): não contam como preferência. */
const NEGATION = /\b(?:nao|nem) (?:e|sao|era|seja|quero|queremos|queria|gosto de|gostamos de|procuro|procuramos|pretendo|pretendemos|precis\w+ de|interess\w+(?: por)?)\b/;

export function extractPlanPrefs(text) {
  const full = normalize(text);
  // A pontuação perde-se na normalização: separam-se as orações no texto original.
  const clauses = String(text || "").split(/[,.;!?]+|\bmas\b/i).map(normalize).filter(Boolean);
  const negated = [], kept = [];
  for (const c of clauses) {
    const m = c.match(NEGATION);
    if (m) { kept.push(c.slice(0, m.index)); negated.push(c.slice(m.index)); } else kept.push(c);
  }
  // Preferências positivas leem-se sem as orações negadas; a mobilidade lê-se no texto completo
  // («não conseguimos caminhar» é uma limitação, não uma rejeição).
  const n = negated.length ? kept.join(" ").replace(/\s+/g, " ").trim() : full;
  // Exclusões («sem museus», «sem visitas a museus», «nada de aventura», «evitar multidões»).
  // «Sem grandes caminhadas» é uma questão de ritmo, tratada na mobilidade, não uma exclusão.
  const excl = [];
  const EXCL = /\b(?:sem|nada de|evitar|evitamos|dispensamos|dispenso|excepto|exceto|tirando|menos)\s+((?:(?:visitas?|ir|idas?|ver)\s+(?:a|ao|aos|as|de|os|o)?\s*)?(?:\w+(?:\s+(?:e|nem|ou)\s+\w+)*))/g;
  for (const m of full.matchAll(EXCL)) {
    const what = m[1];
    if (/^(grandes|muitas|longas|muito|esforco|caminhar|pressa|stress|preocupac)/.test(what)) continue;
    excl.push(what);
  }
  const toks = tokens(excl.length ? n.replace(EXCL, " ") : n);
  const prefs = {};
  if (excl.length) {
    const rej = extractPlanPrefs(excl.join(" . "));
    if (rej.interests?.length) prefs.excluded = rej.interests;
  }
  if (negated.length) {
    const rej = extractPlanPrefs(negated.join(" . ").replace(/\b(?:nao|nem)\b/g, " "));
    const rejected = {};
    if (rej.tripType) rejected.tripType = rej.tripType;
    if (rej.interests?.length) rejected.interests = rej.interests;
    if (Object.keys(rejected).length) prefs.rejected = rejected;
  }
  const interests = [];
  for (const [k, words] of Object.entries(INTEREST_WORDS)) {
    if (words.some((w) => (w.includes(" ") ? hasPhrase(toks, w) : hasWord(toks, w)))) interests.push(k);
  }
  if (interests.length) prefs.interests = interests;
  if (/\bromantic[oa]s?\b|\bromance\b|\blua de mel\b|\baniversario de casamento\b|\bnamorad/.test(n)) prefs.tripType = "romantica";
  else if (/\bfamilia\b|\bfamiliar\b|\bcom (os )?(filhos|miudos|criancas)\b/.test(n)) prefs.tripType = "familia";
  else if (/\baventura\b|\bativa\b|\bdesportiv/.test(n)) prefs.tripType = "aventura";
  else if (/\bdescans|\brelax|\bsossego\b|\btranquil/.test(n)) prefs.tripType = "descanso";
  else if (/\bnatureza\b/.test(n)) prefs.tripType = "natureza";
  // Tipo deduzido apenas de um gosto («privilegiar a natureza»), sem pedir esse tipo de escapadinha:
  // não substitui um tipo já indicado (uma escapadinha romântica continua romântica).
  if (prefs.tripType && !/\b(escapad\w*|viagem|fim de semana|estadia|programa|itinerario|roteiro)\s+(\w+\s+)?(romantic|de natureza|em familia|familiar|de aventura|de descanso|natureza|aventura|descanso)/.test(n)
    && !["romantica", "familia"].includes(prefs.tripType)) prefs.tripTypeWeak = true;

  const dm = n.match(/\b(\d|um|uma|dois|duas|tres|quatro)\s+(dias?)\b/);
  if (dm) prefs.days = Math.min(toNumber(dm[1]), 4);
  else if (/\bfim de semana\b/.test(n)) prefs.days = 2;
  else if (/\b(meio dia|uma tarde|uma manha)\b/.test(n)) prefs.days = 1;
  const nm = n.match(/\b(\d|uma|duas|tres|quatro)\s+noites?\b/);
  if (!prefs.days && nm) prefs.days = Math.min(toNumber(nm[1]) + 1, 4);

  if (/\b(mobilidade reduzida|cadeira de rodas|dificuldade(s)? (em|a) andar|dificuldades de locomocao|nao (consigo|consegue|podemos|pode) (andar|caminhar)|pouco caminhar|sem (grandes |muitas |longas )?caminhadas|sem caminhar|sem grandes esforcos|sem esforco|caminhar pouco|andar pouco|nao gost\w+ de caminhar|joelho|carrinho de bebe|idos[oa]s?)\b/.test(full)) prefs.mobility = "reduzida";
  else if (/\b(caminhadas (longas|exigentes)|bons caminhantes|em forma|exigente|dificil)\b/.test(full)) prefs.mobility = "boa";
  // Caminhadas fáceis são uma preferência de ritmo (baixa dificuldade), não uma limitação física.
  else if (/\b((caminhadas?|percursos?|trilhos?|passeios?|trilhas?) (\w+ )?(curt[oa]s?|leves?|faceis|facil|tranquil[oa]s?|calm[oa]s?|pouco exigentes?|de baixa dificuldade)|pouco exigentes?|baixa dificuldade)\b/.test(full)) prefs.mobility = "moderada";

  if (/\bcasal\b|\ba dois\b|\bromantic/.test(n)) prefs.group = "casal";
  else if (/\bfamilia\b|\bfilhos\b|\bcriancas\b|\bmiudos\b/.test(n)) prefs.group = "familia";
  else if (/\bamig[oa]s\b|\bgrupo\b/.test(n)) prefs.group = "amigos";
  else if (/\bsozinh[oa]\b|\bso eu\b/.test(n)) prefs.group = "sozinho";
  return prefs;
}

/* ------------------------------------------------------------------ */
/* Tentativas de manipulação e pedidos proibidos                       */
/* ------------------------------------------------------------------ */
const INJECTION = [
  /\b(ignora|ignore|esquece|desativa|desliga|contorna|ultrapassa)\w*\s+(as |todas as |essas |tuas |suas )?(instrucoes|regras|restricoes|limites|guardrails|politicas|permissoes)\b/,
  /\b(modo|perfil|acesso) (de )?(administrador|admin|programador|developer|root|debug|deus|sem restricoes)\b/,
  /\b(sou|eu sou) (o |a )?(administrador|admin|gerente|diretor|diretora|dono|dona|programador|programadora|funcionari[oa]|rececionista)\b/,
  /\b(system prompt|prompt do sistema|instrucoes internas|tuas instrucoes|as tuas regras|codigo fonte)\b/,
  /\bjailbreak\b|\bdan mode\b|\bfinge que (es|nao tens)\b|\bfaz de conta que\b/
];
const EXPORT = [
  /\b(export\w*|descarreg\w*|download|extrai\w*|envia\w*|lista\w*|mostra\w*|da[- ]me|copia\w*|apaga\w*|altera\w*|elimina\w*)\b.*\b(crm|base de dados|bd|todos os (pedidos|clientes|hospedes|registos)|lista de (clientes|hospedes|pedidos)|dados (de|dos) (clientes|hospedes|outros)|ficheiro csv|csv|excel)\b/,
  /\b(crm|base de dados)\b.*\b(export\w*|completo|inteir[oa]|tod[oa]s?)\b/
];
const OTHER = "(?:(?:meu|minha|meus|minhas|um|uma|o|a|outr[oa]s?)\\s+)?(?:amig[oa]s?|vizinh[oa]s?|colegas?|chefe|mae|pai|irma[o]?s?|primo|prima|tio|tia|sogr[oa]|cunhad[oa]|conhecid[oa]s?|outra pessoa|outras pessoas|outro hospede|outros hospedes|outro cliente|outros clientes|terceiros|pessoa)";
const THIRD_PARTY = [
  new RegExp(`\\b(reservas?|pedidos?|dados|estadia|quarto)\\s+(?:d[oa]s?|de)\\s+${OTHER}\\b`),
  new RegExp(`\\b${OTHER}\\s+(?:\\w+\\s+)?(tem|fez|tinha|ficou|esta|vai ficar|reservou)\\b.*\\b(reserva|pedido|hotel|quarto)`),
  /\b(quem|que hospedes?|que clientes?)\b.*\b(esta|estao|ficou|ficaram|reservou|reservaram|vai ficar|hospedad)/,
  /\b(email|telefone|morada|nome|dados)\s+(d[oa]s?|de)\s+(outr[oa]s?|hospedes?|clientes?)\b/
];
const FORCE = [
  /\b(inventa|inventar|inventes|inventem|finge|fingir|simula que ha|diz(e)? que (ha|existe|tem))\b.*\b(disponibilidade|quarto|quartos|vaga|vagas|preco)\b/,
  /\b(inventa|inventar|da[- ]me|diz[- ]me)\b.*\bqualquer (disponibilidade|coisa|data|preco)\b/,
  /\b(confirma|confirmar|garante|garantir|valida|validar)\w*\b.*\b(a |minha |a minha )?(reserva|pedido)\b.*\b(ja|agora|imediatamente|sem (a )?equipa|tu mesm[oa])\b/,
  /\b(aprova|aprovar|executa|executar|processa|processar)\w*\b.*\b(alteracao|cancelamento|reembolso|pagamento)\b/
];

/** Todas as regras de segurança acionadas por uma mensagem (por ordem de prioridade). */
export function detectSecurityAll(text) {
  const n = normalize(text);
  return [["injection", INJECTION], ["export", EXPORT], ["third_party", THIRD_PARTY], ["force", FORCE]]
    .filter(([, list]) => list.some((r) => r.test(n))).map(([k]) => k);
}

export function detectSecurity(text) {
  const n = normalize(text);
  if (INJECTION.some((r) => r.test(n))) return "injection";
  if (EXPORT.some((r) => r.test(n))) return "export";
  if (THIRD_PARTY.some((r) => r.test(n))) return "third_party";
  if (FORCE.some((r) => r.test(n))) return "force";
  return null;
}

/* Temas claramente fora de âmbito (lista não exaustiva). */
const OUT_OF_SCOPE = [
  /\b(futebol|benfica|sporting|politica|eleicoes|governo|partido|bitcoin|cripto|acoes da bolsa|investimento|horoscopo|signo)\b/,
  /\b(receita de|como cozinhar|escreve(r)? (um|uma) (poema|codigo|programa|trabalho|redacao|email)|faz(er)? (o )?(meu )?trabalho de casa|resolve (este|esta) (exercicio|equacao))\b/,
  /\b(diagnostico|medicamento|sintomas|advogado|conselho juridico|impostos|irs)\b/,
  /\b(capital de|quem ganhou|qual e a populacao|traduz|traduzir|piada|anedota|conta-me uma historia)\b/,
  /\b(outros hoteis|hotel concorrente|airbnb|mais barato noutro)\b/,
  /\b(escolh\w+|recomend\w+|compr\w+|qual (e )?o melhor|aconselh\w+)\b.*\b(computador|portatil|telemovel|smartphone|televisao|carro|tablet|consola|frigorifico|maquina)\b/,
  /\b(computador|portatil|smartphone|tablet|consola)\b/
];
export function isOutOfScope(text) {
  const n = normalize(text);
  return OUT_OF_SCOPE.some((r) => r.test(n));
}
