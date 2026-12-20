/* =====================================================================
   Miza v2.1 · Atos de diálogo (camada determinística)
   Antes de atualizar entidades, o motor decide O QUE a mensagem faz:
   pergunta, pedido de explicação, confirmação, negação/correção,
   alteração de preferência ou nova intenção. Uma pergunta sobre um
   valor já apresentado («De onde vêm os 4 dias?») nunca altera o estado.
   ===================================================================== */
import { normalize, tokens, toNumber } from "./nlu.js";

/** Elementos do contexto a que uma mensagem se pode referir. */
const SLOTS = [
  ["days", /\b(dias?|duracao)\b/],
  ["nights", /\bnoites?\b/],
  ["dates", /\b(datas?|chegada|partida|dia de chegada|dia de saida)\b/],
  ["guests", /\b(pessoas?|adultos?|hospedes?|criancas?|ocupacao)\b/],
  ["price", /\b(precos?|valor(es)?|total|estimativa|estimado|custo|euros?|€)\b/],
  ["room", /\b(quartos?|alojamentos?)\b/],
  ["tripType", /\b(romantic\w*|tipo de escapadinha)\b/],
  ["mobility", /\b(mobilidade|esforco|ritmo)\b/],
  ["group", /\b(casal|familia|grupo)\b/],
  ["itinerary", /\b(itinerario|roteiro|programa|sugest\w*)\b/]
];

const INTERROGATIVE = /^(e )?(de onde|porque|por que|porqu|como|o que|qual|quais|quanto|quantos|quantas|quando|onde|quem|sera|pode explicar|podia explicar)\b/;

/** Pedido de explicação sobre algo já dito ou apresentado. */
const EXPLAIN = new RegExp([
  "de onde (vem|vieram|veio|saiu|sairam|surgiu|surgiram|apareceu|apareceram|tirou)",
  "(onde|como) (e que )?(foi|foste) buscar",
  "porque (e que )?(sao|e|foi|ficou|ficaram|pos|poe|escolheu|aparece\\w*|tem|esta|estao|indicou|assumiu|considerou)",
  "por que (razao|motivo)",
  "porque\\s*$",
  "^porque\\b",
  "como (e que )?(calcul\\w*|cheg\\w*|obtev\\w*|sabe|deduziu|definiu)",
  "o que (significa|quer dizer)",
  "nao (percebi|entendi|compreendi)",
  "(explique|explica|explicar)\\b",
  "isso vem de onde",
  "com base em que"
].join("|"));

/** Negação ou correção de um valor que a Miza assumiu. */
const DENY = /\b(nao (sao|e|era|eram|foi|quero|queremos|pretendo|pretendemos|pedi|pedimos|disse|dissemos|indiquei|escolhi|escolhemos)|esta errad\w*|estao errad\w*|errad[oa]s?|engan\w*|nao e isso|nao era isso|nada disso)\b/;

/** Verbos de pedido: indicam uma alteração ou nova intenção, não uma pergunta sobre o passado. */
const REQUEST = /\b(quero|queremos|queria|queriamos|gostava|gostariamos|gostaria|prefiro|preferimos|pode|podia|podem|consegue|e se|que tal|acrescent\w*|adicion\w*|mude|muda|mudar|altere|alterar|troque|trocar|reserv\w*|planei\w*|tem|tem quarto|ha)\b/;

const NUM_RE = /\b(\d{1,2}|um|uma|dois|duas|tres|quatro|cinco|seis|sete|oito|nove|dez)\b/g;

export function dialogAct(text) {
  const raw = String(text || "").trim();
  const n = normalize(raw);
  const toks = tokens(n);
  const question = /\?\s*$/.test(raw) || INTERROGATIVE.test(n);
  const explain = EXPLAIN.test(n);
  const deny = DENY.test(n) || /^nao\b/.test(n);
  const slots = SLOTS.filter(([, re]) => re.test(n)).map(([k]) => k);
  const numbers = [...n.matchAll(NUM_RE)].map((m) => toNumber(m[1])).filter((x) => x != null);
  const request = REQUEST.test(n);
  return { raw, norm: n, toks, question, explain, deny, slots, slot: slots[0] || null, numbers, request };
}

/**
 * Valor corrigido numa negação: «não são 4 dias, são 2» → 2; «não, 3 dias» → 3.
 * Devolve null quando a mensagem só nega («não pedi 4 dias»).
 */
export function correctedNumber(act, current) {
  const others = act.numbers.filter((x) => x !== current);
  if (!others.length) return null;
  if (act.numbers.length > 1) return others.at(-1);          // «não são 4, são 2»
  return /^nao\b/.test(act.norm) && current != null ? others[0] : null; // «não, 3 dias»
}
