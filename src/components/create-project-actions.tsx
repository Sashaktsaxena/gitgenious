"use client";

import Link from "next/link";
import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export function CreateProjectActions() {
  const { pending } = useFormStatus();

  return (
    <div className="flex items-center gap-3">
      <Button type="submit" className="btn-shine" disabled={pending}>
        {pending ? (
          <span className="flex items-center gap-2">
            <Loader2 className="h-4 w-4 animate-spin" />
            Creating Project...
          </span>
        ) : (
          "Create Project"
        )}
      </Button>
      <Button asChild variant="outline" className="hover-rise" disabled={pending}>
        <Link href="/">Cancel</Link>
      </Button>
    </div>
  );
}
