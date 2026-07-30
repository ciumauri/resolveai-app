"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "@/lib/utils/toast"
import Link from "next/link"
import { PageHero } from "@/components/page-hero"
import { PageShell } from "@/components/page-shell"
import { PAGE_MAIN_FORM_CLASS } from "@/lib/page-layout"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { register } from "@/lib/api/auth"
import { listCities, type City } from "@/lib/api/services"
import { Loader2, AlertCircle, Eye, EyeOff } from "lucide-react"

export default function RegisterPage() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [role, setRole] = useState<"CONTRATANTE" | "PRESTADOR" | "GERENTE">("CONTRATANTE")
  const [referralCode, setReferralCode] = useState("")
  const [cityId, setCityId] = useState("")
  const [cities, setCities] = useState<City[]>([])
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const router = useRouter()

  useEffect(() => {
    listCities()
      .then((c) => {
        setCities(c)
        if (c[0]) setCityId(c[0].id)
      })
      .catch(() => {})
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    if (password.length < 6) {
      setError("A senha deve ter pelo menos 6 caracteres")
      return
    }
    if (role === "PRESTADOR" && !referralCode.trim()) {
      setError("Prestador precisa de código de indicação")
      return
    }
    if (role === "PRESTADOR" && !cityId) {
      setError("Prestador precisa escolher a cidade")
      return
    }

    setIsLoading(true)
    try {
      await register({
        email,
        password,
        role,
        referral_code: role === "PRESTADOR" ? referralCode.trim() : undefined,
        city_id: role === "PRESTADOR" ? cityId : undefined,
      })
      toast.success("Cadastro realizado!", {
        description: "Faça login para continuar.",
      })
      router.push("/login?registered=true")
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Erro ao cadastrar"
      setError(msg)
      toast.error("Erro ao cadastrar", { description: msg })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <PageShell>
      <PageHero size="compact" title="Cadastrar" description="Crie sua conta no resolveai-app." />
      <main className={PAGE_MAIN_FORM_CLASS}>
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="text-2xl font-bold">Cadastrar</CardTitle>
            <CardDescription>Começando em Foz do Iguaçu</CardDescription>
          </CardHeader>
          <form onSubmit={handleSubmit}>
            <CardContent className="space-y-4">
              {error && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              <div className="space-y-2">
                <Label>Tipo de conta</Label>
                <RadioGroup
                  value={role}
                  onValueChange={(v) => setRole(v as typeof role)}
                  className="flex flex-col gap-2"
                  disabled={isLoading}
                >
                  <label className="flex cursor-pointer items-center gap-2">
                    <RadioGroupItem value="CONTRATANTE" id="contratante" />
                    Contratante — solicita serviços
                  </label>
                  <label className="flex cursor-pointer items-center gap-2">
                    <RadioGroupItem value="PRESTADOR" id="prestador" />
                    Prestador — só com código de indicação
                  </label>
                  <label className="flex cursor-pointer items-center gap-2">
                    <RadioGroupItem value="GERENTE" id="gerente" />
                    Gerente — indica prestadores
                  </label>
                </RadioGroup>
              </div>

              {role === "PRESTADOR" && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="referral">Código de indicação</Label>
                    <Input
                      id="referral"
                      value={referralCode}
                      onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                      placeholder="Ex: AB12CD34"
                      required
                      disabled={isLoading}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="city">Cidade de atuação</Label>
                    <select
                      id="city"
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                      value={cityId}
                      onChange={(e) => setCityId(e.target.value)}
                      disabled={isLoading}
                    >
                      {cities.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              )}

              <div className="space-y-2">
                <Label htmlFor="email">E-mail</Label>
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
                  />
                  <button
                    type="button"
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground"
                    onClick={() => setShowPassword((s) => !s)}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            </CardContent>
            <CardFooter className="flex flex-col gap-3">
              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                Criar conta
              </Button>
              <p className="text-sm text-muted-foreground">
                Já tem conta?{" "}
                <Link href="/login" className="underline">
                  Entrar
                </Link>
              </p>
            </CardFooter>
          </form>
        </Card>
      </main>
    </PageShell>
  )
}
