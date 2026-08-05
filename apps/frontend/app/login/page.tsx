"use client"

import { useState, useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { toast } from "@/lib/utils/toast"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { useAuth } from "@/lib/contexts/auth-context"
import { Loader2, AlertCircle, Eye, EyeOff } from "lucide-react"
import { panelHomeForRole } from "@/lib/panel-routes"
import { SiteLogo } from "@/components/site-logo"

export default function LoginPage() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const { login, user, isLoading: authLoading } = useAuth()
  const router = useRouter()
  const searchParams = useSearchParams()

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
    setError(null)
    setIsLoading(true)
    try {
      await login({ email, password })
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Erro ao fazer login."
      setError(errorMessage)
      toast.error("Erro ao fazer login", { description: errorMessage })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-cream">
      <header className="flex items-center justify-between px-6 py-4">
        <SiteLogo href="/" size="header" />
        <Link href="/" className="text-sm text-muted-foreground hover:text-ink">
          Voltar
        </Link>
      </header>
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-6 pb-16">
        <h1 className="font-display mb-2 text-3xl font-black tracking-tight">Entrar no painel</h1>
        <p className="mb-8 text-muted-foreground">Gerente ou administrador Resolveaí.</p>

        {error && (
          <Alert variant="destructive" className="mb-4">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <form className="resolve-card space-y-4 p-6" onSubmit={handleSubmit}>
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              disabled={isLoading}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Senha</Label>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                disabled={isLoading}
                className="pr-10"
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="absolute right-0 top-0 h-full px-3"
                onClick={() => setShowPassword((p) => !p)}
                aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </Button>
            </div>
          </div>
          <div className="flex items-center justify-between gap-2">
            <Link
              href="/recuperar-senha"
              className="text-sm text-brand hover:underline"
            >
              Esqueci a senha
            </Link>
          </div>
          <Button type="submit" className="w-full bg-brand hover:bg-brand-hover" disabled={isLoading}>
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Entrando…
              </>
            ) : (
              "Entrar"
            )}
          </Button>
        </form>
      </main>
    </div>
  )
}
