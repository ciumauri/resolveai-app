import type { ReactNode } from "react"
import { cn } from "@/lib/utils"
import { PAGE_HERO_CONTAINER_CLASS, PAGE_HERO_HOME_INNER_CLASS } from "@/lib/page-layout"

type PageHeroProps = {
  title: ReactNode
  description?: ReactNode
  children?: ReactNode
  size?: "home" | "standard" | "compact"
  align?: "center" | "left"
  top?: ReactNode
  underHeader?: boolean
}

const TITLE_BASE = "font-display text-balance font-bold tracking-tight text-cream"
const TITLE_HOME = "text-3xl sm:text-4xl lg:text-5xl"
const TITLE_PAGE = "text-3xl sm:text-4xl"

const COMPACT_SECTION_CLASS = "min-h-[180px] items-center sm:min-h-[200px]"
const COMPACT_INNER_CLASS = "pt-10 pb-10 sm:pt-12 sm:pb-12"

export function PageHero({
  title,
  description,
  children,
  size = "standard",
  align = "center",
  top,
  underHeader = true,
}: PageHeroProps) {
  const isHome = size === "home"
  const isCompactLike = size === "compact" || size === "standard"
  const isCenter = isCompactLike ? align === "center" : isHome || align === "center"

  return (
    <section
      className={cn(
        "relative flex overflow-hidden border-b border-ink/20 bg-ink",
        isHome && "min-h-[min(320px,50vh)] sm:min-h-[min(360px,55vh)]",
        isCompactLike && COMPACT_SECTION_CLASS
      )}
    >
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-brand/35 via-transparent to-forest/25"
        aria-hidden
      />

      <div
        className={cn(
          PAGE_HERO_CONTAINER_CLASS,
          "relative z-10",
          isHome
            ? underHeader
              ? PAGE_HERO_HOME_INNER_CLASS
              : "py-12 sm:py-16"
            : isCompactLike
              ? underHeader
                ? COMPACT_INNER_CLASS
                : "py-10 sm:py-12"
              : "py-16 sm:py-20"
        )}
      >
        {top ? <div className="mb-4 flex justify-start text-cream/90">{top}</div> : null}

        <div className={cn(isCenter ? "mx-auto max-w-3xl text-center" : "max-w-3xl text-left")}>
          <h1 className={cn(TITLE_BASE, isHome ? TITLE_HOME : TITLE_PAGE)}>{title}</h1>
          {description ? (
            <p
              className={cn(
                "mt-4 text-pretty font-normal text-cream/80 sm:mt-5",
                isHome ? "mx-auto max-w-2xl text-base sm:text-lg" : "text-base sm:text-lg",
                isCenter && "mx-auto max-w-3xl",
                !isCenter && "mx-0"
              )}
            >
              {description}
            </p>
          ) : null}
        </div>

        {children ? (
          <div className={cn("mt-4", isCenter && "mx-auto max-w-2xl")}>{children}</div>
        ) : null}
      </div>
    </section>
  )
}
