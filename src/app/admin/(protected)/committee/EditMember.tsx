"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import type { CommitteeMember } from "@/db/schema";
import { MemberForm } from "./MemberForm";

export function EditMember({ member }: { member: CommitteeMember }) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="outline" size="sm" aria-label={`Edit ${member.name}`} />}>
        Edit
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogTitle>Edit member</DialogTitle>
        <MemberForm member={member} onSaved={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}
