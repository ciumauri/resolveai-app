"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { toast } from "@/lib/utils/toast"
import { resetPassword } from "@/lib/api/auth"
import { Eye, EyeOff, Loader2 } from "lucide-react"
import {
  AuthFieldLabel,
  AuthInput,
  AuthPanelShell,
  passwordStrength,
} from "@/components/auth-panel-shell"

/** C9 — Criar nova senha via link do e-mail */
export default function ResetPasswordPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const token = searchParams.get("token") ?? ""

  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [error, setError] = useState<string | null>(
    token ? null : "Link inválido. Solicite uma nova redefinição de senha."
  )
  const [isLoading, setIsLoading] = useState(false)

  const strength = useMemo(() => passwordStrength(password), [password])
  const matches = confirmPassword.length > 0 && password === confirmPassword

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    if (!token) {
      setError("Link inválido. Solicite uma nova redefinição de senha.")
      return
    }

    if (password.length < 8) {
      setError("A senha deve ter pelo menos 8 caracteres.")
      return
    }
    if (!strength.upperNum) {
      setError("Use ao menos uma letra maiúscula e um número.")
      return
    }

    if (password !== confirmPassword) {
      setError("As senhas não coincidem.")
      return
    }

    setIsLoading(true)

    try {
      const result = await resetPassword(token, password)
      toast.success("Senha redefinida!", { description: result.message })
      router.push("/login")
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erro ao redefinir senha."
      setError(message)
      toast.error("Erro", { description: message })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <AuthPanelShell
      title={
        <>
          Quase lá.
          <br />
          Nova senha.
        </>
      }
      subtitle="Depois de salvar, todas as outras sessões do seu painel são desconectadas."
    >
      <Link
        href="/login"
        className="mb-6 inline-block text-sm font-bold text-brand-hover hover:underline"
      >
        ← Voltar para o login
      </Link>

      <h2 className="font-display mb-7 text-[34px] font-black tracking-tight text-ink">
        Criar nova senha
      </h2>

      {error ? (
        <div className="mb-4 rounded-[13px] border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      ) : null}

      <form className="space-y-5" onSubmit={handleSubmit}>
        <div>
          <AuthFieldLabel htmlFor="password">Nova senha</AuthFieldLabel>
          <div className="relative">
            <AuthInput
              id="password"
              type={showPassword ? "text" : "password"}
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
              disabled={isLoading || !token}
              className="pr-12"
            />
            <button
              type="button"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8A827A]"
              onClick={() => setShowPassword((prev) => !prev)}
              disabled={isLoading || !token}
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
            <li
              className={`flex items-center gap-2.5 font-semibold ${
                strength.len8 ? "text-forest" : "text-[#8A827A]"
              }`}
            >
              <span>{strength.len8 ? "✓" : "○"}</span>
              Pelo menos 8 caracteres
            </li>
            <li
              className={`flex items-center gap-2.5 font-semibold ${
                strength.upperNum ? "text-forest" : "text-[#8A827A]"
              }`}
            >
              <span>{strength.upperNum ? "✓" : "○"}</span>
              Uma letra maiúscula e um número
            </li>
            <li
              className={`flex items-center gap-2.5 font-semibold ${
                strength.symbol ? "text-forest" : "text-[#8A827A]"
              }`}
            >
              <span>{strength.symbol ? "✓" : "○"}</span>
              Um símbolo deixa mais forte
            </li>
          </ul>
        </div>

        <div>
          <AuthFieldLabel htmlFor="confirmPassword">Repita a senha</AuthFieldLabel>
          <div className="relative">
            <AuthInput
              id="confirmPassword"
              type={showConfirmPassword ? "text" : "password"}
              placeholder="••••••••"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              minLength={8}
              disabled={isLoading || !token}
              className="pr-24"
            />
            <div className="absolute right-3 top-1/2 flex -translate-y-1/2 items-center gap-2">
              {matches ? (
                <span className="text-sm font-bold text-forest">confere ✓</span>
              ) : (
                <button
                  type="button"
                  className="text-[#8A827A]"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  disabled={isLoading || !token}
                  aria-label={showConfirmPassword ? "Ocultar senha" : "Mostrar senha"}
                >
                  {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              )}
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={isLoading || !token}
          className="flex w-full items-center justify-center rounded-[13px] bg-brand py-[17px] text-base font-bold text-white transition hover:bg-brand-hover disabled:opacity-60"
        >
          {isLoading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Salvando…
            </>
          ) : (
            "Salvar e entrar"
          )}
        </button>

        <p className="text-center text-sm text-[#8A827A]">
          <Link href="/recuperar-senha" className="font-semibold text-brand-hover hover:underline">
            Solicitar novo link
          </Link>
        </p>
      </form>
    </AuthPanelShell>
  )
}
