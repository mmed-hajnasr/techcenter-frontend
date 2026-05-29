import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Splits text on *…* markers and returns an array of React-renderable segments.
 * Segments with bold=true should be wrapped in <strong>.
 */
export function parseBold(text: string): { text: string; bold: boolean }[] {
  const parts = text.split(/\*([^*]+)\*/)
  return parts.map((part, i) => ({ text: part, bold: i % 2 === 1 }))
}
