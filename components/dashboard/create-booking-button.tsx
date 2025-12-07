"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Plus } from "lucide-react"
import { CreateBookingDialog } from "./create-booking-dialog"

export function CreateBookingButton() {
  const [open, setOpen] = useState(false)

  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Plus className="mr-2 h-4 w-4" />
        Create Booking
      </Button>
      <CreateBookingDialog open={open} onOpenChange={setOpen} />
    </>
  )
}



