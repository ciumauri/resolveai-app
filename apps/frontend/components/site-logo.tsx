"use client"

import Link from "next/link"
import { cn } from "@/lib/utils"

type SiteLogoSize = "header" | "default"

type SiteLogoProps = {
  href?: string
  className?: string
  imageClassName?: string
  priority?: boolean
  size?: SiteLogoSize
}

export function SiteLogo({
  href,
  className,
  size = "default",
}: SiteLogoProps) {
  const mark = (
    <span
      className={cn(
        "font-display font-extrabold tracking-tight text-ink",
        size === "header" ? "text-xl sm:text-2xl" : "text-3xl sm:text-4xl",
        className
      )}
    >
      Resolve<span className="text-brand">aí</span>
    </span>
  )

  if (href) {
    return (
      <Link href={href} className="inline-flex shrink-0 items-center">
        {mark}
      </Link>
    )
  }

  return mark
}
