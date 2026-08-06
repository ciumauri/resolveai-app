"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { toast } from "@/lib/utils/toast"
import { requestPasswordReset } from "@/lib/api/auth"
import { Loader2 } from "lucide-react"
import {
  AuthFieldLabel,
  AuthInput,
  AuthPanelShell,
} from "@/components/auth-panel-shell"

const RESEND_SECONDS = 120

/** C8 — Recuperar senha */
export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [cooldown, setCooldown] = useState(0)

  useEffect(() => {
    if (cooldown <= 0) return
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000)
    return () => clearTimeout(t)
  }, [cooldown])

  const send = async () => {
    setError(null)
    setIsLoading(true)
    try {
      const result = await requestPasswordReset(email.trim())
      setSent(true)
      setCooldown(RESEND_SECONDS)
      toast.success("Link enviado", {
        description: result.message || "Verifique sua caixa de entrada e o spam.",
      })
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Erro ao solicitar redefinição de senha."
      setError(message)
      toast.error("Erro", { description: message })
    } finally {
      setIsLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email.trim()) return
    if (sent && cooldown > 0) return
    await send()
  }

  const mm = String(Math.floor(cooldown / 60)).padStart(2, "0")
  const ss = String(cooldown % 60).padStart(2, "0")

  return (
    <AuthPanelShell
      title={
        <>
          Dinheiro de
          <br />
          gente real.
        </>
      }
      subtitle="Por isso o acesso ao painel é protegido e o link de recuperação vale por 30 minutos."
    >
      <Link
        href="/login"
        className="mb-6 inline-block text-sm font-bold text-brand-hover hover:underline"
      >
        ← Voltar para o login
      </Link>

      <h2 className="font-display mb-3 text-[34px] font-black tracking-tight text-ink">
        Esqueci minha senha
      </h2>
      <p className="mb-7 text-[15px] leading-relaxed text-[#57504A]">
        Informe o e-mail da sua conta. Mandamos um link para você criar uma nova senha.
      </p>

      <form className="space-y-5" onSubmit={handleSubmit}>
        <div>
          <AuthFieldLabel htmlFor="email">E-mail</AuthFieldLabel>
          <AuthInput
            id="email"
            type="email"
            autoComplete="email"
            placeholder="seu@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            disabled={isLoading}
          />
        </div>

        {error ? (
          <div className="rounded-[13px] border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">
            {error}
          </div>
        ) : null}

        {sent ? (
          <div className="flex gap-3 rounded-[13px] border border-forest bg-[#E3F1EA] p-4">
            <span className="text-[15px] text-forest">✓</span>
            <div>
              <div className="mb-1 text-sm font-bold text-forest">Link enviado</div>
              <div className="text-[13px] leading-relaxed text-forest">
                Confira a caixa de entrada de {email.trim()}. O link expira em 30 minutos.
              </div>
            </div>
          </div>
        ) : null}

        {sent ? (
          <button
            type="submit"
            disabled={isLoading || cooldown > 0}
            className="flex w-full items-center justify-center rounded-[13px] border border-ink bg-white py-[17px] text-base font-bold text-ink transition hover:bg-[#F7F3EC] disabled:opacity-60"
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Enviando…
              </>
            ) : cooldown > 0 ? (
              `Reenviar em ${mm}:${ss}`
            ) : (
              "Reenviar link"
            )}
          </button>
        ) : (
          <button
            type="submit"
            disabled={isLoading}
            className="flex w-full items-center justify-center rounded-[13px] bg-brand py-[17px] text-base font-bold text-white transition hover:bg-brand-hover disabled:opacity-60"
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Enviando…
              </>
            ) : (
              "Enviar link"
            )}
          </button>
        )}
      </form>

      <p className="mt-4 text-center text-[13px] leading-relaxed text-[#8A827A]">
        Não é mais o seu e-mail?{" "}
        <Link href="/suporte" className="font-semibold text-brand-hover hover:underline">
          Fale com o suporte
        </Link>
        .
      </p>
    </AuthPanelShell>
  )
}
