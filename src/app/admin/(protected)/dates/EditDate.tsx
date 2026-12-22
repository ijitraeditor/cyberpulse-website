"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { DateForm, type DateValues } from "./DateForm";

export function EditDate({ date }: { date: DateValues }) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="outline" size="sm" aria-label={`Edit ${date.label}`} />}>
        Edit
      </DialogTrigger>
      <DialogContent>
        <DialogTitle>Edit date</DialogTitle>
        <DateForm date={date} onSaved={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}
