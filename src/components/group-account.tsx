import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useIsMobile } from "@/hooks/use-mobile";

// The desktop navigation is hidden on mobile. Move the same control so there
// is only one login or account button and one source of authentication state.
export function GroupAccount({ children }: { children: ReactNode }) {
  const mobile = useIsMobile();
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  useEffect(() => {
    setSlot(document.getElementById("group-account-slot"));
  }, []);
  return !mobile && slot ? createPortal(children, slot) : children;
}
