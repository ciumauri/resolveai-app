"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { toast } from "@/lib/utils/toast"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { useAuth } from "@/lib/contexts/auth-context"
import { changePassword } from "@/lib/api/auth"
import { panelHomeForRole } from "@/lib/panel-routes"
import { SiteLogo } from "@/components/site-logo"
import { AlertCircle, Loader2 } from "lucide-react"

export default function NovaSenhaPage() {
  const { user, isLoading: authLoading, refreshUser } = useAuth()
  const router = useRouter()
  const [currentPassword, setCurrentPassword] = useState("123456")
  const [password, setPassword] = useState("")
  const [confirm, setConfirm] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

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
    if (password.length < 6) {
      setError("A nova senha deve ter pelo menos 6 caracteres.")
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
      <div className="flex min-h-screen items-center justify-center bg-cream text-muted-foreground">
        Carregando…
      </div>
    )
  }

  return (
    <div className="flex min-h-screen flex-col bg-cream">
      <header className="flex items-center justify-between px-6 py-4">
        <SiteLogo href="/" size="header" />
        <Link href="/login" className="text-sm text-muted-foreground hover:text-ink">
          Sair
        </Link>
      </header>
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-6 pb-16">
        <h1 className="font-display mb-2 text-3xl font-black tracking-tight">Criar nova senha</h1>
        <p className="mb-8 text-muted-foreground">
          Sua senha foi resetada. Defina uma nova antes de continuar.
        </p>
        {error && (
          <Alert variant="destructive" className="mb-4">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        <form className="resolve-card space-y-4 p-6" onSubmit={onSubmit}>
          <div className="space-y-2">
            <Label htmlFor="current">Senha temporária</Label>
            <Input
              id="current"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
              disabled={busy}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Nova senha</Label>
            <Input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
              disabled={busy}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="confirm">Confirmar nova senha</Label>
            <Input
              id="confirm"
              type="password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              required
              minLength={6}
              disabled={busy}
            />
          </div>
          <Button type="submit" className="w-full bg-brand hover:bg-brand-hover" disabled={busy}>
            {busy ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Salvando…
              </>
            ) : (
              "Salvar nova senha"
            )}
          </Button>
        </form>
      </main>
    </div>
  )
}
