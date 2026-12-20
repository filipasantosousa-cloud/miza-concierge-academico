/* =====================================================================
   Miza v1.0 · Construção determinística de itinerários (caso de uso 5)
   Usa apenas pontos de interesse da base de conhecimento validada.
   Não indica distâncias nem tempos de deslocação como garantias.
   ===================================================================== */

const TYPE_TAGS = {
  romantica: ["romantica", "fotografia", "descanso", "gastronomia"],
  natureza: ["natureza", "caminhadas", "geologia"],
  familia: ["familia", "natureza", "geologia"],
  aventura: ["aventura", "caminhadas", "natureza"],
  descanso: ["descanso", "natureza", "cultura"]
};
const ZONE_ORDER = ["freita", "arouca", "paiva", "freita"];
const SLOT_LABEL = ["Manhã", "Tarde"];
// «moderada» = preferência por caminhadas fáceis (baixa dificuldade), não uma limitação física.
const EFFORT_OK = { reduzida: ["baixo"], moderada: ["baixo"], boa: ["baixo", "medio", "alto"] };
const EFFORT_DEFAULT = ["baixo", "medio"];
export const PACE_LABEL = { reduzida: "ritmo tranquilo, com pouco caminhar", moderada: "caminhadas de baixa dificuldade", boa: "percursos mais exigentes" };

const EXCLUDED_LABEL = { cultura: "museus e património edificado", aventura: "atividades de aventura", gastronomia: "sugestões de restauração", caminhadas: "percursos a pé" };

/** Texto de um percurso a pé, só com os dados publicados (dificuldade, extensão, duração). */
export function walkText(p) {
  if (!p.walk) return null;
  const w = p.walk;
  const parts = [w.difficulty ? `dificuldade ${w.difficulty} (classificação oficial)` : null, w.length, w.duration ? `duração média ${w.duration}` : null].filter(Boolean);
  return `Percurso a pé: ${parts.join(" · ")}. ${p.planText || ""}`.trim();
}

export function buildItinerary(region, prefs) {
  const days = Math.min(Math.max(prefs.days || 2, 1), 4);
  const explicit = new Set(prefs.interests || []);
  const wanted = new Set([...explicit, ...(TYPE_TAGS[prefs.tripType] || [])]);
  if (prefs.group === "familia") wanted.add("familia");
  const effortOk = EFFORT_OK[prefs.mobility] || EFFORT_DEFAULT;

  // Exclusões expressas («sem museus») retiram os locais desse tipo; nunca se sobrepõem por afinidade.
  const excluded = new Set(prefs.excluded || []);
  let pool = region.pois.filter((p) => p.plan !== false && effortOk.includes(p.effort) && !p.tags.some((t) => excluded.has(t)));
  // Quem pede caminhadas (incluindo «caminhadas fáceis») deve receber um percurso a pé identificado.
  const wantsWalk = explicit.has("caminhadas") || prefs.mobility === "moderada";
  if (prefs.group === "familia") pool = pool.filter((p) => !p.notForChildren);

  // Interesses indicados expressamente pesam mais do que os associados ao tipo de escapadinha
  const score = (p) => p.tags.reduce((n, t) => n + (explicit.has(t) ? 3 : wanted.has(t) ? 1.5 : 0), 0) + (p.signature ? 1.5 : 0)
    + (wantsWalk && p.walk && effortOk.includes(p.effort) ? 4 : 0);
  let ranked = [...pool].sort((a, b) => score(b) - score(a) || a.name.localeCompare(b.name, "pt"));
  // Variante: roda as sugestões não emblemáticas, mantendo as preferências
  const v = prefs.variant || 0;
  if (v) {
    const sig = ranked.filter((p) => p.signature);
    const rest = ranked.filter((p) => !p.signature);
    const k = (v * 2) % Math.max(rest.length, 1);
    ranked = [...sig, ...rest.slice(k), ...rest.slice(0, k)];
  }

  const used = new Set();
  const outDays = [];
  for (let d = 0; d < days; d++) {
    // Zona do dia: a que reúne as sugestões mais adequadas ainda não usadas (desempate pela ordem habitual)
    const zones = [...new Set(ranked.map((p) => p.zone))];
    const zoneScore = (z) => ranked.filter((p) => p.zone === z && !used.has(p.id)).slice(0, 2).reduce((n, p) => n + score(p), 0)
      + (outDays.some((x) => x.zoneId === z) ? -2 : 0) + (z === ZONE_ORDER[d] ? 0.5 : 0);
    const zone = zones.sort((a, b) => zoneScore(b) - zoneScore(a))[0];
    const pick = [];
    const candidates = [...ranked.filter((p) => p.zone === zone), ...ranked.filter((p) => p.zone !== zone)];
    for (const p of candidates) {
      if (pick.length >= 2) break;
      if (used.has(p.id)) continue;
      if (pick.length && pick[0].zone !== p.zone && candidates.some((c) => c.zone === pick[0].zone && !used.has(c.id) && c.id !== pick[0].id)) continue;
      pick.push(p);
      used.add(p.id);
    }
    if (!pick.length) break;
    const steps = pick.map((p, i) => ({ slot: SLOT_LABEL[i], poiId: p.id, name: p.name, text: walkText(p) || p.planText || p.summary, effort: p.effort, walk: p.walk || null, sources: p.sources }));
    const food = (region.food.places || []).find((f) => f.zone === pick[0].zone && !used.has(f.id));
    if (food && (wanted.has("gastronomia") || prefs.tripType === "romantica")) {
      used.add(food.id);
      steps.push({ slot: "Refeição", poiId: food.id, name: food.name, text: food.planText || food.summary, sources: food.sources });
    }
    if (prefs.tripType === "romantica" && region.eveningIdea && d === 0) steps.push({ slot: "Fim do dia", name: region.eveningIdea.name, text: region.eveningIdea.text, sources: region.eveningIdea.sources });
    outDays.push({ title: `Dia ${d + 1}`, zoneId: pick[0].zone, zone: region.zones?.[pick[0].zone] || "", steps });
  }

  const notes = [
    "Distâncias e tempos de deslocação não são garantidos: confirme-os no Google Maps antes de sair.",
    "Confirme o estado dos percursos, horários e condições meteorológicas nas fontes oficiais."
  ];
  if (wantsWalk && !outDays.some((d) => d.steps.some((s) => s.walk))) notes.unshift("Não encontrei, nas fontes validadas, um percurso a pé compatível com estas preferências.");
  if (prefs.mobility === "reduzida") notes.unshift("Selecionei apenas locais de esforço baixo. A acessibilidade não está garantida: confirme-a previamente junto das entidades responsáveis.");
  if (outDays.length < days) notes.unshift(`Com estas preferências só encontrei sugestões validadas para ${outDays.length} dia${outDays.length === 1 ? "" : "s"}.`);

  const typeLabel = { romantica: "romântica", natureza: "de natureza", familia: "em família", aventura: "de aventura", descanso: "de descanso" }[prefs.tripType];
  const profile = [
    `${days} dia${days > 1 ? "s" : ""}`,
    typeLabel ? `escapadinha ${typeLabel}` : null,
    prefs.interests?.length ? prefs.interests.join(", ") : null,
    prefs.mobility ? PACE_LABEL[prefs.mobility] || null : null,
    prefs.group || null,
    prefs.excluded?.length ? `sem ${prefs.excluded.map((x) => EXCLUDED_LABEL[x] || x).join(", ")}` : null
  ].filter(Boolean).join(" · ");

  const sources = [];
  for (const d of outDays) for (const s of d.steps) for (const src of s.sources || []) if (!sources.some((x) => x.url === src.url)) sources.push(src);
  return { title: typeLabel ? `Itinerário: escapadinha ${typeLabel}` : "Itinerário sugerido", profile, days: outDays, notes, sources };
}
