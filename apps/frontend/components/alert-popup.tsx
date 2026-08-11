"use client"

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"

/** Modal de informação — equivalente ao AlertPopup do mobile. */
export function AlertPopup({
  open,
  title,
  message,
  confirmLabel = "OK",
  onClose,
}: {
  open: boolean
  title: string
  message: string
  confirmLabel?: string
  onClose: () => void
}) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent
        showClose={false}
        className="max-w-[360px] gap-3 border-[#C5D4BE] bg-card p-6 sm:rounded-2xl"
      >
        <DialogHeader className="space-y-2 text-left">
          <DialogTitle className="font-display text-xl font-extrabold tracking-tight text-ink">
            {title}
          </DialogTitle>
          <DialogDescription className="text-[15px] leading-relaxed text-[#57504A]">
            {message}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="sm:justify-stretch">
          <Button
            type="button"
            className="w-full bg-brand py-3 text-[15px] font-semibold hover:bg-brand-hover"
            onClick={onClose}
          >
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
