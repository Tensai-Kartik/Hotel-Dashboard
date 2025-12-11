import React from "react"
import { ArrowUpDown, ArrowUp, ArrowDown } from "lucide-react"

export type SortDirection = "asc" | "desc"

export interface SortConfig<T> {
  field: keyof T | ""
  direction: SortDirection
}

export function useSorting<T>(
  data: T[],
  sortConfig: SortConfig<T>
): T[] {
  if (!sortConfig.field) return data

  const sorted = [...data]
  sorted.sort((a, b) => {
    const aVal = (a as any)[sortConfig.field]
    const bVal = (b as any)[sortConfig.field]

    if (aVal === null || aVal === undefined) return 1
    if (bVal === null || bVal === undefined) return -1

    if (typeof aVal === "string" && typeof bVal === "string") {
      return sortConfig.direction === "asc"
        ? aVal.localeCompare(bVal)
        : bVal.localeCompare(aVal)
    }

    if (typeof aVal === "number" && typeof bVal === "number") {
      return sortConfig.direction === "asc" ? aVal - bVal : bVal - aVal
    }

    // Handle date strings
    if (
      typeof aVal === "string" &&
      typeof bVal === "string" &&
      (sortConfig.field.toString().includes("date") ||
        sortConfig.field.toString().includes("Date") ||
        sortConfig.field.toString().includes("created_at") ||
        sortConfig.field.toString().includes("updated_at"))
    ) {
      const aDate = new Date(aVal).getTime()
      const bDate = new Date(bVal).getTime()
      return sortConfig.direction === "asc" ? aDate - bDate : bDate - aDate
    }

    return 0
  })

  return sorted
}

export function SortIcon<T>({
  field,
  sortConfig,
}: {
  field: keyof T
  sortConfig: SortConfig<T>
}) {
  if (sortConfig.field !== field) {
    return <ArrowUpDown className="h-4 w-4 ml-1 inline" />
  }
  return sortConfig.direction === "asc" ? (
    <ArrowUp className="h-4 w-4 ml-1 inline" />
  ) : (
    <ArrowDown className="h-4 w-4 ml-1 inline" />
  )
}

import { TableHead } from "@/components/ui/table"

export function SortableHeader<T>({
  field,
  label,
  sortConfig,
  onSort,
}: {
  field: keyof T
  label: string
  sortConfig: SortConfig<T>
  onSort: (field: keyof T) => void
}) {
  return (
    <TableHead>
      <button
        onClick={() => onSort(field)}
        className="flex items-center hover:text-foreground"
      >
        {label}
        <SortIcon field={field} sortConfig={sortConfig} />
      </button>
    </TableHead>
  )
}

