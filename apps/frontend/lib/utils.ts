import { twMerge as twMergeFn } from "tailwind-merge"
import { clsx, type ClassValue } from "clsx"

export function cn(...inputs: ClassValue[]) {
  return twMergeFn(clsx(inputs))
}

/** Evita open-redirect: só paths internos relativos (começam com / e não //). */
export function getSafeRedirectPath(raw: string | null | undefined, fallback = "/"): string {
  if (!raw) return fallback
  const path = raw.trim()
  if (!path.startsWith("/") || path.startsWith("//")) return fallback
  if (path.includes("://")) return fallback
  return path
}

export function isPresignedStorageUrl(url: string): boolean {
  return /[?&]X-Amz-/i.test(url)
}

export function getStorageCdnHost(): string {
  const fromEnv = (process.env.NEXT_PUBLIC_STORAGE_CDN_HOST || "").trim()
  return fromEnv || "cdn.resolveai.app"
}

export function isPublicStorageCdnUrl(url: string): boolean {
  if (!url.startsWith("http")) return false
  try {
    const host = new URL(url).hostname.toLowerCase()
    const cdnHost = getStorageCdnHost().toLowerCase()
    if (host === cdnHost) return true
    if (host.endsWith(".r2.dev")) return true
    if (host.endsWith(".r2.cloudflarestorage.com")) return true
    return false
  } catch {
    return false
  }
}

export function shouldUseUnoptimizedImage(url: string): boolean {
  if (url.startsWith("blob:")) return true
  if (!url.startsWith("http") || url.includes("localhost")) return false
  if (isPresignedStorageUrl(url)) return true
  if (isPublicStorageCdnUrl(url)) return true
  return false
}
