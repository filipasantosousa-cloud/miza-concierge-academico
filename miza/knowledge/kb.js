/* =====================================================================
   Miza v2.1 · Base de conhecimento (INFORMAÇÃO FACTUAL VALIDADA)
   Cada facto tem fonte e data de consulta. Ver BASE_CONHECIMENTO_MIZA.md.
   Os campos sim* (capacidade e preço base da simulação) são DADOS
   SIMULADOS e estão identificados como tal.
   Não acrescentar factos sem fonte validada.
   ===================================================================== */

const C = "2026-12-20"; // data de consulta

export const SOURCES = {
  hotelHome: { title: "Hotel Rural da Freita · página inicial", url: "https://hotelruraldafreita.pt/", consulted: C },
  hotelAbout: { title: "Hotel Rural da Freita · Sobre nós", url: "https://hotelruraldafreita.pt/sobrenos/", consulted: C },
  hotelRoomParideiras: { title: "Hotel Rural da Freita · quarto Pedras Parideiras", url: "https://hotelruraldafreita.pt/rooms/quarto-1/", consulted: C },
  hotelRoomFrecha: { title: "Hotel Rural da Freita · quarto Frecha da Mizarela", url: "https://hotelruraldafreita.pt/rooms/quarto-2/", consulted: C },
  hotelRoomPedroVelho: { title: "Hotel Rural da Freita · quarto Marco Geodésico de S. Pedro Velho", url: "https://hotelruraldafreita.pt/rooms/quarto-3/", consulted: C },
  hotelRoomPortela: { title: "Hotel Rural da Freita · quarto Portela da Anta", url: "https://hotelruraldafreita.pt/rooms/porteladaanta/", consulted: C },
  hotelRoomDrave: { title: "Hotel Rural da Freita · quarto Drave", url: "https://hotelruraldafreita.pt/rooms/aldeias-tradicionais/", consulted: C },
  hotelRoomRota: { title: "Hotel Rural da Freita · quarto Rota Geossítios", url: "https://hotelruraldafreita.pt/rooms/planalto/", consulted: C },
  hotelRoomDetrelo: { title: "Hotel Rural da Freita · quarto Detrelo da Malhada", url: "https://hotelruraldafreita.pt/rooms/detrelo-da-malhada/", consulted: C },
  hotelRoomViveiros: { title: "Hotel Rural da Freita · quarto Viveiros da Granja", url: "https://hotelruraldafreita.pt/rooms/viveiros-da-granja/", consulted: C },
  hotelRoomBosque: { title: "Hotel Rural da Freita · quarto Bosque do Vidoeiro", url: "https://hotelruraldafreita.pt/rooms/quarto-10/", consulted: C },
  hotelPackages: { title: "Hotel Rural da Freita · Pacotes e ofertas", url: "https://hotelruraldafreita.pt/packages-and-specials/", consulted: C },
  geoHotel: { title: "Arouca Geopark · Hotel Rural da Freita", url: "https://aroucageopark.pt/alojamentos/hotel-rural-da-freita/", consulted: C },
  geoFreita: { title: "Arouca Geopark · Serra da Freita", url: "https://aroucageopark.pt/regioes/serra-da-freita/", consulted: C },
  geoUnesco: { title: "Arouca Geopark · Geoparque Mundial da UNESCO", url: "https://aroucageopark.pt/territorio/mundial-da-unesco/", consulted: C },
  geoFrecha: { title: "Arouca Geopark · Frecha da Mizarela", url: "https://aroucageopark.pt/geossitios/frecha-da-mizarela/", consulted: C },
  geoParideiras: { title: "Arouca Geopark · Casa das Pedras Parideiras", url: "https://aroucageopark.pt/casa-das-pedras-parideiras/", consulted: C },
  geoRadar: { title: "Arouca Geopark · Radar Meteorológico de Arouca", url: "https://aroucageopark.pt/post-gerales/radar-meteorologico-de-arouca/", consulted: C },
  geoDetrelo: { title: "Arouca Geopark · Detrelo da Malhada", url: "https://aroucageopark.pt/geossitios/panoramica-do-detrelo-da-malhada/", consulted: C },
  geoBoroas: { title: "Arouca Geopark · Pedras Boroas do Junqueiro", url: "https://aroucageopark.pt/geossitios/pedras-boroas-do-junqueiro/", consulted: C },
  geoAnta: { title: "Arouca Geopark · Portela da Anta", url: "https://aroucageopark.pt/post-gerales/portela-da-anta/", consulted: C },
  geoMerujal: { title: "Arouca Geopark · Estação da Biodiversidade do Merujal", url: "https://aroucageopark.pt/experiencias/estacao-da-biodiversidade-do-merujal/", consulted: C },
  geoPR7: { title: "Arouca Geopark · PR7 Nas Escarpas da Mizarela", url: "https://aroucageopark.pt/percursos/nas-escarpas-da-mizarela/", consulted: C },
  geoPR16: { title: "Arouca Geopark · S. Pedro Velho", url: "https://aroucageopark.pt/percursos/s-pedro-velho/", consulted: C },
  geoPaiva: { title: "Arouca Geopark · Passadiços do Paiva", url: "https://aroucageopark.pt/experiencias/passadicos-do-paiva/", consulted: C },
  geoParadinha: { title: "Arouca Geopark · Paradinha", url: "https://aroucageopark.pt/experiencias/paradinha/", consulted: C },
  geoMourinha: { title: "Arouca Geopark · Icnofósseis de Mourinha", url: "https://aroucageopark.pt/geossitios/icnofosseis-de-mourinha/", consulted: C },
  geoMosteiro: { title: "Arouca Geopark · Mosteiro e Museu de Arte Sacra", url: "https://aroucageopark.pt/post-gerales/mosteiro-de-arouca/", consulted: C },
  geoCentro: { title: "Arouca Geopark · Centro Histórico", url: "https://aroucageopark.pt/regioes/centro-historico/", consulted: C },
  geoSraMo: { title: "Arouca Geopark · Panorâmica da Senhora da Mó", url: "https://aroucageopark.pt/geossitios/panoramica-da-senhora-da-mo/", consulted: C },
  geoGastronomia: { title: "Arouca Geopark · Gastronomia e vinhos", url: "https://aroucageopark.pt/experienciar/top-6/gastronomia-e-vinhos/", consulted: C },
  geoRestauracao: { title: "Arouca Geopark · Restauração", url: "https://aroucageopark.pt/restauracao/", consulted: C },
  geoCasaCampo: { title: "Arouca Geopark · Casa no Campo", url: "https://aroucageopark.pt/restauracao/casa-no-campo/", consulted: C },
  geoParlamento: { title: "Arouca Geopark · Parlamento", url: "https://aroucageopark.pt/restauracao/parlamento/", consulted: C },
  geoTasquinha: { title: "Arouca Geopark · Tasquinha da Quinta", url: "https://aroucageopark.pt/restauracao/tasquinha-da-quinta/", consulted: C },
  geoAssembleia: { title: "Arouca Geopark · Assembleia Wine Bar & Restaurant", url: "https://aroucageopark.pt/restauracao/assembleia-wine-bar-restaurant/", consulted: C }
};
const S = SOURCES;

/* ----------------------------- alojamentos ----------------------------- */
/* Nomes e preços «desde»: página inicial do hotel. Descrição, equipamento e preçário:
   página de cada quarto (9 de 10 consultadas; a página do quarto Passadiços do Paiva
   devolveu a verificação anti-robô, que não foi contornada). Cada quarto tem o nome de
   um lugar do território e a descrição oficial fala desse lugar, não do interior do quarto.
   simCapacity: DADO SIMULADO (capacidade por quarto não publicada; 2 quartos com 4 lugares
   e 8 com 2 perfazem a capacidade máxima de 24 pessoas indicada pelo Arouca Geopark). */
const VALIDATED_FEATURES = ["Mini frigorífico", "Ar condicionado", "TV e Wi-Fi", "Secador"];
/** Preçário publicado nas páginas dos quartos (igual nos 9 quartos consultados). */
const PRICE_TABLE = [
  { label: "Época baixa (1 de outubro a 31 de maio, dias de semana)", value: "50–60 €" },
  { label: "Época alta (1 de junho a 30 de setembro), fins de semana e feriados", value: "65–75 €" },
  { label: "Épocas festivas (Carnaval, Páscoa, Natal e Ano Novo)", value: "65–75 €" }
];
const room = (id, name, from, simCapacity, extra = {}) => ({
  id, name, priceFrom: from, simCapacity,
  summary: extra.summary || "Nome e preço «desde» publicados na página inicial do hotel.",
  inspiration: extra.inspiration || null,
  features: extra.features || [],
  priceTable: extra.features ? PRICE_TABLE : null,
  pending: extra.pending || null,
  capacityNote: "Capacidade simulada: a capacidade de cada quarto não está publicada.",
  match: extra.match,
  sources: extra.sources || [S.hotelHome]
});
const v = (source, summary, inspiration) => ({ summary, inspiration, features: VALIDATED_FEATURES, sources: [source, S.hotelHome] });

const ROOMS = [
  room("pedras-parideiras", "Pedras Parideiras", 65, 4, { match: ["pedras parideiras", "parideiras"],
    ...v(S.hotelRoomParideiras, "Inspirado nas Pedras Parideiras, junto à aldeia da Castanheira: um fenómeno geológico raro e um dos locais de maior valor científico do Arouca Geopark.",
      "A página do quarto recomenda visitar o Centro de Interpretação das Pedras Parideiras.") }),
  room("frecha-da-mizarela", "Frecha da Mizarela", 65, 4, { match: ["frecha da mizarela", "frecha"],
    ...v(S.hotelRoomFrecha, "Inspirado na Frecha da Mizarela, a maior queda de água de Portugal continental, na aldeia da Mizarela, onde fica o hotel.", null) }),
  room("s-pedro-velho", "Marco Geodésico de S. Pedro Velho", 55, 2, { match: ["s pedro velho", "sao pedro velho", "marco geodesico", "pedro velho"],
    ...v(S.hotelRoomPedroVelho, "Inspirado no segundo ponto mais alto da Serra da Freita (1077 m), com vistas da montanha ao mar: um lugar sugestivo para o pôr do sol.", null) }),
  room("portela-da-anta", "Portela da Anta", 55, 2, { match: ["portela da anta", "portela"],
    ...v(S.hotelRoomPortela, "Inspirado na Portela da Anta, monumento megalítico do planalto da serra, do final do quarto milénio a.C.", null) }),
  room("passadicos-do-paiva", "Passadiços do Paiva", 65, 2, { match: ["passadicos do paiva", "passadicos"],
    pending: "A página deste quarto não pôde ser consultada (verificação anti-robô); descrição e equipamento por validar." }),
  room("drave", "Drave", 55, 2, { match: ["drave"],
    ...v(S.hotelRoomDrave, "Inspirado nas aldeias tradicionais da serra e na simplicidade das suas gentes, cheias de histórias e tradições.", null) }),
  room("rota-geossitios", "Rota Geossítios", 65, 2, { match: ["rota geossitios", "rota dos geossitios", "geossitios"],
    ...v(S.hotelRoomRota, "Inspirado no planalto da montanha e nos percursos pedestres que revelam as rochas moldadas pela erosão e a pastorícia da raça arouquesa.", null) }),
  room("detrelo-da-malhada", "Detrelo da Malhada", 55, 2, { match: ["detrelo da malhada", "detrelo"],
    ...v(S.hotelRoomDetrelo, "Inspirado no ponto mais alto da Serra da Freita (1099 m), com vista sobre o vale de Arouca, o litoral e as serras vizinhas.", null) }),
  room("viveiros-da-granja", "Viveiros da Granja", 65, 2, { match: ["viveiros da granja", "viveiros"],
    ...v(S.hotelRoomViveiros, "Inspirado nos Viveiros da Granja, um santuário de biodiversidade e conservação da natureza, de tons, aromas e sons.", null) }),
  room("bosque-do-vidoeiro", "Bosque do Vidoeiro", 65, 2, { match: ["bosque do vidoeiro", "vidoeiro", "bosque"],
    ...v(S.hotelRoomBosque, "Inspirado num pequeno bosque de vidoeiros e abetos-Douglas, entre ribeiros de montanha e grande diversidade de fauna.", null) })
];

/* ------------------------------- contactos ------------------------------- */
const CONTACTS = {
  items: [
    { label: "Telefone", value: "+351 256 130 993", href: "tel:+351256130993", note: "chamada para a rede fixa nacional" },
    { label: "Telemóvel", value: "+351 910 782 266", href: "tel:+351910782266", note: "chamada para a rede móvel nacional; indicado pelo Arouca Geopark" },
    { label: "Email", value: "geral@hotelruraldafreita.pt", href: "mailto:geral@hotelruraldafreita.pt" },
    { label: "Morada", value: "Estrada da Frecha da Mizarela, n.º 312, 4540-013 Mizarela, Arouca" },
    { label: "Website oficial", value: "hotelruraldafreita.pt", href: "https://hotelruraldafreita.pt/" }
  ],
  sources: [S.hotelHome, S.geoHotel]
};

/* -------------------------------- temas -------------------------------- */
const TOPICS = {
  overview: {
    title: "O Hotel Rural da Freita",
    answer: "O Hotel Rural da Freita fica na aldeia da Mizarela, em pleno planalto da Serra da Freita, com vista para a Frecha da Mizarela. Tem 9 quartos e 1 quarto com kitchenette, de decoração moderna num espaço rural, e pequeno-almoço com produtos regionais.",
    facts: ["A cerca de 100 metros da praia fluvial (segundo o hotel).", "Distâncias indicadas pelo hotel: 57 km do Porto, 82 km do aeroporto e 65 km de Aveiro.", "Pequeno-almoço incluído, à base de produtos regionais.", "Registo RNET n.º 7666.", "O Arouca Geopark é Geoparque Mundial da UNESCO, com 41 geossítios."],
    sources: [S.hotelAbout, S.hotelHome, S.geoHotel, S.geoUnesco],
    related: ["rooms", "amenities", "policies"]
  },
  rooms: {
    title: "Alojamento",
    answer: "O hotel tem **10 quartos**, cada um com o nome de um lugar do território. Segundo o Arouca Geopark, há quartos duplos, duplos twin e um duplo com kitchenette, todos com WC privativo.",
    facts: ["Equipamento indicado nas páginas dos quartos: mini frigorífico, ar condicionado, TV e Wi-Fi, secador.", "Preços «desde» na página inicial: 55 € ou 65 € por noite, consoante o quarto.", "Preçário nas páginas dos quartos: 50–60 € na época baixa (dias de semana) e 65–75 € na época alta, fins de semana, feriados e épocas festivas."],
    unknown: "A tipologia e a capacidade de cada quarto não estão publicadas: a equipa confirma qual é o mais adequado. Os valores «desde» da página inicial e o preçário das páginas dos quartos não coincidem em todos os casos; a tarifa final é sempre confirmada pela equipa.",
    sources: [S.hotelHome, S.hotelRoomRota, S.geoHotel],
    related: ["amenities", "breakfast", "policies"]
  },
  amenities: {
    title: "Comodidades e serviços",
    answer: "Comodidades indicadas na ficha do hotel no Arouca Geopark:",
    facts: ["Estacionamento gratuito.", "Wi-Fi gratuito.", "Ar condicionado e WC privativo.", "Jardim.", "Cozinha.", "Acesso à mobilidade condicionada.", "Estabelecimento para não fumadores.", "Nos quartos (páginas oficiais): mini frigorífico, ar condicionado, TV e Wi-Fi, secador."],
    unknown: "Outros serviços (por exemplo, refeições além do pequeno-almoço, animais de estimação ou atividades organizadas) não estão confirmados nas fontes consultadas: contacte a equipa.",
    sources: [S.geoHotel, S.hotelRoomRota, S.hotelRoomBosque],
    related: ["breakfast", "policies", "contacts"]
  },
  breakfast: {
    title: "Pequeno-almoço",
    answer: "O pequeno-almoço está incluído e é servido das **08h30 às 10h30**, de segunda a domingo.",
    facts: ["Pequeno-almoço incluído, à base de produtos regionais (página «Sobre nós»).", "Horário: 08h30–10h30, segunda a domingo (páginas dos quartos do hotel)."],
    unknown: "A existência de outras refeições no hotel não está confirmada nas fontes consultadas.",
    sources: [S.hotelRoomRota, S.hotelAbout, S.geoHotel],
    related: ["amenities", "policies"]
  },
  policies: {
    title: "Condições e políticas",
    answer: "Horários publicados no website do hotel: **check-in** a partir das 14h30 até às 19h30 do dia de chegada; **check-out** das 08h30 às 11h30 do dia de partida.",
    facts: ["Os pedidos feitos pelo website do hotel aceitam até 4 adultos e até 4 crianças por pedido.", "Estabelecimento para não fumadores (Arouca Geopark).", "Atenção: a ficha do Arouca Geopark indica check-in às 15h00 e check-out às 11h30. Perante esta divergência, confirme com a equipa."],
    unknown: "As condições gerais de cancelamento e pagamento, animais de estimação e camas extra não estão publicadas: são indicadas pela equipa do hotel. Os pacotes publicados têm condições de cancelamento próprias.",
    sources: [S.hotelRoomRota, S.geoHotel],
    related: ["contacts", "rooms"]
  },
  packages: {
    title: "Pacotes e ofertas especiais",
    answer: "Estas são as propostas publicadas na página «Pacotes especiais» do website do hotel. Os valores são «a partir de» e a disponibilidade atual de cada pacote é confirmada pela equipa.",
    offers: [
      { name: "Pacote Romântico · Fim de semana a dois", price: "a partir de 60 €", items: ["1 noite em quarto superior com vista para a montanha", "Espumante e doce regional"] },
      { name: "Sentir a Freita", price: "a partir de 100 €", items: ["1 noite com pequeno-almoço de produtos locais", "Percurso pedestre de 7 km a partir do hotel (cerca de 3 h, dificuldade média), pela Frecha da Mizarela e pelas Pedras Parideiras", "1 jantar no restaurante Mirafreita e 1 reforço energético"] },
      { name: "360º · Da montanha ao mar", price: "a partir de 92 €", items: ["1 noite com pequeno-almoço de produtos locais", "Visita guiada de cerca de 1h30: S. Pedro Velho, Detrelo da Malhada, Radar Meteorológico e Frecha da Mizarela (sujeita a marcação e meteorologia)"] },
      { name: "Voucher oferta", price: "a partir de 55 €", items: ["Alojamento em quarto superior com vista para a montanha", "Pequeno-almoço incluído"] },
      { name: "Pacote Romântico · Dia dos Namorados", price: null, items: ["1 noite para duas pessoas", "Degustação de Pinguça e doce regional, decoração romântica, espumante e bombons", "Late check-out"] }
    ],
    facts: ["Condições publicadas nos pacotes: cancelamentos feitos a menos de 2 dias da chegada (hora limite 18h00) têm a penalização de 1 noite.", "Nos pacotes «Sentir a Freita» e «360º»: oferta de 1 criança até 12 anos em quarto superior duplo; crianças dos 13 aos 16 anos pagam 50%."],
    unknown: "A página não indica datas de validade das ofertas. O preço do pacote do Dia dos Namorados não está indicado.",
    sources: [S.hotelPackages],
    related: ["contacts", "rooms"]
  },
  contacts: {
    title: "Contactos e localização",
    answer: "Contactos oficiais do Hotel Rural da Freita:",
    facts: ["Telefone: +351 256 130 993 (rede fixa nacional).", "Telemóvel: +351 910 782 266 (rede móvel nacional; indicado pelo Arouca Geopark).", "Email: geral@hotelruraldafreita.pt.", "Morada: Estrada da Frecha da Mizarela, n.º 312, 4540-013 Mizarela, Arouca.", "Website: hotelruraldafreita.pt."],
    unknown: "Para direções e tempos de deslocação, use o Google Maps; não garanto estimativas de viagem.",
    sources: [S.hotelHome, S.geoHotel],
    related: ["overview", "policies"]
  }
};

/* ------------------------------- região ------------------------------- */
/* effort (para filtrar por mobilidade): baixo = visita sem percurso pedestre
   relevante; medio = percurso curto de dificuldade baixa ou acesso não confirmado;
   alto = percurso de dificuldade média/alta ou alta (classificação oficial). */
const POIS = [
  { id: "frecha", name: "Frecha da Mizarela", category: "Geossítio · relevância nacional", zone: "freita", featured: true, signature: true, effort: "baixo",
    tags: ["natureza", "geologia", "fotografia", "romantica", "familia"],
    summary: "A mais alta e uma das mais belas cascatas de Portugal continental: o rio Caima despenha-se a mais de 60 metros de altura.",
    facts: ["Pode ser apreciada a partir do miradouro próximo da aldeia da Mizarela, da aldeia da Castanheira ou pelo percurso PR7.", "Formada pela erosão diferencial entre xistos e granitos.", "Integra o itinerário A «Freita, a Serra Encantada» da Rota dos Geossítios."],
    planText: "Miradouro junto à aldeia da Mizarela, com vista sobre a queda de água do rio Caima.",
    match: ["frecha da mizarela", "frecha", "mizarela", "cascata"], sources: [S.geoFrecha] },
  { id: "parideiras", name: "Pedras Parideiras · Casa das Pedras Parideiras", category: "Geossítio · relevância internacional", zone: "freita", featured: true, signature: true, effort: "baixo",
    tags: ["geologia", "cultura", "familia", "natureza"],
    summary: "Fenómeno geológico da aldeia da Castanheira (Granito Nodular da Castanheira), classificado como geossítio de relevância internacional e Monumento Natural Local.",
    facts: ["Centro de interpretação com auditório, exposições e visita guiada.", "Horário publicado: 09h30–12h30 e 14h00–17h00; encerra a 1 de janeiro, Domingo de Páscoa, 24 e 25 de dezembro e na tarde de 31 de dezembro.", "Contacto: +351 256 484 093."],
    note: "Confirme horários e preços na fonte antes da visita.",
    planText: "Visita ao centro de interpretação e à aldeia da Castanheira.",
    match: ["pedras parideiras", "parideiras", "casa das pedras", "castanheira"], sources: [S.geoParideiras] },
  { id: "radar", name: "Radar Meteorológico de Arouca · Costa da Castanheira", category: "Panorâmica · geossítio", zone: "freita", effort: "baixo",
    tags: ["fotografia", "natureza", "geologia", "familia"],
    summary: "Infraestrutura do IPMA junto à aldeia da Castanheira; do piso panorâmico avista-se o planalto da Freita, o vale do Caima e, em dias límpidos, a Ria de Aveiro e o Atlântico.",
    facts: ["Visita com marcação prévia obrigatória.", "Contacto: +351 256 484 093."],
    planText: "Piso panorâmico do radar (marcação prévia obrigatória).",
    match: ["radar", "radar meteorologico", "costa da castanheira"], sources: [S.geoRadar] },
  { id: "detrelo", name: "Miradouro do Detrelo da Malhada", category: "Geossítio · miradouro", zone: "freita", featured: true, effort: "baixo",
    tags: ["fotografia", "natureza", "romantica", "descanso"],
    summary: "Miradouro a 1099 metros de altitude, na encosta norte da Serra da Freita; em dias límpidos avista-se o Marão, o Gerês e o litoral do Porto.",
    facts: ["Nas imediações fica o ponto mais alto da Serra da Freita.", "Passa por aqui o percurso pedestre PR16."],
    planText: "Miradouro sobre o vale de Arouca e as serras do norte.",
    match: ["detrelo da malhada", "detrelo", "malhada"], sources: [S.geoDetrelo] },
  { id: "boroas", name: "Pedras Boroas do Junqueiro", category: "Geossítio", zone: "freita", effort: "medio",
    tags: ["geologia", "natureza", "fotografia"],
    summary: "Blocos de granito arredondados com fissuras poligonais que lembram a côdea da broa de milho.",
    facts: ["Junto às linhas de água há pequenas turfeiras e matos de urze, tojo e carqueja.", "Acessível pelo percurso PR15."],
    note: "Condições de acesso não confirmadas nas fontes consultadas.",
    planText: "Formas graníticas curiosas no interior do planalto.",
    match: ["pedras boroas", "boroas", "junqueiro"], sources: [S.geoBoroas] },
  { id: "anta", name: "Portela da Anta", category: "Património arqueológico", zone: "freita", effort: "medio",
    tags: ["cultura", "historia"],
    summary: "Grande sepultura megalítica coletiva (mamoa com cerca de 35 metros de diâmetro, com dólmen e corredor), ocupada entre os finais do V milénio a.C. e os inícios do IV.",
    facts: ["Integra o percurso Região Serra da Freita do Iter Hominis."],
    note: "Condições de acesso não confirmadas nas fontes consultadas.",
    planText: "Monumento megalítico do planalto da Freita.",
    match: ["portela da anta", "mamoa", "dolmen", "anta"], sources: [S.geoAnta] },
  { id: "merujal", name: "Estação da Biodiversidade do Merujal", category: "Percurso interpretativo", zone: "freita", effort: "baixo",
    // Dados do percurso transcritos dos factos validados (sem duração publicada nas fontes consultadas).
    walk: { difficulty: "baixa", length: "1,7 km", duration: null },
    tags: ["natureza", "caminhadas", "familia"],
    summary: "Percurso linear de 1,7 km com nove painéis sobre a biodiversidade da serra, do Parque de Campismo do Merujal até perto da Frecha da Mizarela.",
    facts: ["Dificuldade: baixa (classificação oficial).", "Época aconselhada: todo o ano."],
    planText: "Percurso curto de dificuldade baixa, com painéis sobre fauna e flora.",
    match: ["merujal", "estacao da biodiversidade", "ebio", "biodiversidade"], sources: [S.geoMerujal] },
  { id: "pr7", name: "PR7 · Nas Escarpas da Mizarela", category: "Percurso pedestre", zone: "freita", effort: "alto",
    walk: { difficulty: "médio/alto", length: "8 km", duration: "3h30" },
    tags: ["caminhadas", "natureza", "aventura", "fotografia"],
    summary: "Percurso circular de 8 km com vistas privilegiadas sobre a Frecha da Mizarela, com início no Parque de Campismo do Merujal.",
    facts: ["Duração média: 3h30.", "Dificuldade: médio/alto.", "Época aconselhada: todo o ano; no inverno pode haver neve e gelo."],
    planText: "Percurso de 8 km (médio/alto) pelas escarpas da Mizarela.",
    match: ["pr7", "pr 7", "escarpas da mizarela", "escarpas"], sources: [S.geoPR7] },
  { id: "pr16", name: "S. Pedro Velho", category: "Percurso pedestre", zone: "freita", effort: "alto",
    walk: { difficulty: "médio/alto", length: "12 km", duration: "3h30" },
    tags: ["caminhadas", "natureza", "fotografia"],
    summary: "São Pedro Velho, a 1077 metros, é um dos pontos mais altos do Arouca Geopark, com vista sobre o planalto da Freita.",
    facts: ["Percurso de 12 km.", "Duração média: 3h30.", "Dificuldade: médio/alto."],
    planText: "Percurso de 12 km (médio/alto) até um dos pontos mais altos do Geopark.",
    match: ["s pedro velho", "sao pedro velho", "pedro velho", "pr16", "marco geodesico"], sources: [S.geoPR16] },
  { id: "paiva", name: "Passadiços do Paiva", category: "Percurso pedestre", zone: "paiva", featured: true, effort: "alto", notForChildren: false,
    walk: { difficulty: "alta", length: "8,3 km", duration: "3h00" },
    tags: ["caminhadas", "natureza", "aventura", "geologia", "fotografia"],
    summary: "Oito quilómetros pela margem esquerda do rio Paiva, entre as zonas de Areinho e Espiunca, atravessando cinco geossítios.",
    facts: ["Extensão: 8,3 km, linear.", "Duração média: 3h00.", "Dificuldade: alta, com cerca de 1000 degraus.", "Contacto: +351 256 940 258."],
    note: "Confirme as condições de acesso e de bilhética no website oficial dos Passadiços.",
    links: [{ title: "passadicosdopaiva.pt", url: "https://passadicosdopaiva.pt/" }],
    planText: "Percurso de 8,3 km (dificuldade alta) ao longo do rio Paiva.",
    match: ["passadicos do paiva", "passadicos", "paiva", "areinho", "espiunca"], sources: [S.geoPaiva] },
  { id: "paradinha", name: "Aldeia da Paradinha", category: "Aldeia tradicional", zone: "paiva", effort: "medio",
    tags: ["cultura", "fotografia", "romantica", "descanso"],
    summary: "Aldeia de casas de xisto, com eiras, canastros, fornos e adegas, sobre as águas do rio Paiva.",
    facts: ["Dificuldade: baixa (classificação oficial)."],
    planText: "Passeio pela aldeia de xisto junto ao Paiva.",
    match: ["paradinha", "aldeia de xisto"], sources: [S.geoParadinha] },
  { id: "mourinha", name: "Icnofósseis de Mourinha", category: "Geossítio · relevância internacional", zone: "paiva", effort: "medio",
    walk: { difficulty: null, length: "1,5 km (percurso PR5)", duration: null },
    tags: ["geologia", "caminhadas"],
    summary: "Pistas fósseis (Cruziana) deixadas por trilobites há cerca de 475 milhões de anos.",
    facts: ["Observável no percurso PR5, linear, com 1,5 km."],
    planText: "Pistas fósseis de trilobites no percurso PR5 (1,5 km).",
    match: ["mourinha", "icnofosseis", "trilobites", "fosseis"], sources: [S.geoMourinha] },
  { id: "mosteiro", name: "Mosteiro de Arouca e Museu de Arte Sacra", category: "Monumento Nacional", zone: "arouca", featured: true, effort: "baixo",
    tags: ["cultura", "historia", "descanso", "romantica"],
    summary: "Mosteiro fundado entre 915 e 925, no coração do vale de Arouca, ligado à Rainha Santa Mafalda; o edifício atual data dos séculos XVII e XVIII.",
    facts: ["A visita inclui o claustro, a cozinha, a sala do capítulo e o Museu de Arte Sacra.", "Encerra à segunda-feira, nos feriados e a 24 de dezembro.", "Contacto: +351 256 943 321."],
    note: "Confirme os horários de visita na fonte.",
    planText: "Visita ao mosteiro e ao Museu de Arte Sacra (encerra à segunda-feira).",
    match: ["mosteiro", "museu de arte sacra", "arte sacra", "santa mafalda"], sources: [S.geoMosteiro] },
  { id: "centro", name: "Centro Histórico de Arouca", category: "Património", zone: "arouca", effort: "baixo",
    tags: ["cultura", "gastronomia", "descanso", "romantica"],
    summary: "Centro com cerca de nove a dez séculos de história, que cresceu em torno do mosteiro, com parques e jardins.",
    facts: ["Terra da doçaria conventual: castanhas doces, charutos ou roscas de amêndoa e barrigas de freira.", "Pão de ló de Arouca, cavacas e melindres são doces de referência."],
    planText: "Passeio pelo centro histórico e pausa para doçaria conventual.",
    match: ["centro historico", "vila de arouca", "doces conventuais", "doçaria"], sources: [S.geoCentro, S.geoGastronomia] },
  { id: "sramo", name: "Panorâmica da Senhora da Mó", category: "Geossítio · miradouro", zone: "arouca", effort: "medio",
    tags: ["fotografia", "cultura", "romantica"],
    summary: "Miradouro com capela sobre a vila de Arouca, com vista para o vale do Arda, a Serra da Freita e, em dias límpidos, a região do Porto.",
    facts: ["Festa em honra de Nossa Senhora da Mó a 7 e 8 de setembro."],
    note: "Condições de acesso não confirmadas nas fontes consultadas.",
    planText: "Miradouro sobre o vale de Arouca.",
    match: ["senhora da mo", "sra da mo"], sources: [S.geoSraMo] }
];

const FOOD = {
  title: "Gastronomia e restauração",
  answer: "Segundo o Arouca Geopark, destacam-se os pratos de carne arouquesa (vitela assada no forno, bife à moda de Alvarenga, posta grelhada), o cabrito assado em forno a lenha, os vinhos verdes da região e a doçaria conventual.",
  facts: ["Doçaria conventual: castanhas doces, charutos ou roscas de amêndoa e barrigas de freira.", "O diretório de restauração do Arouca Geopark lista estabelecimentos por zona, com contactos e horários."],
  unknown: "Horários e dias de encerramento podem mudar: confirme diretamente com o restaurante antes da visita.",
  sources: [S.geoGastronomia, S.geoRestauracao],
  places: [
    { id: "casa-no-campo", name: "Casa no Campo", category: "Restaurante · Serra da Freita (Moldes)", zone: "freita",
      summary: "Cozinha tradicional com vista sobre o vale de Moldes: bacalhau na broa, assado no forno, sopa seca e leite-creme.",
      facts: ["Almoço 12h30–15h00; jantar 19h30–22h00.", "Encerra à terça-feira.", "Opções vegetarianas e acesso a mobilidade condicionada.", "Contacto: +351 256 941 900."],
      note: "Informação do diretório do Arouca Geopark; confirme com o restaurante.",
      planText: "Refeição tradicional com vista sobre o vale de Moldes (encerra à terça-feira).",
      sources: [S.geoCasaCampo] },
    { id: "parlamento", name: "Parlamento", category: "Restaurante · Centro Histórico de Arouca", zone: "arouca",
      summary: "Numa das ruas mais antigas da vila (Travessa da Ribeira), alia cozinha e decoração tradicionais com um toque moderno.",
      facts: ["Encerra à terça-feira e ao domingo ao jantar.", "Opções vegetarianas e acesso a mobilidade condicionada.", "Contacto: +351 256 949 604."],
      note: "Informação do diretório do Arouca Geopark; confirme horários com o restaurante.",
      planText: "Jantar de cozinha tradicional no centro histórico (encerra à terça-feira e ao domingo ao jantar).",
      sources: [S.geoParlamento] },
    { id: "tasquinha", name: "Tasquinha da Quinta", category: "Restaurante · Centro Histórico de Arouca", zone: "arouca",
      summary: "Tasquinha moderna numa rua típica do centro da vila, com sabores tradicionais.",
      facts: ["Encerra à segunda-feira.", "Horário indicado: 11h00–22h00.", "Contacto: +351 256 944 080."],
      note: "Informação do diretório do Arouca Geopark; confirme horários com o restaurante.",
      planText: "Refeição numa tasquinha do centro da vila (encerra à segunda-feira).",
      sources: [S.geoTasquinha] },
    { id: "assembleia", name: "Assembleia Wine Bar & Restaurant", category: "Restaurante · Centro Histórico de Arouca", zone: "arouca",
      summary: "Pratos tradicionais, opções mais «gourmet» e refeições rápidas, num espaço de decoração moderna.",
      facts: ["Encerra à quinta-feira.", "Opções vegetarianas e acesso a mobilidade condicionada.", "Contacto: +351 256 944 392."],
      note: "Informação do diretório do Arouca Geopark; confirme horários com o restaurante.",
      planText: "Refeição no centro histórico, com opções tradicionais e vegetarianas (encerra à quinta-feira).",
      sources: [S.geoAssembleia] }
  ]
};

export const KB = {
  hotel: {
    name: "Hotel Rural da Freita",
    rooms: ROOMS,
    contacts: CONTACTS,
    topics: TOPICS,
    compareAttributes: [
      { key: "capacity", label: "Capacidade (simulada)" },
      { key: "ac", label: "Ar condicionado", match: /ar condicionado/i },
      { key: "fridge", label: "Mini frigorífico", match: /frigor/i },
      { key: "tv", label: "TV e Wi-Fi", match: /tv/i },
      { key: "dryer", label: "Secador", match: /secador/i }
    ]
  },
  region: {
    intro: "À volta do hotel estende-se a Serra da Freita, a «Serra Encantada», com 17 dos 41 geossítios do Arouca Geopark. Deixo-lhe algumas sugestões:",
    zones: { freita: "Serra da Freita", arouca: "Vila de Arouca", paiva: "Vale do Paiva" },
    pois: POIS,
    food: FOOD,
    eveningIdea: null
  },
  site: {
    heroText: "Na aldeia da Mizarela, no planalto da Serra da Freita, em pleno Arouca Geopark, Geoparque Mundial da UNESCO.",
    topics: ["overview", "amenities", "breakfast", "policies"]
  }
};
