import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export function CollapsingTitle({
  children,
  className,
}: {
  children: string;
  className?: string;
}) {
  const titleBarRef = useRef<HTMLDivElement>(null);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    const titleBar = titleBarRef.current;
    if (!titleBar) return;

    const collapseAt = titleBar.getBoundingClientRect().top + window.scrollY;
    const sync = () => setCollapsed(window.scrollY > collapseAt);

    sync();
    window.addEventListener("scroll", sync, { passive: true });
    return () => window.removeEventListener("scroll", sync);
  }, []);

  return (
    <div
      ref={titleBarRef}
      className={cn(
        "glass-surface sticky top-0 z-40 -mx-4 border border-x-0 border-t-0 px-4 md:static md:mx-0 md:border-0 md:bg-transparent md:px-0 md:backdrop-blur-none",
        "transition-[padding] duration-200 motion-reduce:transition-none",
        collapsed ? "py-3" : "py-5",
      )}
    >
      <h1
        className={cn(
          "origin-left font-bold transition-[font-size,transform] duration-200 motion-reduce:transition-none md:text-3xl",
          collapsed ? "scale-[0.98] text-lg md:scale-100" : "scale-100 text-3xl",
          className,
        )}
      >
        {children}
      </h1>
    </div>
  );
}