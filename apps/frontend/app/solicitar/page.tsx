"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/lib/contexts/auth-context"
import { PageHero } from "@/components/page-hero"
import { PageShell } from "@/components/page-shell"
import { PAGE_CONTENT_MAX_CLASS, PAGE_GUTTER_CLASS, PAGE_MAIN_FORM_CLASS } from "@/lib/page-layout"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  createServiceRequest,
  listCategories,
  listCities,
  type Category,
  type City,
} from "@/lib/api/services"
import { toast } from "@/lib/utils/toast"
import { cn } from "@/lib/utils"

export default function SolicitarPage() {
  const { user, isLoading: authLoading } = useAuth()
  const router = useRouter()
  const [cities, setCities] = useState<City[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [cityId, setCityId] = useState("")
  const [categoryId, setCategoryId] = useState("")
  const [address, setAddress] = useState("")
  const [description, setDescription] = useState("")
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!authLoading && !user) router.push("/login")
  }, [authLoading, user, router])

  useEffect(() => {
    Promise.all([listCities(), listCategories()])
      .then(([c, cat]) => {
        setCities(c)
        setCategories(cat)
        if (c[0]) setCityId(c[0].id)
        if (cat[0]) setCategoryId(cat[0].id)
      })
      .catch((e) => toast.error("Erro", { description: e.message }))
  }, [])

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      const req = await createServiceRequest({
        city_id: cityId,
        category_id: categoryId,
        address_text: address,
        description,
      })
      toast.success("Solicitação criada")
      router.push(`/solicitacao/${req.id}`)
    } catch (err) {
      toast.error("Erro", { description: err instanceof Error ? err.message : "Falha" })
    } finally {
      setLoading(false)
    }
  }

  return (
    <PageShell>
      <PageHero title="Solicitar serviço" description="Descreva o que precisa em Foz do Iguaçu." />
      <div className={cn(PAGE_MAIN_FORM_CLASS, PAGE_CONTENT_MAX_CLASS, PAGE_GUTTER_CLASS)}>
        <Card className="w-full max-w-lg">
          <CardHeader>
            <CardTitle>Nova solicitação</CardTitle>
          </CardHeader>
          <CardContent>
            <form className="space-y-4" onSubmit={onSubmit}>
              <div className="space-y-2">
                <Label>Cidade</Label>
                <select
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                  value={cityId}
                  onChange={(e) => setCityId(e.target.value)}
                >
                  {cities.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <Label>Categoria</Label>
                <select
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <Label>Endereço</Label>
                <Input value={address} onChange={(e) => setAddress(e.target.value)} required minLength={5} />
              </div>
              <div className="space-y-2">
                <Label>Descrição</Label>
                <Textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  required
                  minLength={10}
                  rows={4}
                />
              </div>
              <Button type="submit" disabled={loading} className="w-full">
                Enviar solicitação
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </PageShell>
  )
}
