export type LeadRole = "prestador" | "indicador"

export type Lead = {
  nome: string
  whatsapp: string
  bairro: string
  papel: LeadRole
  categorias: string[]
  indicadoNome: string | null
  indicadoWhatsapp: string | null
  criadoEm: string
}
