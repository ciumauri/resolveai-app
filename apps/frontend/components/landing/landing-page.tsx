"use client"

import { useState } from "react"
import "./landing.css"
import type { LeadRole } from "./types"
import { WaitlistForm } from "./waitlist-form"
import { LandingCategories } from "./sections/categories"
import { LandingFooter } from "./sections/footer"
import { LandingHeader } from "./sections/header"
import { LandingHero } from "./sections/hero"
import { LandingHowItWorks } from "./sections/how-it-works"
import { LandingModelo } from "./sections/modelo"
import { LandingProviders } from "./sections/providers"
import { LandingTrust } from "./sections/trust"

export function LandingPage() {
  const [role, setRole] = useState<LeadRole>("prestador")

  const scrollToLead = (next?: LeadRole) => {
    if (next) setRole(next)
    document.getElementById("lead")?.scrollIntoView({ behavior: "smooth" })
  }

  return (
    <div className="landing-root">
      <LandingHeader onJoinList={scrollToLead} />
      <main>
        <LandingHero onJoinList={scrollToLead} />
        <LandingTrust />
        <LandingHowItWorks />
        <LandingCategories />
        <LandingModelo />
        <LandingProviders onJoinList={scrollToLead} />
        <WaitlistForm role={role} onRoleChange={setRole} />
      </main>
      <LandingFooter />
    </div>
  )
}
