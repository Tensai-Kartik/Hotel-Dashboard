"use client"

import { useState, useEffect } from "react"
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
import { MoreHorizontal, Plus, Search, Star, Edit, Archive } from "lucide-react"
import { AddReviewDialog } from "@/components/reviews/add-review-dialog"
import { EditReviewDialog } from "@/components/reviews/edit-review-dialog"
import type { Review } from "@/types"
import { format } from "date-fns"
import { isDemoMode, generateMockData } from "@/lib/demo-mode"

export default function ReviewsPage() {
  const { toast } = useToast()
  const [reviews, setReviews] = useState<Review[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [ratingFilter, setRatingFilter] = useState<string>("all")
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [sourceFilter, setSourceFilter] = useState<string>("all")
  const [addingReview, setAddingReview] = useState(false)
  const [editingReview, setEditingReview] = useState<Review | null>(null)

  useEffect(() => {
    loadReviews()
  }, [])

  const loadReviews = async () => {
    try {
      setLoading(true)
      
      if (isDemoMode()) {
        const mockData = generateMockData()
        // Generate mock reviews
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
        setReviews(mockReviews as Review[])
        setLoading(false)
        return
      }
      
      const supabase = createClient()
      
      let query = supabase
        .from('reviews')
        .select('*')
        .order('created_at', { ascending: false })

      if (ratingFilter !== "all") {
        query = query.eq('rating', parseInt(ratingFilter))
      }

      if (statusFilter !== "all") {
        query = query.eq('status', statusFilter)
      }

      if (sourceFilter !== "all") {
        query = query.eq('source', sourceFilter)
      }

      if (searchQuery) {
        query = query.or(`guest_name.ilike.%${searchQuery}%,body.ilike.%${searchQuery}%`)
      }

      const { data, error } = await query

      if (error) throw error
      setReviews(data || [])
    } catch (error) {
      logError('REVIEWS_LOAD_ERROR', error, { function: 'loadReviews' })
      toast({
        title: "Error",
        description: "Failed to load reviews. Please refresh the page.",
        variant: "destructive",
      })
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
          <div className="flex flex-col gap-4">
            <div>
              <CardTitle>Reviews Management</CardTitle>
              <CardDescription>
                Guest reviews and ratings
              </CardDescription>
            </div>
            <div className="flex flex-col md:flex-row gap-2">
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
          ) : reviews.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No reviews found. {searchQuery && "Try adjusting your search."}
            </div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Guest</TableHead>
                    <TableHead>Rating</TableHead>
                    <TableHead>Review</TableHead>
                    <TableHead>Room Type</TableHead>
                    <TableHead>Source</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead className="w-[100px]">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {reviews.map((review) => (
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
                        <span className="text-sm">{review.room_type || 'N/A'}</span>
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
