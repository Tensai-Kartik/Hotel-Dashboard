import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// Error logging utility
export function logError(
  context: string,
  error: unknown,
  extra?: Record<string, unknown>
) {
  const timestamp = new Date().toISOString()
  const errorDetails = {
    timestamp,
    context,
    error: error instanceof Error ? {
      message: error.message,
      name: error.name,
      stack: error.stack,
    } : error,
    ...extra,
  }
  
  console.error(`[${context}]`, errorDetails)
  
  return errorDetails
}



