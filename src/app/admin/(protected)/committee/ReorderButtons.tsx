"use client";

import { ChevronDownIcon, ChevronUpIcon } from "lucide-react";
import { useEffect, useRef, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { CommitteeGroup } from "@/lib/committee";
import { reorderMembers } from "./actions";

/** Moves the member at `index` of `ids` one place up or down. */
export function ReorderButtons({
  group,
  ids,
  index,
  name,
}: {
  group: CommitteeGroup;
  ids: number[];
  index: number;
  name: string;
}) {
  const [pending, startTransition] = useTransition();
  const moved = useRef<HTMLElement | null>(null);

  // Reordering the rows can move this one in the DOM, which drops focus.
  useEffect(() => {
    moved.current?.focus();
    moved.current = null;
  }, [index]);

  function move(step: -1 | 1, button: HTMLElement) {
    const next = [...ids];
    [next[index], next[index + step]] = [next[index + step], next[index]];
    moved.current = button;
    startTransition(async () => {
      try {
        const result = await reorderMembers(group, next);
        if (result.ok) toast.success(`Moved ${name} ${step < 0 ? "up" : "down"}`);
        else toast.error(Object.values(result.errors).flat().join(" "));
      } catch {
        toast.error("Move failed. Reload the page and try again.");
      }
    });
  }

  const button = (step: -1 | 1, atEnd: boolean) => (
    <Button
      variant="outline"
      size="icon-sm"
      aria-label={`Move ${name} ${step < 0 ? "up" : "down"}`}
      // Stays focusable when disabled, so keyboard users are not thrown out of the list.
      disabled={atEnd || pending}
      focusableWhenDisabled
      className="aria-disabled:opacity-50"
      onClick={(e) => move(step, e.currentTarget)}
    >
      {step < 0 ? <ChevronUpIcon aria-hidden /> : <ChevronDownIcon aria-hidden />}
    </Button>
  );

  return (
    <>
      {button(-1, index === 0)}
      {button(1, index === ids.length - 1)}
    </>
  );
}
