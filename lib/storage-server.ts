// lib/storage-server.ts
import { createClient as createServerClient } from "@/lib/supabase/server"
import { logError } from "./utils"
import type { BucketType } from "./storage"

/**
 * Upload image to Supabase storage (server-side)
 */
export async function uploadImageServer(
  file: File | Buffer | Uint8Array,
  bucket: BucketType,
  path?: string
): Promise<{ url: string; path: string } | null> {
  try {
    const supabase = await createServerClient()

    // Best-effort extension detection
    let fileExt = "jpg"
    if (file instanceof File) {
      fileExt = file.name.split(".").pop() || "jpg"
    }

    const fileName =
      path || `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`
    const filePath = `${bucket}/${fileName}`

    const { error } = await supabase.storage
      .from(bucket)
      // @ts-expect-error: runtime can handle File | Buffer
      .upload(filePath, file, {
        cacheControl: "3600",
        upsert: false,
      })

    if (error) {
      logError("STORAGE_UPLOAD_ERROR", error, {
        function: "uploadImageServer",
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
      function: "uploadImageServer",
      bucket,
    })
    return null
  }
}

/**
 * Delete image from Supabase storage (server-side)
 */
export async function deleteImageServer(
  bucket: BucketType,
  path: string
): Promise<boolean> {
  try {
    const supabase = await createServerClient()

    const { error } = await supabase.storage.from(bucket).remove([path])

    if (error) {
      logError("STORAGE_DELETE_ERROR", error, {
        function: "deleteImageServer",
        bucket,
        path,
      })
      return false
    }

    return true
  } catch (error) {
    logError("STORAGE_DELETE_ERROR", error, {
      function: "deleteImageServer",
      bucket,
      path,
    })
    return false
  }
}
