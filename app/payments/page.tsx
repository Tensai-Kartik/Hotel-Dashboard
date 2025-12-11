"use client"

import React, { useState, useEffect, useMemo } from "react"
import { createClient } from "@/lib/supabase/client"
import { logError } from "@/lib/utils"
import { useToast } from "@/hooks/use-toast"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { AddPaymentDialog } from "@/components/payments/add-payment-dialog"
import { EditPaymentDialog } from "@/components/payments/edit-payment-dialog"
import { DeletePaymentDialog } from "@/components/payments/delete-payment-dialog"
import { Plus, Search, Filter, ArrowUpDown, ArrowUp, ArrowDown } from "lucide-react"
import { format } from "date-fns"
import type { Payment } from "@/types"
import { formatCurrency } from "@/lib/pricing"
import { isDemoMode, generateMockData } from "@/lib/demo-mode"
import { useRealtime } from "@/lib/use-realtime"
import { Pagination } from "@/components/ui/pagination"
import { useUserDemo } from "@/hooks/use-user-demo"

const ITEMS_PER_PAGE = 6

export default function PaymentsPage() {
  const { toast } = useToast()
  const { isDemo } = useUserDemo()
  const [allPayments, setAllPayments] = useState<Payment[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [dateFilter, setDateFilter] = useState("")
  const [methodFilter, setMethodFilter] = useState<string>("all")
  const [sortField, setSortField] = useState<keyof Payment | "">("")
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc")
  const [currentPage, setCurrentPage] = useState(1)
  const [addingPayment, setAddingPayment] = useState(false)
  const [editingPayment, setEditingPayment] = useState<Payment | null>(null)
  const [deletingPayment, setDeletingPayment] = useState<Payment | null>(null)

  useEffect(() => {
    loadPayments()
  }, [dateFilter, methodFilter])

  const loadPayments = async () => {
    try {
      setLoading(true)

      const supabase = createClient()
      
      let query = supabase
        .from('payments')
        .select(`
          *,
          booking:bookings(
            id,
            checkin,
            checkout,
            guest:guests(first_name, last_name, email, phone)
          ),
          guest:guests(first_name, last_name, email, phone)
        `)
        .order('payment_date', { ascending: false })

      if (dateFilter) {
        const filterDate = new Date(dateFilter)
        const nextDay = new Date(filterDate)
        nextDay.setDate(nextDay.getDate() + 1)
        query = query
          .gte('payment_date', filterDate.toISOString())
          .lt('payment_date', nextDay.toISOString())
      }

      if (methodFilter !== "all") {
        query = query.eq('payment_method', methodFilter)
      }

      const { data, error } = await query

      if (error) throw error

      // Filter by search query
      let filteredPayments = (data || []) as Payment[]
      if (searchQuery) {
        const searchLower = searchQuery.toLowerCase()
        filteredPayments = filteredPayments.filter((payment: any) => {
          const guest = payment.guest
          const booking = payment.booking
          return (
            guest?.first_name?.toLowerCase().includes(searchLower) ||
            guest?.last_name?.toLowerCase().includes(searchLower) ||
            guest?.email?.toLowerCase().includes(searchLower) ||
            guest?.phone?.toLowerCase().includes(searchLower) ||
            payment.reference_number?.toLowerCase().includes(searchLower) ||
            payment.amount.toString().includes(searchQuery)
          )
        })
      }

      if (isDemo) {
        const mockData = generateMockData()
        let mockPayments = mockData.payments as Payment[]
        
        // Apply filters to mock data
        if (methodFilter !== "all") {
          mockPayments = mockPayments.filter(p => p.payment_method === methodFilter)
        }
        
        if (searchQuery) {
          const searchLower = searchQuery.toLowerCase()
          mockPayments = mockPayments.filter(p => 
            p.reference_number?.toLowerCase().includes(searchLower) ||
            p.amount.toString().includes(searchQuery)
          )
        }
        
        setAllPayments(mockPayments)
        setLoading(false)
        return
      }

      setAllPayments(filteredPayments)
      
      // Reset to page 1 if current page is out of bounds
      if (currentPage > 1 && filteredPayments.length <= (currentPage - 1) * ITEMS_PER_PAGE) {
        setCurrentPage(1)
      }
    } catch (error) {
      logError('PAYMENTS_LOAD_ERROR', error, { function: 'loadPayments' })
      if (!isDemo) {
        setAllPayments([])
        toast({
          title: "Error",
          description: "Failed to load payments. Please refresh the page.",
          variant: "destructive",
        })
      }
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (!loading) {
        loadPayments()
      }
    }, 300)
    return () => clearTimeout(timeoutId)
  }, [searchQuery])

  // Apply sorting when sort field/direction changes
  const sortedPayments = useMemo(() => {
    if (!sortField) return allPayments
    
    const sorted = [...allPayments]
    sorted.sort((a, b) => {
      const aVal = (a as any)[sortField]
      const bVal = (b as any)[sortField]
      
      if (aVal === null || aVal === undefined) return 1
      if (bVal === null || bVal === undefined) return -1
      
      if (typeof aVal === 'string' && typeof bVal === 'string') {
        return sortDirection === 'asc' 
          ? aVal.localeCompare(bVal)
          : bVal.localeCompare(aVal)
      }
      
      if (typeof aVal === 'number' && typeof bVal === 'number') {
        return sortDirection === 'asc' ? aVal - bVal : bVal - aVal
      }
      
      if (sortField === 'payment_date') {
        const aDate = new Date(aVal).getTime()
        const bDate = new Date(bVal).getTime()
        return sortDirection === 'asc' ? aDate - bDate : bDate - aDate
      }
      
      return 0
    })
    return sorted
  }, [allPayments, sortField, sortDirection])

  // Paginate sorted payments
  const totalPages = Math.ceil(sortedPayments.length / ITEMS_PER_PAGE)
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE
  const endIndex = startIndex + ITEMS_PER_PAGE
  const paginatedPayments = sortedPayments.slice(startIndex, endIndex)

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1)
  }, [searchQuery, dateFilter, methodFilter])

  const getMethodBadgeColor = (method: string) => {
    const colors: Record<string, string> = {
      cash: 'bg-green-500',
      upi: 'bg-blue-500',
      card: 'bg-purple-500',
      bank_transfer: 'bg-indigo-500',
      other: 'bg-gray-500',
    }
    return colors[method] || 'bg-gray-500'
  }

  const totalAmount = sortedPayments.reduce((sum, p) => sum + p.amount, 0)

  const handleSort = (field: keyof Payment) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc')
    } else {
      setSortField(field)
      setSortDirection('asc')
    }
  }

  const SortIcon = ({ field }: { field: keyof Payment }) => {
    if (sortField !== field) return <ArrowUpDown className="h-4 w-4 ml-1" />
    return sortDirection === 'asc' 
      ? <ArrowUp className="h-4 w-4 ml-1" />
      : <ArrowDown className="h-4 w-4 ml-1" />
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Payments</h1>
          <p className="text-muted-foreground">
            Manage all payment transactions
          </p>
        </div>
        <Button onClick={() => setAddingPayment(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Add Payment
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Payments</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{allPayments.length}</div>
            <p className="text-xs text-muted-foreground">
              All time transactions
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Amount</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(totalAmount)}</div>
            <p className="text-xs text-muted-foreground">
              Sum of all payments
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">This Month</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatCurrency(
                allPayments
                  .filter(p => {
                    const paymentDate = new Date(p.payment_date)
                    const now = new Date()
                    return paymentDate.getMonth() === now.getMonth() &&
                           paymentDate.getFullYear() === now.getFullYear()
                  })
                  .reduce((sum, p) => sum + p.amount, 0)
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              Current month revenue
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle>Filters</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search by guest, reference..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>
            <Input
              type="date"
              placeholder="Filter by date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
            />
            <select
              value={methodFilter}
              onChange={(e) => setMethodFilter(e.target.value)}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <option value="all">All Methods</option>
              <option value="cash">Cash</option>
              <option value="upi">UPI</option>
              <option value="card">Card</option>
              <option value="bank_transfer">Bank Transfer</option>
              <option value="other">Other</option>
            </select>
          </div>
        </CardContent>
      </Card>

      {/* Payments Table */}
      <Card>
        <CardHeader>
          <CardTitle>All Payments</CardTitle>
          <CardDescription>
            Complete list of payment transactions
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8 text-muted-foreground">
              Loading payments...
            </div>
          ) : sortedPayments.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No payments found
            </div>
          ) : (
            <>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>
                      <button 
                        onClick={() => handleSort('payment_date')} 
                        className="flex items-center hover:text-foreground"
                      >
                        Date
                        <SortIcon field="payment_date" />
                      </button>
                    </TableHead>
                    <TableHead>Guest</TableHead>
                    <TableHead>Booking</TableHead>
                    <TableHead>
                      <button 
                        onClick={() => handleSort('amount')} 
                        className="flex items-center hover:text-foreground"
                      >
                        Amount
                        <SortIcon field="amount" />
                      </button>
                    </TableHead>
                    <TableHead>Method</TableHead>
                    <TableHead>Reference</TableHead>
                    <TableHead>Notes</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedPayments.map((payment) => {
                    const guest = (payment as any).guest
                    const booking = (payment as any).booking
                    const guestName = guest 
                      ? `${guest.first_name || ''} ${guest.last_name || ''}`.trim()
                      : 'Unknown Guest'
                    
                    return (
                      <TableRow key={payment.id}>
                        <TableCell>
                          {format(new Date(payment.payment_date), 'MMM dd, yyyy')}
                          <div className="text-xs text-muted-foreground">
                            {format(new Date(payment.payment_date), 'hh:mm a')}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="font-medium">{guestName}</div>
                          {guest?.phone && (
                            <div className="text-xs text-muted-foreground">{guest.phone}</div>
                          )}
                        </TableCell>
                        <TableCell>
                          {booking ? (
                            <div>
                              <div className="text-sm">
                                {format(new Date(booking.checkin), 'MMM dd')} - {format(new Date(booking.checkout), 'MMM dd')}
                              </div>
                            </div>
                          ) : (
                            <span className="text-muted-foreground">-</span>
                          )}
                        </TableCell>
                        <TableCell className="font-semibold">
                          {formatCurrency(payment.amount)}
                        </TableCell>
                        <TableCell>
                          <Badge className={getMethodBadgeColor(payment.payment_method)}>
                            {payment.payment_method.toUpperCase()}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {payment.reference_number || '-'}
                        </TableCell>
                        <TableCell className="max-w-[200px] truncate text-sm text-muted-foreground">
                          {payment.notes || '-'}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setEditingPayment(payment)}
                            >
                              Edit
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setDeletingPayment(payment)}
                              className="text-destructive hover:text-destructive"
                            >
                              Delete
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
            {totalPages > 1 && (
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={setCurrentPage}
                itemsPerPage={ITEMS_PER_PAGE}
                totalItems={sortedPayments.length}
              />
            )}
          </>
          )}
        </CardContent>
      </Card>

      {/* Dialogs */}
      {addingPayment && (
        <AddPaymentDialog
          open={addingPayment}
          onOpenChange={setAddingPayment}
          onSuccess={loadPayments}
        />
      )}

      {editingPayment && (
        <EditPaymentDialog
          payment={editingPayment}
          open={!!editingPayment}
          onOpenChange={(open) => !open && setEditingPayment(null)}
          onSuccess={loadPayments}
        />
      )}

      {deletingPayment && (
        <DeletePaymentDialog
          payment={deletingPayment}
          open={!!deletingPayment}
          onOpenChange={(open) => !open && setDeletingPayment(null)}
          onSuccess={loadPayments}
        />
      )}
    </div>
  )
}

