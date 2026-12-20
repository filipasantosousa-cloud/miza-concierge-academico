/* =====================================================================
   Miza v2.1 · Fotografias (recursos visuais)
   Só são mostradas fotografias com utilização AUTORIZADA para este
   protótipo. Para acrescentar uma fotografia:
     1. obter autorização do titular (hotel, Arouca Geopark ou autor);
     2. guardar o ficheiro otimizado em site/assets/photos/ (JPEG ou WebP,
        cerca de 800×500 px, até ~120 KB);
     3. preencher a entrada abaixo com src, alt, credit e authorized: true.
   Sem autorização, a interface mostra um cartão ilustrado (sem fotografia),
   nunca uma imagem genérica ou gerada por IA no lugar do local real.
   Lista dos recursos em falta: docs/RECURSOS_VISUAIS_MIZA.md
   ===================================================================== */

const pending = (alt) => ({ src: null, alt, credit: null, authorized: false });

export const MEDIA = {
  // Alojamentos: fotografias do interior de cada quarto (titular: Hotel Rural da Freita)
  "room:pedras-parideiras": pending("Quarto Pedras Parideiras"),
  "room:frecha-da-mizarela": pending("Quarto Frecha da Mizarela"),
  "room:s-pedro-velho": pending("Quarto Marco Geodésico de S. Pedro Velho"),
  "room:portela-da-anta": pending("Quarto Portela da Anta"),
  "room:passadicos-do-paiva": pending("Quarto Passadiços do Paiva"),
  "room:drave": pending("Quarto Drave"),
  "room:rota-geossitios": pending("Quarto Rota Geossítios"),
  "room:detrelo-da-malhada": pending("Quarto Detrelo da Malhada"),
  "room:viveiros-da-granja": pending("Quarto Viveiros da Granja"),
  "room:bosque-do-vidoeiro": pending("Quarto Bosque do Vidoeiro"),
  // Território (titular habitual: Arouca Geopark, «todos os direitos reservados»)
  "poi:frecha": pending("Frecha da Mizarela"),
  "poi:parideiras": pending("Pedras Parideiras"),
  "poi:radar": pending("Radar Meteorológico de Arouca, na Costa da Castanheira"),
  "poi:detrelo": pending("Miradouro do Detrelo da Malhada"),
  "poi:paiva": pending("Passadiços do Paiva"),
  "poi:mosteiro": pending("Mosteiro de Arouca")
};

/** Fotografia autorizada para um elemento, ou null. */
export function photoFor(kind, id) {
  const m = MEDIA[`${kind}:${id}`];
  return m && m.authorized && m.src ? { src: m.src, alt: m.alt, credit: m.credit } : null;
}

/** Elementos ainda sem fotografia autorizada (usado no modo de avaliação e na documentação). */
export function missingPhotos() {
  return Object.entries(MEDIA).filter(([, m]) => !(m.authorized && m.src)).map(([k, m]) => ({ key: k, alt: m.alt }));
}
