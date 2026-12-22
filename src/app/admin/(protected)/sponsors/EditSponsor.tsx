"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import type { Sponsor } from "@/db/schema";
import { SponsorForm } from "./SponsorForm";

export function EditSponsor({ sponsor }: { sponsor: Sponsor }) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="outline" size="sm" aria-label={`Edit ${sponsor.name}`} />}>
        Edit
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogTitle>Edit sponsor</DialogTitle>
        <SponsorForm sponsor={sponsor} onSaved={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}
