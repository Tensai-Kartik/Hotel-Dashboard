import { Skeleton } from "@/components/ui/skeleton"

export default function SettingsLoading() {
  return (
    <div className="space-y-6">
      <div>
        <Skeleton className="h-9 w-40 mb-2" />
        <Skeleton className="h-5 w-64" />
      </div>
      <div className="rounded-md border p-6">
        <Skeleton className="h-96 w-full" />
      </div>
    </div>
  )
}




