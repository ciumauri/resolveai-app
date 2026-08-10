"use client"

import { twMerge } from "tailwind-merge"
import type { ComponentProps } from "react"
import { Input } from "@/components/ui/input"
import { formatBrlInput, parseBrlInput } from "@/lib/money"

type Props = Omit<ComponentProps<"input">, "type" | "value" | "onChange" | "inputMode"> & {
  value: string
  onChange: (masked: string, amount: number) => void
}

/** Input de valor no padrão brasileiro: R$ 1.234,56 */
export function CurrencyInput({ value, onChange, className, ...props }: Props) {
  return (
    <Input
      {...props}
      type="text"
      inputMode="numeric"
      autoComplete="off"
      placeholder={props.placeholder ?? "R$ 0,00"}
      value={value}
      onChange={(e) => {
        const masked = formatBrlInput(e.target.value)
        onChange(masked, parseBrlInput(masked))
      }}
      className={twMerge("tabular-nums", className)}
    />
  )
}
