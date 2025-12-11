"use client"

import { useState, useEffect, useMemo } from "react"
import { createClient } from "@/lib/supabase/client"
import { logError } from "@/lib/utils"
import { useToast } from "@/hooks/use-toast"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { MoreHorizontal, Plus, Search, Star, Edit, Archive, ArrowUpDown, ArrowUp, ArrowDown } from "lucide-react"
import { AddReviewDialog } from "@/components/reviews/add-review-dialog"
import { EditReviewDialog } from "@/components/reviews/edit-review-dialog"
import type { Review } from "@/types"
import { format } from "date-fns"
import { isDemoMode, generateMockData } from "@/lib/demo-mode"
import { useRealtime } from "@/lib/use-realtime"
import { Pagination } from "@/components/ui/pagination"
import { useUserDemo } from "@/hooks/use-user-demo"

const ITEMS_PER_PAGE = 6

export default function ReviewsPage() {
  const { toast } = useToast()
  const { isDemo } = useUserDemo()
  const [allReviews, setAllReviews] = useState<Review[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [ratingFilter, setRatingFilter] = useState<string>("all")
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [sourceFilter, setSourceFilter] = useState<string>("all")
  const [sortField, setSortField] = useState<keyof Review | "">("")
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc")
  const [currentPage, setCurrentPage] = useState(1)
  const [addingReview, setAddingReview] = useState(false)
  const [editingReview, setEditingReview] = useState<Review | null>(null)

  const handleSort = (field: keyof Review) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc")
    } else {
      setSortField(field)
      setSortDirection("asc")
    }
  }

  const SortIcon = ({ field }: { field: keyof Review }) => {
    if (sortField !== field) return <ArrowUpDown className="h-4 w-4 ml-1" />
    return sortDirection === "asc" ? (
      <ArrowUp className="h-4 w-4 ml-1" />
    ) : (
      <ArrowDown className="h-4 w-4 ml-1" />
    )
  }

  const sortedReviews = useMemo(() => {
    if (!sortField) return allReviews

    const sorted = [...allReviews]
    sorted.sort((a, b) => {
      const aVal = (a as any)[sortField]
      const bVal = (b as any)[sortField]

      if (aVal === null || aVal === undefined) return 1
      if (bVal === null || bVal === undefined) return -1

      if (typeof aVal === "string" && typeof bVal === "string") {
        // Handle date strings
        if (
          sortField.toString().includes("date") ||
          sortField.toString().includes("created_at")
        ) {
          const aDate = new Date(aVal).getTime()
          const bDate = new Date(bVal).getTime()
          return sortDirection === "asc" ? aDate - bDate : bDate - aDate
        }
        return sortDirection === "asc"
          ? aVal.localeCompare(bVal)
          : bVal.localeCompare(aVal)
      }

      if (typeof aVal === "number" && typeof bVal === "number") {
        return sortDirection === "asc" ? aVal - bVal : bVal - aVal
      }

      return 0
    })
    return sorted
  }, [allReviews, sortField, sortDirection])

  // Paginate sorted reviews
  const totalPages = Math.ceil(sortedReviews.length / ITEMS_PER_PAGE)
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE
  const endIndex = startIndex + ITEMS_PER_PAGE
  const paginatedReviews = sortedReviews.slice(startIndex, endIndex)

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1)
  }, [searchQuery, ratingFilter, statusFilter, sourceFilter])

  useEffect(() => {
    loadReviews()
  }, [])

  const loadReviews = async () => {
    try {
      setLoading(true)
      
      const supabase = createClient()
      
      // Load all reviews first, then filter client-side
      const { data, error } = await supabase
        .from('reviews')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) throw error

      if (isDemo) {
        const mockData = generateMockData()
        const mockReviews = Array.from({ length: 8 }, (_, i) => ({
          id: `demo-review-${i + 1}`,
          guest_name: ['John Smith', 'Sarah Johnson', 'Michael Williams', 'Priya Patel', 'Raj Kumar', 'Emma Davis', 'David Brown', 'Lisa Anderson'][i],
          guest_email: `reviewer${i + 1}@example.com`,
          rating: Math.floor(Math.random() * 3) + 3, // 3-5 stars
          body: ['Great stay!', 'Excellent service', 'Very comfortable', 'Amazing experience', 'Highly recommended', 'Wonderful hotel', 'Perfect location', 'Will come again'][i],
          room_type_id: `demo-room-type-${Math.floor(Math.random() * 3) + 1}`,
          source: ['website', 'google', 'manual'][Math.floor(Math.random() * 3)] as 'website' | 'google' | 'manual',
          status: ['visible', 'visible', 'visible', 'hidden'][Math.floor(Math.random() * 4)] as 'visible' | 'hidden',
          is_featured: i < 2,
          created_at: new Date(Date.now() - Math.random() * 90 * 24 * 60 * 60 * 1000).toISOString(),
          updated_at: new Date().toISOString(),
        }))
        setAllReviews(mockReviews as Review[])
        setLoading(false)
        return
      }

      setAllReviews(data || [])
      
      // Reset to page 1 if current page is out of bounds
      if (currentPage > 1 && (data?.length || 0) <= (currentPage - 1) * ITEMS_PER_PAGE) {
        setCurrentPage(1)
      }
    } catch (error) {
      logError('REVIEWS_LOAD_ERROR', error, { function: 'loadReviews' })
      if (!isDemo) {
        setAllReviews([])
        toast({
          title: "Error",
          description: "Failed to load reviews. Please refresh the page.",
          variant: "destructive",
        })
      }
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      loadReviews()
    }, 300)
    return () => clearTimeout(timeoutId)
  }, [searchQuery, ratingFilter, statusFilter, sourceFilter])

  const handleArchive = async (reviewId: string, archive: boolean) => {
    try {
      const supabase = createClient()
      const { error } = await supabase
        .from('reviews')
        .update({
          status: archive ? 'archived' : 'visible',
          updated_at: new Date().toISOString(),
        })
        .eq('id', reviewId)

      if (error) throw error
      loadReviews()
      toast({
        title: "Success",
        description: archive ? "Review archived." : "Review restored.",
      })
    } catch (error) {
      logError('REVIEW_ARCHIVE_ERROR', error, { function: 'handleArchive', reviewId })
      toast({
        title: "Error",
        description: "Failed to update review. Please try again.",
        variant: "destructive",
      })
    }
  }

  const renderStars = (rating: number) => {
    return Array.from({ length: 5 }).map((_, i) => (
      <Star
        key={i}
        className={`h-4 w-4 ${
          i < rating
            ? 'fill-yellow-400 text-yellow-400'
            : 'text-gray-300'
        }`}
      />
    ))
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Reviews</h1>
          <p className="text-muted-foreground">
            Manage guest reviews and testimonials
          </p>
        </div>
        <Button onClick={() => setAddingReview(true)}>
          <Plus className="mr-2 h-4 w-4" />
          Add Review
        </Button>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
            <div className="flex flex-col md:flex-row gap-2 flex-1">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search reviews..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9"
                />
              </div>
              <Select value={ratingFilter} onValueChange={setRatingFilter}>
                <SelectTrigger className="w-full md:w-[150px]">
                  <SelectValue placeholder="Rating" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Ratings</SelectItem>
                  <SelectItem value="5">5 Stars</SelectItem>
                  <SelectItem value="4">4 Stars</SelectItem>
                  <SelectItem value="3">3 Stars</SelectItem>
                  <SelectItem value="2">2 Stars</SelectItem>
                  <SelectItem value="1">1 Star</SelectItem>
                </SelectContent>
              </Select>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-full md:w-[150px]">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="visible">Visible</SelectItem>
                  <SelectItem value="hidden">Hidden</SelectItem>
                  <SelectItem value="archived">Archived</SelectItem>
                </SelectContent>
              </Select>
              <Select value={sourceFilter} onValueChange={setSourceFilter}>
                <SelectTrigger className="w-full md:w-[150px]">
                  <SelectValue placeholder="Source" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Sources</SelectItem>
                  <SelectItem value="website">Website</SelectItem>
                  <SelectItem value="google">Google</SelectItem>
                  <SelectItem value="manual">Manual</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8 text-muted-foreground">
              Loading reviews...
            </div>
          ) : sortedReviews.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No reviews found. {searchQuery && "Try adjusting your search."}
            </div>
          ) : (
            <>
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>
                      <button
                        onClick={() => handleSort("guest_name" as keyof Review)}
                        className="flex items-center hover:text-foreground"
                      >
                        Guest
                        <SortIcon field={"guest_name" as keyof Review} />
                      </button>
                    </TableHead>
                    <TableHead>
                      <button
                        onClick={() => handleSort("rating" as keyof Review)}
                        className="flex items-center hover:text-foreground"
                      >
                        Rating
                        <SortIcon field={"rating" as keyof Review} />
                      </button>
                    </TableHead>
                    <TableHead>Review</TableHead>
                    <TableHead>Room Type</TableHead>
                    <TableHead>Source</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>
                      <button
                        onClick={() => handleSort("created_at" as keyof Review)}
                        className="flex items-center hover:text-foreground"
                      >
                        Date
                        <SortIcon field={"created_at" as keyof Review} />
                      </button>
                    </TableHead>
                    <TableHead className="w-[100px]">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedReviews.map((review) => (
                    <TableRow key={review.id}>
                      <TableCell>
                        <div className="font-medium">{review.guest_name}</div>
                        {review.guest_email && (
                          <div className="text-xs text-muted-foreground">{review.guest_email}</div>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          {renderStars(review.rating)}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="max-w-[300px] truncate text-sm">
                          {review.body}
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="text-sm">{review.room_type?.name || 'N/A'}</span>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{review.source}</Badge>
                      </TableCell>
                      <TableCell>
                        <Badge
                          className={
                            review.status === 'visible'
                              ? 'bg-green-500 text-white dark:bg-green-600'
                              : review.status === 'archived'
                              ? 'bg-gray-500 text-white dark:bg-gray-600'
                              : 'bg-yellow-500 text-white dark:bg-yellow-600'
                          }
                        >
                          {review.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <span className="text-sm">
                          {format(new Date(review.created_at), 'MMM dd, yyyy')}
                        </span>
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => setEditingReview(review)}>
                              <Edit className="mr-2 h-4 w-4" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => handleArchive(review.id, review.status !== 'archived')}
                            >
                              <Archive className="mr-2 h-4 w-4" />
                              {review.status === 'archived' ? 'Restore' : 'Archive'}
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            {totalPages > 1 && (
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={setCurrentPage}
                itemsPerPage={ITEMS_PER_PAGE}
                totalItems={sortedReviews.length}
              />
            )}
          </>
          )}
        </CardContent>
      </Card>

      {addingReview && (
        <AddReviewDialog
          open={addingReview}
          onOpenChange={setAddingReview}
          onSuccess={() => {
            setAddingReview(false)
            loadReviews()
            toast({
              title: "Success",
              description: "Review added successfully.",
            })
          }}
        />
      )}

      {editingReview && (
        <EditReviewDialog
          review={editingReview}
          open={!!editingReview}
          onOpenChange={(open) => !open && setEditingReview(null)}
          onSuccess={() => {
            setEditingReview(null)
            loadReviews()
            toast({
              title: "Success",
              description: "Review updated successfully.",
            })
          }}
        />
      )}
    </div>
  )
}
