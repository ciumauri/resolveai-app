"use client"

import { useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "@/lib/utils/toast"
import { useAuth } from "@/lib/contexts/auth-context"
import { changePassword } from "@/lib/api/auth"
import { panelHomeForRole } from "@/lib/panel-routes"
import { Eye, EyeOff, Loader2 } from "lucide-react"
import {
  AuthFieldLabel,
  AuthInput,
  AuthPanelShell,
  firstNameFrom,
  passwordStrength,
} from "@/components/auth-panel-shell"

/** C9 — Criar nova senha (obrigatória após reset admin) */
export default function NovaSenhaPage() {
  const { user, isLoading: authLoading, refreshUser } = useAuth()
  const router = useRouter()
  const [currentPassword, setCurrentPassword] = useState("123456")
  const [password, setPassword] = useState("")
  const [confirm, setConfirm] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const strength = useMemo(() => passwordStrength(password), [password])
  const matches = confirm.length > 0 && password === confirm
  const firstName = firstNameFrom(user?.full_name || user?.email)

  useEffect(() => {
    if (authLoading) return
    if (!user) {
      router.replace("/login")
      return
    }
    if (!user.must_change_password) {
      const dest = panelHomeForRole(user.role)
      router.replace(dest || "/")
    }
  }, [user, authLoading, router])

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (password.length < 8) {
      setError("A nova senha deve ter pelo menos 8 caracteres.")
      return
    }
    if (!strength.upperNum) {
      setError("Use ao menos uma letra maiúscula e um número.")
      return
    }
    if (password === "123456") {
      setError("Escolha uma senha diferente da temporária (123456).")
      return
    }
    if (password !== confirm) {
      setError("As senhas não coincidem.")
      return
    }
    setBusy(true)
    try {
      await changePassword(currentPassword, password)
      toast.success("Senha atualizada")
      await refreshUser?.()
      const dest = panelHomeForRole(user!.role)
      router.replace(dest || "/")
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Erro ao alterar senha."
      setError(msg)
      toast.error("Erro", { description: msg })
    } finally {
      setBusy(false)
    }
  }

  if (authLoading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-cream text-[#8A827A]">
        Carregando…
      </div>
    )
  }

  return (
    <AuthPanelShell
      title={
        <>
          Quase lá,
          <br />
          {firstName}.
        </>
      }
      subtitle="Depois de salvar, todas as outras sessões do seu painel são desconectadas."
    >
      <h2 className="font-display mb-7 text-[34px] font-black tracking-tight text-ink">
        Criar nova senha
      </h2>

      {error ? (
        <div className="mb-4 rounded-[13px] border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      ) : null}

      <form className="space-y-5" onSubmit={onSubmit}>
        <div>
          <AuthFieldLabel htmlFor="current">Senha temporária</AuthFieldLabel>
          <AuthInput
            id="current"
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            required
            disabled={busy}
          />
        </div>

        <div>
          <AuthFieldLabel htmlFor="password">Nova senha</AuthFieldLabel>
          <div className="relative">
            <AuthInput
              id="password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
              disabled={busy}
              className="pr-12"
            />
            <button
              type="button"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8A827A]"
              onClick={() => setShowPassword((p) => !p)}
              aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>

          <div className="mt-3.5 flex gap-1.5">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className={`h-[5px] flex-1 rounded-[3px] ${
                  i < strength.score ? "bg-forest" : "bg-[#DCD5C8]"
                }`}
              />
            ))}
          </div>
          <ul className="mt-3.5 space-y-2 text-sm">
            <Rule ok={strength.len8}>Pelo menos 8 caracteres</Rule>
            <Rule ok={strength.upperNum}>Uma letra maiúscula e um número</Rule>
            <Rule ok={strength.symbol} soft>
              Um símbolo deixa mais forte
            </Rule>
          </ul>
        </div>

        <div>
          <AuthFieldLabel htmlFor="confirm">Repita a senha</AuthFieldLabel>
          <div className="relative">
            <AuthInput
              id="confirm"
              type={showConfirm ? "text" : "password"}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              required
              minLength={8}
              disabled={busy}
              className="pr-24"
            />
            <div className="absolute right-3 top-1/2 flex -translate-y-1/2 items-center gap-2">
              {matches ? (
                <span className="text-sm font-bold text-forest">confere ✓</span>
              ) : (
                <button
                  type="button"
                  className="text-[#8A827A]"
                  onClick={() => setShowConfirm((p) => !p)}
                  aria-label={showConfirm ? "Ocultar senha" : "Mostrar senha"}
                >
                  {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              )}
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={busy}
          className="flex w-full items-center justify-center rounded-[13px] bg-brand py-[17px] text-base font-bold text-white transition hover:bg-brand-hover disabled:opacity-60"
        >
          {busy ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Salvando…
            </>
          ) : (
            "Salvar e entrar"
          )}
        </button>
      </form>
    </AuthPanelShell>
  )
}

function Rule({
  ok,
  soft,
  children,
}: {
  ok: boolean
  soft?: boolean
  children: React.ReactNode
}) {
  return (
    <li
      className={`flex items-center gap-2.5 font-semibold ${
        ok ? "text-forest" : soft ? "text-[#8A827A]" : "text-[#8A827A]"
      }`}
    >
      <span>{ok ? "✓" : "○"}</span>
      {children}
    </li>
  )
}
