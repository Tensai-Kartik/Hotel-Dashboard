"use client"

import { useState, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Upload, X, Image as ImageIcon } from "lucide-react"
import Image from "next/image"
import { cn } from "@/lib/utils"

interface ImageUploadProps {
  value?: string | null
  onChange: (url: string | null) => void
  bucket: "guest-images" | "room-images" | "staff-images" | "hotel-logo"
  label?: string
  className?: string
  disabled?: boolean
}

export function ImageUpload({
  value,
  onChange,
  bucket,
  label = "Image",
  className,
  disabled = false,
}: ImageUploadProps) {
  const [uploading, setUploading] = useState(false)
  const [preview, setPreview] = useState<string | null>(value || null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    // Validate file type
    if (!file.type.startsWith("image/")) {
      alert("Please select an image file")
      return
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      alert("Image size must be less than 5MB")
      return
    }

    try {
      setUploading(true)

      // Create preview
      const reader = new FileReader()
      reader.onloadend = () => {
        setPreview(reader.result as string)
      }
      reader.readAsDataURL(file)

      // Upload to Supabase
      const { uploadImage } = await import("@/lib/storage")
      const result = await uploadImage(file, bucket)

      if (result) {
        onChange(result.url)
      } else {
        alert("Failed to upload image. Please try again.")
        setPreview(value || null)
      }
    } catch (error) {
      console.error("Image upload error:", error)
      alert("Failed to upload image. Please try again.")
      setPreview(value || null)
    } finally {
      setUploading(false)
      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = ""
      }
    }
  }

  const handleRemove = () => {
    setPreview(null)
    onChange(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ""
    }
  }

  return (
    <div className={cn("space-y-2", className)}>
      <Label>{label}</Label>
      <div className="flex items-center gap-4">
        {preview ? (
          <div className="relative group">
            <div className="relative w-24 h-24 rounded-lg overflow-hidden border-2 border-border">
              <Image
                src={preview}
                alt="Preview"
                fill
                className="object-cover"
                sizes="96px"
              />
            </div>
            {!disabled && (
              <Button
                type="button"
                variant="destructive"
                size="icon"
                className="absolute -top-2 -right-2 h-6 w-6 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                onClick={handleRemove}
              >
                <X className="h-3 w-3" />
              </Button>
            )}
          </div>
        ) : (
          <div className="w-24 h-24 rounded-lg border-2 border-dashed border-muted-foreground/25 flex items-center justify-center">
            <ImageIcon className="h-8 w-8 text-muted-foreground" />
          </div>
        )}
        <div className="flex-1">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileSelect}
            disabled={disabled || uploading}
            className="hidden"
            id={`image-upload-${bucket}`}
          />
          <Label htmlFor={`image-upload-${bucket}`}>
            <Button
              type="button"
              variant="outline"
              disabled={disabled || uploading}
              className="w-full"
              asChild
            >
              <span>
                <Upload className="mr-2 h-4 w-4" />
                {uploading ? "Uploading..." : preview ? "Change Image" : "Upload Image"}
              </span>
            </Button>
          </Label>
          <p className="text-xs text-muted-foreground mt-1">
            JPG, PNG or GIF. Max 5MB
          </p>
        </div>
      </div>
    </div>
  )
}

