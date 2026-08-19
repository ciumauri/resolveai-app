import type { LucideIcon } from "lucide-react"
import {
  CreditCard,
  HelpCircle,
  KeyRound,
  ShieldAlert,
  UserRound,
  Wallet,
} from "lucide-react"

export type HelpTopicId =
  | "cancelar-compra"
  | "pagamento"
  | "conta"
  | "reembolso"
  | "chamado"
  | "indicacao"

export type HelpQuickTopic = {
  id: HelpTopicId
  title: string
  description: string
  icon: LucideIcon
}

export type HelpFaqItem = {
  id: string
  question: string
  answer: string
}

export const HELP_QUICK_TOPICS: HelpQuickTopic[] = [
  {
    id: "cancelar-compra",
    title: "Cancelar pedido ou pagamento",
    description: "Como pedir cancelamento enquanto o valor está retido.",
    icon: ShieldAlert,
  },
  {
    id: "pagamento",
    title: "PIX e valor retido",
    description: "Quando o dinheiro é cobrado e quando libera ao prestador.",
    icon: CreditCard,
  },
  {
    id: "chamado",
    title: "Abrir um chamado",
    description: "Problema no serviço: escrow fica travado até a decisão.",
    icon: HelpCircle,
  },
  {
    id: "conta",
    title: "Conta e senha",
    description: "Acesso ao painel, recuperação e troca de senha.",
    icon: KeyRound,
  },
  {
    id: "indicacao",
    title: "Indicação e comissão",
    description: "Código de prestador e fatia do gerente.",
    icon: UserRound,
  },
  {
    id: "reembolso",
    title: "Reembolso",
    description: "Quando a Resolveaí devolve o valor ao contratante.",
    icon: Wallet,
  },
]

export const HELP_FAQ_ITEMS: HelpFaqItem[] = [
  {
    id: "pagamento",
    question: "Quando o prestador recebe o dinheiro?",
    answer:
      "O valor fica retido na Resolveaí após o PIX. Só liberamos ao prestador (e à rede de indicação) depois que você confirma a conclusão do serviço — ou após a decisão do admin em um chamado.",
  },
  {
    id: "chamado",
    question: "Como abro um chamado se deu problema?",
    answer:
      "No app, no pedido em andamento, use “Abrir chamado”. O valor continua retido; nada é liberado ao prestador enquanto o chamado estiver aberto. A equipe responde em até 24 h úteis.",
  },
  {
    id: "reembolso",
    question: "Quando tenho direito a reembolso?",
    answer:
      "Se o admin decidir pelo reembolso no chamado, ou se o pedido for cancelado com o valor ainda retido conforme a política da plataforma. O estorno segue o meio usado no pagamento (PIX).",
  },
  {
    id: "conta",
    question: "Esqueci a senha do painel. O que faço?",
    answer:
      "Em Entrar, use “Esqueci minha senha”. Mandamos um link válido por 30 minutos. Se o e-mail mudou, fale com o suporte.",
  },
  {
    id: "indicacao",
    question: "Como funciona a comissão de indicação?",
    answer:
      "Prestadores entram com código de um gerente ou prestador. Em geral, 10% do serviço pago fica com a rede (gerente e/ou indicador) e o restante com quem executou — sem sair do bolso do contratante.",
  },
  {
    id: "cancelar-compra",
    question: "Posso cancelar depois de pagar?",
    answer:
      "Antes da conclusão, abra um chamado ou fale com o suporte. Enquanto o escrow estiver ativo, o admin pode cancelar, dividir ou reembolsar conforme o caso.",
  },
]

export const HELP_CANCELLATION_HIGHLIGHT = {
  title: "Cancelamento e valor retido",
  intro:
    "Na Resolveaí o pagamento fica guardado até a confirmação do serviço. Se algo der errado, o caminho é o chamado — não combinar pagamento por fora.",
  steps: [
    {
      title: "1. Abra o pedido no app",
      body: "Em Pedidos, entre no pedido pago ou em andamento.",
    },
    {
      title: "2. Abra um chamado",
      body: "Descreva o que aconteceu. O valor permanece retido na plataforma.",
    },
    {
      title: "3. Aguarde a decisão",
      body: "O admin analisa em até 24 h úteis e pode liberar, dividir ou reembolsar.",
    },
  ],
  ctaHref: "/suporte#cancelamento-compras",
  ctaLabel: "Ver regras de cancelamento",
  supportHref: "/suporte#contato",
  supportLabel: "Falar com o suporte",
}
