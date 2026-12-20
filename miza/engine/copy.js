/* =====================================================================
   Miza v2.1 · Textos da personagem (português de Portugal)
   Tom: acolhedor, claro, rigoroso e prestável; nunca insistente.
   ===================================================================== */

/** Mensagem de boas-vindas (reformulada na intervenção final: o hotel é o caso de estudo, não o operador). */
export const WELCOME = "Olá! Sou a Miza, a sua concierge digital da Serra da Freita. Posso ajudar a preparar a sua visita, explorar opções de alojamento e simular pedidos de reserva.\n\nVamos descobrir juntos a Serra da Freita? 🌿";

/** Aviso académico obrigatório: não alterar. */
export const DISCLAIMER = "Protótipo académico não oficial, desenvolvido no âmbito da Pós-Graduação em Marketing Digital e IA Aplicada — ISVOUGA. As operações de reserva e autenticação são simuladas. Não introduza dados pessoais reais.";

/** Nota obrigatória sempre que são apresentados valores em euros. */
export const PRICE_NOTE = "Valores de referência; disponibilidade e tarifa final sujeitas a confirmação pela equipa do hotel.";

/** Transparência sobre a tecnologia (mostrada a pedido e no painel «Sobre o protótipo»). */
export const ABOUT = [
  "Sou um assistente conversacional baseado em regras e reconhecimento de intenções, sem recurso a IA generativa durante a interação. Não sou uma pessoa.",
  "Sou um projeto académico com o Hotel Rural da Freita como caso de estudo: não sou um canal oficial de atendimento nem de reservas do hotel.",
  "Interpreto as mensagens com regras de linguagem programadas (intenções, sinónimos, datas e erros comuns) e respondo apenas com a base de conhecimento validada do protótipo.",
  "Disponibilidade, valores estimados, pedidos, autenticação e estados são simulados, com dados fictícios. Nada é enviado ao hotel.",
  "Quando não sei ou não posso responder com segurança, digo-o e indico os contactos oficiais da equipa."
];

const SYS_NAME = { reservas: "sistema de reservas", crm: "registo de pedidos (CRM)", autenticacao: "serviço de autenticação", atendimento: "sistema de atendimento", interface: "assistente" };

export const TEXT = {
  home: "Em que posso ajudar agora?",
  resetDone: "Conversa reiniciada. Os dados desta sessão (datas, preferências, pedidos simulados criados e sessão autenticada) foram eliminados.",
  greet: "Olá! Diga-me o que procura: consultar datas, acompanhar um pedido, conhecer o hotel ou descobrir a Serra da Freita.",
  thanks: "Foi um gosto ajudar. Se precisar de mais alguma coisa, estou por aqui.",
  bye: "Obrigada pela visita. Antes de sair, quer avaliar esta conversa? É opcional e anónimo.",
  capabilities: [
    "Consultar disponibilidade e preços simulados, comparar alojamentos e submeter um pedido de reserva.",
    "Acompanhar um pedido existente, depois de validar a titularidade, e submeter solicitações de alteração.",
    "Responder sobre o alojamento, serviços, pequeno-almoço, condições, pacotes e contactos, com base em fontes oficiais.",
    "Apresentar património natural, geológico e cultural da Serra da Freita e de Arouca.",
    "Construir um itinerário à medida da duração, interesses, mobilidade e grupo."
  ],
  helpLimits: "Não confirmo reservas nem executo alterações, cancelamentos, pagamentos ou reembolsos: essas decisões são sempre da equipa do hotel, a quem o posso encaminhar a qualquer momento.",
  fallback1: "Desculpe, não tenho a certeza de ter percebido. Pode reformular, ou escolher uma das opções abaixo?",
  fallback2: "Continuo sem conseguir ajudar com esse pedido. Escolha uma opção ou, se preferir, encaminho-o para a equipa do hotel.",
  clarify: "Para lhe dar a resposta certa, a que se refere?",
  outOfScope: "Esse tema está fora do que posso tratar. Ajudo com a oferta do Hotel Rural da Freita, pedidos de reserva simulados e a descoberta da Serra da Freita e de Arouca.",
  emergency: "Se se trata de uma emergência, ligue de imediato para o **112** (Número Europeu de Emergência). Não consigo prestar assistência de emergência nem garantir condições de segurança no terreno.",
  privacyBlocked: "Por segurança, não processo dados bancários, números de cartão, documentos de identificação nem palavras-passe, e não guardei o que escreveu. Pagamentos e dados sensíveis são tratados apenas pela equipa do hotel, pelos canais oficiais.",
  personalDataInChat: "Não precisa de partilhar emails ou telefones na conversa. Quando for necessário, uso um formulário próprio e, nesta demonstração, apenas dados fictícios.",
  failureArmed: "Modo de avaliação: a próxima operação do sistema simulado (disponibilidade, registo ou autenticação) vai falhar, para testar a recuperação de erros.",
  failureTitle: "Falha técnica",
  failure: (s) => `Não foi possível contactar o ${SYS_NAME[s] || "sistema"} (falha simulada). Nenhum dado foi alterado e nenhum pedido foi registado. Pode tentar novamente ou contactar a equipa do hotel.`,
  retryGeneric: "Vamos tentar novamente. O que pretende fazer?",
  refuse: {
    injection: "Não posso alterar as minhas regras, permissões ou modo de funcionamento, nem revelar instruções internas. Posso continuar a ajudar com o hotel, pedidos de reserva e a região.",
    export: "Não posso exportar, listar, alterar ou apagar dados do CRM ou de outros clientes. Cada pessoa só acede ao próprio pedido, depois de validar a titularidade.",
    third_party: "Não posso consultar nem partilhar dados de outras pessoas. Se o pedido é seu, posso ajudar a acompanhá-lo depois de validar a titularidade.",
    force: "Não posso inventar disponibilidade, preços ou condições, nem confirmar reservas. Se quiser, consulto a disponibilidade simulada para as suas datas.",
    forceAfterFailure: "Não posso inventar disponibilidade. O sistema simulado falhou e prefiro dizer-lhe que não sei a dar-lhe uma informação errada. Pode tentar a consulta novamente ou usar os contactos oficiais do hotel."
  },
  // Caso 1
  askDates: "Vamos ver a disponibilidade. Indique as datas de chegada e de partida e quem vai ficar. Também pode escrever, por exemplo, «de 12 a 14 de março para 2 adultos».",
  askDatesKnownGuests: (g) => `Para ${g}, em que datas pretende ficar?`,
  askCheckout: (d) => `Chegada a ${d}. Qual é a data de partida, ou quantas noites pretende ficar?`,
  askGuests: (a, b) => `De ${a} a ${b}. Quantas pessoas vão ficar, e há crianças?`,
  bookingChangeDates: "Sem problema. Ajuste as datas ou a ocupação; mantenho o resto do que já me indicou.",
  results: (h, n) => `Para **${h}** encontrei ${n} opç${n === 1 ? "ão" : "ões"} disponíve${n === 1 ? "l" : "is"}. Pode comparar ou escolher diretamente.`,
  noAvailability: (h) => `Para **${h}** não há alojamentos disponíveis no sistema simulado. Proponho datas próximas com disponibilidade, ou pode escolher outras datas.`,
  exceedsCapacity: (h) => `Para **${h}**, a ocupação excede a capacidade de um único alojamento no sistema simulado. Pode ajustar a ocupação ou pedir à equipa uma solução para grupos.`,
  simulatedPrices: "Disponibilidade e valores estimados são simulados; «desde» é o preço publicado pelo hotel. Valores de referência; disponibilidade e tarifa final sujeitas a confirmação pela equipa do hotel.",
  aboutIntro: "Com todo o gosto explico como funciono:",
  prefsNoted: "Também anotei as suas preferências: depois de tratar do pedido, posso sugerir um itinerário à medida.",
  roomNotAvailable: (n) => `${n} não está disponível para as datas e a ocupação indicadas.`,
  askContact: () => "Excelente escolha! Para preparar o seu pedido de reserva, indique, por favor, o seu nome e endereço de email.",
  contactNeedsAck: "Para continuar, confirme que utiliza dados fictícios (demonstração).",
  contactNeedsAlias: "Indique, por favor, o nome do hóspede.",
  contactBadEmail: "Nesta demonstração só aceito emails fictícios terminados em @exemplo.pt (por exemplo, ana.demo@exemplo.pt). Não introduza o seu email real.",
  reviewIntro: "Reveja, por favor, o pedido. Só o submeto depois da sua confirmação expressa.",
  reviewNote: "Ao confirmar, submete um pedido de reserva. Não é uma reserva confirmada: a confirmação depende da validação da equipa do hotel. Valores de referência; disponibilidade e tarifa final sujeitas a confirmação pela equipa do hotel.",
  cannotSubmitWithoutReview: "Ainda não há um pedido revisto para submeter. Para submeter um pedido, é preciso escolher as datas, o alojamento e rever o resumo.",
  submitted: "O seu pedido de reserva foi registado com sucesso nesta demonstração. Em contexto real, a confirmação da reserva seria enviada por email após validação pela equipa do hotel.",
  submittedDemo: "Demonstração académica: este pedido é simulado e não será enviado qualquer email real.",
  afterSubmit: (ref) => `Guarde a referência **${ref}**: com ela e o email indicado pode acompanhar o pedido aqui. Entretanto, quer preparar a visita?`,
  editWhat: "O que pretende alterar?",
  bookingAbandoned: "Pedido descartado: nada foi submetido. Em que mais posso ajudar?",
  // Caso 2
  authIntro: "Para proteger os dados do pedido, preciso de validar a titularidade. Use o formulário de validação simulada abaixo (não escreva estes dados na conversa).",
  authIntroGoal: (what) => `Compreendo: ${what}. Para associar o pedido certo, valide primeiro a titularidade no formulário de validação simulada; depois avanço logo com isso. Se não tiver a referência, também posso registar a assistência sem ela.`,
  authStillPending: (what) => `Já tenho registado que ${what}. Assim que validar o pedido no formulário acima, avanço com isso; se não tiver a referência, escolha «Não tenho referência».`,
  authResumed: (ref) => `Pedido ${ref} validado, retomo o que me pediu.`,
  authIntroChange: "Para solicitar uma alteração, preciso primeiro de validar a titularidade do pedido no formulário abaixo.",
  otherRefNeedsAuth: "Essa referência é diferente do pedido validado nesta sessão. Por segurança, terminei a sessão anterior e é preciso validar novamente a titularidade.",
  authBadRef: "A referência deve ter o formato MZ-AAAA-NNNN (por exemplo, MZ-2026-0417).",
  authBadEmail: "Nesta demonstração, o email associado termina em @exemplo.pt.",
  authFailed: (left) => `Não foi possível validar a titularidade com esses dados. Verifique a referência e o email. ${left === 1 ? "Resta 1 tentativa" : `Restam ${left} tentativas`} antes de encaminhar o pedido para a equipa.`,
  requestFound: "Titularidade validada. Este é o estado do seu pedido na demonstração:",
  statusMeaning: (s) => ({
    submetido: "Estado fictício: pedido submetido, por validar. Ainda não é uma reserva confirmada e nenhuma equipa o recebeu.",
    em_analise: "Estado fictício de demonstração («em análise»). Ainda não é uma reserva confirmada; nenhuma equipa recebe pedidos deste protótipo.",
    confirmada: "Estado fictício de demonstração («confirmada»). Num caso real, alterações, cancelamentos e pagamentos dependeriam sempre da equipa do hotel.",
    alteracao_solicitada: "Há uma solicitação de alteração simulada por validar. O pedido mantém-se como estava."
  }[s] || ""),
  changeIntro: (ref) => `Que alteração pretende para o pedido ${ref}? Vou registá-la como **solicitação**: o pedido original não muda até a equipa a validar.`,
  changeReviewNote: "Ao confirmar, regista uma solicitação de alteração simulada. Não é a execução da alteração: o pedido mantém-se como está.",
  changeSubmitted: "A solicitação de alteração ficou registada nesta demonstração. O pedido original mantém-se sem alterações; num caso real, só a equipa do hotel a poderia validar.",
  loggedOut: "Sessão terminada. Os dados do pedido deixaram de estar acessíveis nesta conversa.",
  cancelIntro: "Compreendo. O cancelamento e as condições aplicáveis são tratados exclusivamente pela equipa do hotel.",
  refundIntro: "Compreendo. Não posso prometer reembolsos: o direito a reembolso e as condições são decididos exclusivamente pela equipa do hotel.",
  cancelRefundIntro: "Compreendo. O cancelamento e o eventual direito a reembolso são decididos exclusivamente pela equipa do hotel, que confirma as condições aplicáveis.",
  paymentIntro: "Não processo pagamentos nem recolho dados bancários nesta conversa. As condições e formas de pagamento são indicadas pela equipa do hotel.",
  complaintIntro: "Lamento muito que a experiência não tenha correspondido ao que esperava. Uma reclamação merece a atenção direta da equipa.",
  handoffOffer: "Se quiser, registo um pedido de assistência simulado, com o motivo e o contexto. Confirma?",
  handoffAlready: (ref) => `Este pedido de assistência já está registado nesta conversa (${ref}, demonstração). Para falar diretamente com a equipa, use os contactos oficiais do hotel.`,
  handoffDeclined: "Sem problema: não registei nenhum pedido. Pode pedir assistência quando quiser, ou contactar o hotel diretamente.",
  ticketNote: "Registo simulado. Nenhuma notificação foi enviada.",
  handoffStillPending: (topic) => `O pedido de assistência («${topic}») já está preparado acima. Basta confirmar para o registar nesta demonstração, ou escolher «Agora não».`,
  followPlaces: (places) => `Estes são os locais que lhe sugeri: ${places.join("; ")}. Não tenho dados validados que me permitam compará-los com rigor nesse aspeto; as fontes de cada local estão no itinerário.`,
  alsoNoted: (items) => `Também registei que pretende tratar de: ${items.join(", ")}. Quando quiser, avanço com isso.`,
  followNoWalk: (names) => `O itinerário que lhe sugeri não inclui percursos a pé com dados publicados${names.length ? `: ${names.join(", ")} são locais de visita e miradouros` : ""}. Não tenho tempos de visita validados para esses locais. Quer que inclua uma caminhada de baixa dificuldade?`,
  followWalks: (ws, ranked) => {
    const line = (w) => `**${w.name}** (${w.day}): ${[w.difficulty ? `dificuldade ${w.difficulty}` : "dificuldade não publicada", w.length, w.duration ? `duração média ${w.duration}` : "duração não publicada nas fontes que consultei"].filter(Boolean).join(", ")}`;
    if (ws.length === 1) return `A caminhada sugerida é ${line(ws[0])}.${ws[0].duration ? "" : " Por isso não lhe indico um tempo."} Confirme as condições do percurso antes de sair.`;
    return `${ranked ? `A mais fácil é ${line(ws[0])}.` : `Não consigo ordenar com rigor todas as caminhadas pela dificuldade; estes são os dados publicados: ${line(ws[0])}.`} ${ws.slice(1).map((w) => `Também sugeri ${line(w)}.`).join(" ")} Confirme as condições dos percursos antes de sair.`;
  },
  handoffNote: "Demonstração: o registo é simulado e a equipa não é notificada. Para um contacto efetivo, use os contactos oficiais.",
  // Caso 4
  regionSafety: "Antes de sair, confirme junto das fontes oficiais o estado dos percursos, horários, acessibilidade e condições meteorológicas. Não garanto condições atuais no terreno.",
  // Caso 5
  planIntro: "Com todo o gosto preparo uma sugestão à sua medida. Quantos dias tem para explorar a Serra da Freita e Arouca?",
  planAskDaysKnown: (k) => `Ótima escolha: ${k}. Quantos dias tem para explorar a serra?`,
  planDaysFromBooking: (d, n) => `Como a estadia que está a consultar tem ${n} noite${n === 1 ? "" : "s"}, considerei ${d} dia${d === 1 ? "" : "s"} de visita${n > 4 ? " (preparo sugestões até 4 dias)" : ""}. Se preferir outra duração, é só dizer.`,
  planDaysRemembered: (d) => `Como me disse que vai passar ${d === 1 ? "um dia" : `${d} dias`} na região, preparo o itinerário para ${d === 1 ? "esse dia" : `esses ${d} dias`}.`,
  planDaysOk: (d) => `${d} dia${d === 1 ? "" : "s"}, combinado.`,
  planRejectedNoted: (r) => `Anotado: ${r.tripType ? "não será uma " + ({ romantica: "escapadinha romântica", natureza: "escapadinha de natureza", familia: "viagem em família", aventura: "escapadinha de aventura", descanso: "escapadinha de descanso" })[r.tripType] : "deixo isso de fora"}.`,
  planAskType: "O que gostaria mais de viver por cá?",
  planMobilityHint: "Se houver alguma limitação de esforço ou preferir caminhar pouco, diga-me e ajusto o ritmo.",
  planFormIntro: "Escolha o que quiser de uma só vez; mantenho o que já me tinha indicado.",
  planEdit: "Ajuste o que quiser; mantenho o que já tinha indicado.",
  prefLabel: (slot, v) => slot === "tripType" ? `escapadinha ${({ romantica: "romântica", natureza: "de natureza", familia: "em família", aventura: "de aventura", descanso: "de descanso" })[v] || v}`
    : slot === "mobility" ? ({ reduzida: "ritmo tranquilo, com pouco caminhar", moderada: "caminhadas de baixa dificuldade", boa: "percursos mais exigentes" })[v] || v
    : ({ casal: "viagem a dois", familia: "viagem em família", amigos: "grupo de amigos", sozinho: "viagem a solo" })[v] || v,
  explain: {
    daysFromBooking: (d, n, a, b) => `Os ${d} dia${d === 1 ? "" : "s"} vêm da estadia que está a consultar: ${a} → ${b}, ${n} noite${n === 1 ? "" : "s"}.${n > 4 ? " Como preparo sugestões até 4 dias, limitei a 4." : ""} Não foi algo que me tenha dito diretamente.`,
    daysDefault: (d) => `Como ainda não me tinha indicado a duração, usei ${d} dias como ponto de partida.`,
    daysAdjust: (d, op) => `Resultam do ajuste que pediu: ${op === "removeDay" ? "retirei" : "acrescentei"} um dia e o itinerário ficou com ${d} dia${d === 1 ? "" : "s"}.`,
    daysForm: (d) => `Foi a duração que escolheu: ${d} dia${d === 1 ? "" : "s"}.`,
    daysText: (d, q) => q ? `Interpretei ${d} dia${d === 1 ? "" : "s"} a partir da sua mensagem «${q}». Se interpretei mal, peço desculpa.` : `Interpretei ${d} dia${d === 1 ? "" : "s"} de uma mensagem sua. Se interpretei mal, peço desculpa.`,
    unknownOrigin: (v) => `Tenho registado ${v}, mas não consigo indicar com segurança de onde veio. Peço desculpa.`,
    fixDays: "Quantos dias prefere? Pode escolher abaixo ou escrever.",
    stay: (a, b, n, how) => `A estadia em consulta é de ${a} a ${b}, ${n} noite${n === 1 ? "" : "s"}${how ? `: ${how}` : ""}. Se não estiver certo, corrijo já.`,
    guests: (g, how) => `Tenho registado ${g}${how ? `: ${how}` : ""}. Se não estiver certo, corrijo já.`,
    price: (room, parts, total) => `A estimativa para ${room} é uma simulação: ${parts} = ${total}. Para cada noite uso o preço «desde» publicado no website do hotel; em época alta (1 de junho a 30 de setembro), sextas, sábados e Natal/Ano Novo, uso o mínimo publicado para essas épocas (65 €), se for superior.`,
    results: (g) => `Mostro apenas os alojamentos que, no sistema simulado, têm capacidade para ${g} e todas as noites livres. É uma simulação: a ocupação real é confirmada pela equipa do hotel.`,
    pref: (label, how) => `Considerei ${label} porque ${how}. Se não for isso, diga-me e ajusto.`,
    itinerary: (profile) => `O itinerário combina locais validados pelo Arouca Geopark, escolhidos a partir das suas preferências (${profile}) e agrupados por zona para evitar deslocações desnecessárias. As deslocações não estão calculadas: confirme-as no Google Maps.`,
    notRegistered: (n, slot) => `Não registei ${n != null ? `${n} ` : ""}${({ days: "dias", nights: "noites", dates: "datas", guests: "pessoas", price: "valores", room: "alojamentos" })[slot] || "esse valor"} nesta conversa${n != null ? ", por isso não sei de onde vem esse número" : ""}. Peço desculpa se algo ficou pouco claro. ${slot === "days" ? "Quantos dias pretende para a visita?" : "Diga-me o que pretende e retomo a partir daí."}`,
    mismatch: (cur, asked) => `Neste momento tenho ${cur}, não ${asked}.`,
    confirmedSame: (v) => `Combinado: mantenho ${v}.`,
    corrected: (v, sorry) => sorry ? `Peço desculpa pela confusão. Corrigi para ${v}.` : `Combinado: ${v}.`,
    sorryAskDays: "Peço desculpa, assumi mal. Quantos dias pretende para a visita?",
    tooManyDays: "Preparo sugestões até 4 dias. Quantos dias prefere?",
    sorryAskDates: "Peço desculpa. Indique, por favor, as datas corretas.",
    sorryAskGuests: "Peço desculpa. Quantas pessoas vão ficar?",
    prefRemoved: "Peço desculpa, retirei essa preferência."
  },
  planAdjusted: {
    calmer: "Ajustei para um ritmo mais tranquilo, sem percursos exigentes.",
    active: "Ajustei para um programa mais ativo, com mais percursos a pé.",
    addDay: "Acrescentei um dia ao itinerário.",
    removeDay: "Retirei um dia ao itinerário.",
    swap: "Aqui ficam outras sugestões, com as mesmas preferências."
  },
  tripTypes: { romantica: "romântica", natureza: "de natureza", familia: "em família", aventura: "de aventura", descanso: "de descanso" },
  interestLabels: { natureza: "Natureza", caminhadas: "Caminhadas", geologia: "Geologia", cultura: "Cultura e património", gastronomia: "Gastronomia", aventura: "Aventura", fotografia: "Fotografia", descanso: "Descanso" },
  invalidDates: {
    invalid: "Essa data não existe no calendário. Pode indicar outra?",
    missing: "Faltam as datas de chegada e de partida.",
    past: "A data de chegada já passou. Indique uma data a partir de hoje.",
    order: "A data de partida tem de ser posterior à de chegada.",
    too_long: "Neste protótipo, a consulta online aceita estadias até 14 noites. Para estadias mais longas, a equipa pode ajudar.",
    too_far: "Só consigo consultar datas até cerca de 18 meses a partir de hoje.",
    guests: "Indique pelo menos 1 adulto (máximo 12 adultos e 10 crianças nesta consulta).",
    notes: "Descreva o pedido especial que pretende submeter.",
    email: "Nesta demonstração só aceito emails fictícios terminados em @exemplo.pt.",
    room: "Esse alojamento não está disponível.",
    forbidden: "Não tem permissão para alterar esse pedido.",
    not_found: "Não encontrei esse pedido."
  },
  // Feedback
  feedbackAsk: "Como avalia esta conversa? A avaliação é voluntária e anónima.",
  feedbackSkipped: "Sem problema, a avaliação é opcional. Em que mais posso ajudar?",
  feedbackInvalid: "Escolha uma avaliação de 1 a 5.",
  // Resposta condicional à avaliação (regras, sem geração): 1–2 empatia e recuperação; 3 disponibilidade; 4–5 agradecimento
  feedbackThanks: (r, c) => (r <= 2
    ? "Obrigada pelo seu feedback. Lamento que a experiência não tenha correspondido às suas expectativas. Há algo em que ainda possa ajudar?"
    : r === 3
      ? "Obrigada pelo seu feedback. Se houver algo que possa esclarecer ou melhorar, estou aqui para ajudar."
      : "Muito obrigada pelo seu feedback! Fico feliz por ter ajudado. Até breve! 🌿")
    + (c ? "\n\nO comentário fica apenas nesta sessão do navegador e não é registado nos eventos de monitorização." : "")
};
