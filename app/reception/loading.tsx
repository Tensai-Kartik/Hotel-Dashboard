import { Skeleton } from "@/components/ui/skeleton"

export default function ReceptionLoading() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <Skeleton className="h-9 w-40 mb-2" />
          <Skeleton className="h-5 w-64" />
        </div>
      </div>
      <div className="rounded-md border p-6">
        <Skeleton className="h-96 w-full" />
      </div>
    </div>
  )
}




