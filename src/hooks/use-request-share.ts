"use client";

import { useState } from "react";
import { toast } from "sonner";
import { shareRequest, type ShareableRequest } from "@/lib/share";

/**
 * Shared client-side share action with native-sheet / clipboard fallback and
 * privacy-preserving toast feedback. Only one share can be in flight at once.
 */
export function useRequestShare() {
  const [sharingId, setSharingId] = useState<string | null>(null);

  async function share(request: ShareableRequest) {
    if (sharingId) return;
    setSharingId(request.id);
    try {
      const outcome = await shareRequest(request);
      if (outcome === "copied") {
        toast.success("Share link copied", {
          description:
            "Only the blood group, district, date and public link are included.",
        });
      } else if (outcome === "failed") {
        toast.error("Couldn't share this request", {
          description:
            "Your browser blocked sharing and clipboard access. Please try again.",
        });
      }
    } finally {
      setSharingId(null);
    }
  }

  return { share, sharingId };
}
