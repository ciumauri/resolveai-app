export type UserRole = "CONTRATANTE" | "PRESTADOR" | "GERENTE" | "ADMIN"

export interface User {
  id: string
  email: string
  role: UserRole
  slug?: string | null
  plan?: string
  referred_by_user_id?: string | null
  payout_pix_key?: string | null
  payout_pix_key_type?: string | null
  payout_account_holder?: string | null
  created_at?: string
  must_change_password?: boolean
  verification_status?: string
  full_name?: string | null
  verification_reject_reason?: string | null
}
