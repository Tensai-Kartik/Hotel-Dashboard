"use client"

import { useState, useEffect } from "react"
import { createClient } from "@/lib/supabase/client"
import { logError } from "@/lib/utils"
import { useToast } from "@/hooks/use-toast"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { MoreHorizontal, Plus, Edit, Trash2 } from "lucide-react"
import { AddRateDialog } from "@/components/rates/add-rate-dialog"
import { EditRateDialog } from "@/components/rates/edit-rate-dialog"
import { DeleteRateDialog } from "@/components/rates/delete-rate-dialog"
import type { Rate } from "@/types"
import { isDemoMode, generateMockData } from "@/lib/demo-mode"
import { useRealtime } from "@/lib/use-realtime"
import { Pagination } from "@/components/ui/pagination"
import { useUserDemo } from "@/hooks/use-user-demo"

const ITEMS_PER_PAGE = 6

export default function RatesPage() {
  const { toast } = useToast()
  const { isDemo } = useUserDemo()
  const [allRates, setAllRates] = useState<Rate[]>([])
  const [loading, setLoading] = useState(true)
  const [currentPage, setCurrentPage] = useState(1)
  const [addingRate, setAddingRate] = useState(false)
  const [editingRate, setEditingRate] = useState<Rate | null>(null)
  const [deletingRate, setDeletingRate] = useState<Rate | null>(null)

  // Paginate rates
  const totalPages = Math.ceil(allRates.length / ITEMS_PER_PAGE)
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE
  const endIndex = startIndex + ITEMS_PER_PAGE
  const paginatedRates = allRates.slice(startIndex, endIndex)

  useEffect(() => {
    loadRates()
  }, [])

  // Subscribe to real-time updates
  useRealtime({
    table: 'rates',
    onInsert: () => loadRates(),
    onUpdate: () => loadRates(),
    onDelete: () => loadRates(),
    enabled: !isDemoMode(),
  })

  const loadRates = async () => {
    try {
      setLoading(true)
      
      const supabase = createClient()
      
      const { data, error } = await supabase
        .from('rates')
        .select(`
          *,
          room_type:room_types(name)
        `)
        .order('created_at', { ascending: false })

      if (error) throw error

      if (isDemo) {
        const mockData = generateMockData()
        const mockRates = mockData.roomTypes.map((rt: any, i: number) => ({
          id: `demo-rate-${i + 1}`,
          name: `${rt.name} Rate`,
          rate_type: 'room' as const,
          room_type_id: rt.id,
          price: rt.base_price,
          currency: 'INR',
          is_active: true,
          description: `Standard rate for ${rt.name}`,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          room_type: rt,
        }))
        setAllRates(mockRates as Rate[])
        setLoading(false)
        return
      }

      setAllRates(data || [])
      
      // Reset to page 1 if current page is out of bounds
      if (currentPage > 1 && (data?.length || 0) <= (currentPage - 1) * ITEMS_PER_PAGE) {
        setCurrentPage(1)
      }
    } catch (error) {
      logError('RATES_LOAD_ERROR', error, { function: 'loadRates' })
      if (!isDemo) {
        setAllRates([])
        toast({
          title: "Error",
          description: "Failed to load rates. Please refresh the page.",
          variant: "destructive",
        })
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Rates</h1>
          <p className="text-muted-foreground">
            Manage room and service pricing
          </p>
        </div>
        <Button onClick={() => setAddingRate(true)}>
          <Plus className="mr-2 h-4 w-4" />
          Add Rate
        </Button>
      </div>

      <Card>
        <CardHeader>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8 text-muted-foreground">
              Loading rates...
            </div>
          ) : allRates.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No rates found. Add your first rate to get started.
            </div>
          ) : (
            <>
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Room Type</TableHead>
                    <TableHead>Price</TableHead>
                    <TableHead>Currency</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="w-[100px]">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedRates.map((rate) => (
                    <TableRow key={rate.id}>
                      <TableCell className="font-medium">{rate.name}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{rate.rate_type}</Badge>
                      </TableCell>
                      <TableCell>
                        <span className="text-sm">
                          {(rate.room_type as any)?.name || 'N/A'}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span className="font-medium">
                          {rate.currency} {rate.price.toLocaleString()}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span className="text-sm">{rate.currency}</span>
                      </TableCell>
                      <TableCell>
                        {rate.is_active ? (
                          <Badge className="bg-green-500 text-white dark:bg-green-600">Active</Badge>
                        ) : (
                          <Badge variant="secondary">Inactive</Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => setEditingRate(rate)}>
                              <Edit className="mr-2 h-4 w-4" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => setDeletingRate(rate)}
                              className="text-destructive"
                            >
                              <Trash2 className="mr-2 h-4 w-4" />
                              Delete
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
                totalItems={allRates.length}
              />
            )}
          </>
          )}
        </CardContent>
      </Card>

      {addingRate && (
        <AddRateDialog
          open={addingRate}
          onOpenChange={setAddingRate}
          onSuccess={() => {
            setAddingRate(false)
            loadRates()
            toast({
              title: "Success",
              description: "Rate added successfully.",
            })
          }}
        />
      )}

      {editingRate && (
        <EditRateDialog
          rate={editingRate}
          open={!!editingRate}
          onOpenChange={(open) => !open && setEditingRate(null)}
          onSuccess={() => {
            setEditingRate(null)
            loadRates()
            toast({
              title: "Success",
              description: "Rate updated successfully.",
            })
          }}
        />
      )}

      {deletingRate && (
        <DeleteRateDialog
          rate={deletingRate}
          open={!!deletingRate}
          onOpenChange={(open) => !open && setDeletingRate(null)}
          onSuccess={() => {
            setDeletingRate(null)
            loadRates()
            toast({
              title: "Success",
              description: "Rate deleted successfully.",
            })
          }}
        />
      )}
    </div>
  )
}
