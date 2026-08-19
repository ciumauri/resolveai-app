export const LEAD_STORAGE_KEY = "resolveai_waitlist_leads"
export const LEAD_BASE_COUNT = 38
export const MAX_PRESTADOR_CATEGORIES = 3

export const PRESTADOR_CATEGORIES = [
  "Elétrica",
  "Hidráulica",
  "Pintura",
  "Montagem de móveis",
  "Reformas",
  "Jardinagem",
  "Diarista / limpeza",
  "Ar-condicionado",
  "Chaveiro",
  "Outra",
] as const

export const SHOWCASE_CATEGORIES = [
  { ic: "⚡", nm: "Elétrica" },
  { ic: "🔧", nm: "Hidráulica" },
  { ic: "🎨", nm: "Pintura" },
  { ic: "🪚", nm: "Montagem" },
  { ic: "🧱", nm: "Reformas" },
  { ic: "🌿", nm: "Jardinagem" },
  { ic: "🧹", nm: "Diarista" },
  { ic: "❄️", nm: "Ar-condicionado" },
  { ic: "🔑", nm: "Chaveiro" },
  { ic: "➕", nm: "Outros" },
] as const

export const HOW_IT_WORKS_STEPS = [
  {
    num: "01",
    title: "Descreva o problema",
    body: "Conte o que precisa, mande fotos e diga a urgência: hoje, essa semana ou sem pressa.",
  },
  {
    num: "02",
    title: "Receba orçamentos",
    body: "Prestadores verificados da sua região respondem com preço e prazo, muitas vezes em minutos.",
  },
  {
    num: "03",
    title: "Escolha e pague no app",
    body: "Compare preço e avaliação. O pagamento fica protegido até o serviço ser concluído.",
  },
  {
    num: "04",
    title: "Confirme e avalie",
    body: "Serviço feito, você confirma e avalia. O prestador recebe na hora, direto no PIX.",
  },
] as const

export const TRUST_ITEMS = [
  { n: "80%", l: "Fica com o prestador" },
  { n: "10min", l: "Tempo médio p/ 1º orçamento*" },
  { n: "10+", l: "Categorias de serviço no lançamento" },
  { n: "PIX", l: "Saque e cadastro de indicador" },
] as const

export const PROVIDER_CARDS = [
  {
    ic: "📨",
    title: "Entra por convite",
    body: "Peça um código de indicação a quem já trabalha pela plataforma, ou entre na lista abaixo para ser chamado no lançamento.",
  },
  {
    ic: "📍",
    title: "Pedidos perto de você",
    body: "Escolha suas categorias e sua área de atuação em Foz. Você só vê demandas que fazem sentido pra sua rotina.",
  },
  {
    ic: "💸",
    title: "Saque via PIX",
    body: "O que você recebe é seu. Peça o saque quando quiser, direto na carteira do app.",
  },
] as const

export const MODEL_SPLITS = [
  {
    pct: "80%",
    title: "Prestador",
    body: "Sem mensalidade. O valor combinado no orçamento é o que cai na conta, menos a taxa de serviço.",
    highlight: true,
  },
  {
    pct: "10%",
    title: "Indicador",
    body: "Quem convida um prestador de confiança para a rede ganha uma fatia de cada serviço que essa pessoa realizar.",
    highlight: false,
  },
  {
    pct: "10%",
    title: "Plataforma",
    body: "Cobre verificação de documentos, suporte, mediação de chamados e o pagamento protegido.",
    highlight: false,
  },
] as const
