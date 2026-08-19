"use client"

import React, { createContext, useContext, useState, useEffect, ReactNode } from "react"
import { useRouter } from "next/navigation"
import { toast } from "@/lib/utils/toast"
import { login as apiLogin, logout as apiLogout, getStoredUser, getCurrentUser, isAuthenticated, type LoginData } from "@/lib/api/auth"
import type { User } from "@/lib/types"
import { panelHomeForRole } from "@/lib/panel-routes"

function mapUserFromApi(raw: {
  id: string
  email: string
  role: string
  plan?: string
  slug?: string | null
  created_at?: string
  badge_image_url?: string | null
  payout_pix_key?: string | null
  payout_pix_key_type?: string | null
  payout_account_holder?: string | null
  must_change_password?: boolean
  full_name?: string | null
  verification_status?: string
  verification_reject_reason?: string | null
}): User {
  return {
    id: raw.id,
    email: raw.email,
    role: raw.role as User["role"],
    plan: raw.plan,
    slug: raw.slug ?? undefined,
    created_at: raw.created_at,
    payout_pix_key: raw.payout_pix_key ?? undefined,
    payout_pix_key_type: raw.payout_pix_key_type ?? undefined,
    payout_account_holder: raw.payout_account_holder ?? undefined,
    must_change_password: Boolean(raw.must_change_password),
    full_name: raw.full_name ?? null,
    verification_status: raw.verification_status,
    verification_reject_reason: raw.verification_reject_reason ?? null,
  }
}

interface AuthContextType {
  user: User | null
  isLoading: boolean
  isAuthenticated: boolean
  login: (data: LoginData) => Promise<void>
  logout: () => void
  refreshUser: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const router = useRouter()

  useEffect(() => {
    // Carregar usuário do localStorage na inicialização
    const storedUser = getStoredUser()
    if (storedUser && isAuthenticated()) {
      setUser(mapUserFromApi(storedUser))
      // Verificar se token ainda é válido
      getCurrentUser()
        .then((currentUser) => {
          if (currentUser) {
            setUser(mapUserFromApi(currentUser))
          } else {
            setUser(null)
          }
        })
        .catch(() => {
          setUser(null)
        })
        .finally(() => {
          setIsLoading(false)
        })
    } else {
      setIsLoading(false)
    }
  }, [])

  const login = async (data: LoginData) => {
    const authResponse = await apiLogin(data)
    const nextUser = mapUserFromApi(authResponse.user)
    if (nextUser.must_change_password) {
      setUser(nextUser)
      toast.info("Troca de senha obrigatória", {
        description: "Defina uma nova senha para continuar.",
      })
      router.push("/nova-senha")
      return
    }
    const dest = panelHomeForRole(nextUser.role)
    if (!dest) {
      apiLogout()
      setUser(null)
      throw new Error("Este painel é só para gerente e admin. Use o app mobile.")
    }
    setUser(nextUser)
    const userName = authResponse.user.email.split("@")[0]
    toast.success("Login realizado com sucesso!", {
      description: `Bem-vindo, ${userName}!`,
    })
    router.push(dest)
  }

  const logout = () => {
    apiLogout()
    setUser(null)
    toast.info("Logout realizado", {
      description: "Você foi desconectado com sucesso.",
    })
    router.push("/login")
  }

  const refreshUser = async () => {
    const currentUser = await getCurrentUser()
    if (currentUser) {
      setUser(mapUserFromApi(currentUser))
    } else {
      setUser(null)
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: !!user,
        login,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}
