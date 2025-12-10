// lib/storage.ts
import { createClient } from "@/lib/supabase/client"
import { logError } from "./utils"

export type BucketType = "guest-images" | "room-images" | "staff-images" | "hotel-logo"

/**
 * Upload image to Supabase storage (client-side)
 */
export async function uploadImage(
  file: File,
  bucket: BucketType,
  path?: string
): Promise<{ url: string; path: string } | null> {
  try {
    const supabase = createClient()

    const fileExt = file.name.split(".").pop()
    const fileName =
      path || `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`
    const filePath = fileName

    const { data, error } = await supabase.storage.from(bucket).upload(filePath, file, {
      cacheControl: "3600",
      upsert: false,
    })

    if (error) {
      logError("STORAGE_UPLOAD_ERROR", error, {
        function: "uploadImage",
        bucket,
        filePath,
      })
      return null
    }

    const { data: urlData } = supabase.storage.from(bucket).getPublicUrl(filePath)

    return {
      url: urlData.publicUrl,
      path: filePath,
    }
  } catch (error) {
    logError("STORAGE_UPLOAD_ERROR", error, {
      function: "uploadImage",
      bucket,
    })
    return null
  }
}

/**
 * Delete image from Supabase storage (client-side)
 */
export async function deleteImage(
  bucket: BucketType,
  path: string
): Promise<boolean> {
  try {
    const supabase = createClient()

    const { error } = await supabase.storage.from(bucket).remove([path])

    if (error) {
      logError("STORAGE_DELETE_ERROR", error, {
        function: "deleteImage",
        bucket,
        path,
      })
      return false
    }

    return true
  } catch (error) {
    logError("STORAGE_DELETE_ERROR", error, {
      function: "deleteImage",
      bucket,
      path,
    })
    return false
  }
}

/**
 * Get public URL for an image (client-side)
 */
export function getImageUrl(bucket: BucketType, path: string): string {
  const supabase = createClient()
  const { data } = supabase.storage.from(bucket).getPublicUrl(path)
  return data.publicUrl
}
