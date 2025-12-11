"use client"

import { Button } from "@/components/ui/button"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { cn } from "@/lib/utils"

interface PaginationProps {
  currentPage: number
  totalPages: number
  onPageChange: (page: number) => void
  itemsPerPage?: number
  totalItems?: number
}

export function Pagination({
  currentPage,
  totalPages,
  onPageChange,
  itemsPerPage = 6,
  totalItems,
}: PaginationProps) {
  if (totalPages <= 1) return null

  // Calculate which 3 page numbers to show
  const getVisiblePages = () => {
    if (totalPages <= 3) {
      return Array.from({ length: totalPages }, (_, i) => i + 1)
    }

    if (currentPage === 1) {
      return [1, 2, 3]
    }

    if (currentPage === totalPages) {
      return [totalPages - 2, totalPages - 1, totalPages]
    }

    return [currentPage - 1, currentPage, currentPage + 1]
  }

  const visiblePages = getVisiblePages()
  const startItem = (currentPage - 1) * itemsPerPage + 1
  const endItem = Math.min(currentPage * itemsPerPage, totalItems || totalPages * itemsPerPage)

  return (
    <div className="flex items-center justify-between mt-6 pt-4 border-t">
      <div className="text-sm text-muted-foreground">
        {totalItems !== undefined && (
          <span>
            Showing {startItem}-{endItem} of {totalItems}
          </span>
        )}
      </div>

      <div className="flex items-center gap-2">
        {/* Previous Button - Bottom Left */}
        <Button
          variant="outline"
          size="sm"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 1}
          className={cn(
            "h-9 px-4",
            currentPage === 1
              ? "opacity-50 cursor-not-allowed"
              : "bg-[#d97706] hover:bg-[#f59e0b] text-white border-[#d97706] hover:border-[#f59e0b]"
          )}
        >
          <ChevronLeft className="h-4 w-4 mr-1" />
          Previous
        </Button>

        {/* Page Numbers - Middle */}
        <div className="flex items-center gap-1">
          {visiblePages.map((page) => (
            <button
              key={page}
              onClick={() => onPageChange(page)}
              className={cn(
                "h-9 w-9 rounded-full text-sm font-medium transition-all",
                currentPage === page
                  ? "bg-gray-300 text-black font-semibold shadow-sm"
                  : "text-black hover:bg-gray-100"
              )}
            >
              {page}
            </button>
          ))}
        </div>

        {/* Next Button - Bottom Right */}
        <Button
          variant="outline"
          size="sm"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage === totalPages}
          className={cn(
            "h-9 px-4",
            currentPage === totalPages
              ? "opacity-50 cursor-not-allowed"
              : "bg-[#d97706] hover:bg-[#f59e0b] text-white border-[#d97706] hover:border-[#f59e0b]"
          )}
        >
          Next
          <ChevronRight className="h-4 w-4 ml-1" />
        </Button>
      </div>
    </div>
  )
}

