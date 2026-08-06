"use client"

import { useState, useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { toast } from "@/lib/utils/toast"
import Link from "next/link"
import { useAuth } from "@/lib/contexts/auth-context"
import { Loader2, Eye, EyeOff } from "lucide-react"
import { panelHomeForRole } from "@/lib/panel-routes"
import { AlertPopup } from "@/components/alert-popup"
import {
  AuthFieldLabel,
  AuthInput,
  AuthPanelShell,
} from "@/components/auth-panel-shell"

const REMEMBER_KEY = "resolveai_panel_remember"

/** C7 — Entrar no painel · gerente e admin */
export default function LoginPage() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [remember, setRemember] = useState(true)
  const [alert, setAlert] = useState<{ title: string; message: string } | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const { login, user, isLoading: authLoading } = useAuth()
  const router = useRouter()
  const searchParams = useSearchParams()

  useEffect(() => {
    try {
      const saved = localStorage.getItem(REMEMBER_KEY)
      if (saved === "0") setRemember(false)
    } catch {
      /* ignore */
    }
  }, [])

  useEffect(() => {
    if (authLoading || !user) return
    if (user.must_change_password) {
      router.replace("/nova-senha")
      return
    }
    const dest = panelHomeForRole(user.role)
    if (dest) router.replace(dest)
  }, [user, authLoading, router])

  useEffect(() => {
    if (searchParams.get("registered") === "true") {
      toast.success("Cadastro ok — este painel é só gerente/admin")
    }
  }, [searchParams])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    try {
      try {
        localStorage.setItem(REMEMBER_KEY, remember ? "1" : "0")
      } catch {
        /* ignore */
      }
      await login({ email, password })
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erro ao fazer login."
      setAlert({ title: "Não foi possível entrar", message })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <>
      <AuthPanelShell
        title={
          <>
            Sua rede
            <br />
            trabalhando
            <br />
            por você.
          </>
        }
        subtitle="10% de cada serviço concluído pelos prestadores que você indicou. Sem meta, sem prazo de validade."
        stats={
          <>
            <div>
              <div className="font-display text-[26px] font-black tracking-tight">89</div>
              <div className="mt-1 text-xs text-cream/65">prestadores na rede</div>
            </div>
            <div>
              <div className="font-display text-[26px] font-black tracking-tight text-brand">
                R$ 21.486
              </div>
              <div className="mt-1 text-xs text-cream/65">comissão paga em agosto</div>
            </div>
          </>
        }
      >
        <div className="mb-3 text-[11px] font-bold uppercase tracking-[0.16em] text-[#8A827A]">
          Painel Resolveaí
        </div>
        <h2 className="font-display mb-8 text-[34px] font-black tracking-tight text-ink">Entrar</h2>

        <form className="space-y-4" onSubmit={handleSubmit}>
          <div>
            <AuthFieldLabel htmlFor="email">E-mail</AuthFieldLabel>
            <AuthInput
              id="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              disabled={isLoading}
              placeholder="voce@email.com"
            />
          </div>

          <div>
            <AuthFieldLabel
              htmlFor="password"
              action={
                <Link
                  href="/recuperar-senha"
                  className="text-[13px] font-bold text-brand-hover hover:underline"
                >
                  Esqueci minha senha
                </Link>
              }
            >
              Senha
            </AuthFieldLabel>
            <div className="relative">
              <AuthInput
                id="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                disabled={isLoading}
                className="pr-12"
                placeholder="••••••••••"
              />
              <button
                type="button"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8A827A] hover:text-ink"
                onClick={() => setShowPassword((p) => !p)}
                aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setRemember((v) => !v)}
            className="flex items-center gap-2.5 text-left text-sm text-[#57504A]"
          >
            <span
              className={`flex h-5 w-5 items-center justify-center rounded-md text-xs text-white ${
                remember ? "bg-ink" : "border border-[#DCD5C8] bg-white"
              }`}
            >
              {remember ? "✓" : ""}
            </span>
            Continuar conectado neste computador
          </button>

          <button
            type="submit"
            disabled={isLoading}
            className="mt-2 flex w-full items-center justify-center rounded-[13px] bg-brand py-[17px] text-base font-bold text-white transition hover:bg-brand-hover disabled:opacity-60"
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Entrando…
              </>
            ) : (
              "Entrar"
            )}
          </button>
        </form>

        <div className="mt-5 rounded-[13px] border border-[#E0D9CD] bg-white p-4 text-[13px] leading-relaxed text-[#57504A]">
          Quer ser gerente na sua cidade? O convite sai do time da Resolveaí —{" "}
          <Link href="/suporte" className="font-semibold text-brand-hover hover:underline">
            fale com a gente
          </Link>
          .
        </div>
      </AuthPanelShell>

      <AlertPopup
        open={!!alert}
        title={alert?.title ?? ""}
        message={alert?.message ?? ""}
        onClose={() => setAlert(null)}
      />
    </>
  )
}
