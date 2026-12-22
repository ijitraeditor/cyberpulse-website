"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import type { Keynote } from "@/db/schema";
import { KeynoteForm } from "./KeynoteForm";

export function EditKeynote({ keynote }: { keynote: Keynote }) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="outline" size="sm" aria-label={`Edit ${keynote.name}`} />}>
        Edit
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogTitle>Edit speaker</DialogTitle>
        <KeynoteForm keynote={keynote} onSaved={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}
