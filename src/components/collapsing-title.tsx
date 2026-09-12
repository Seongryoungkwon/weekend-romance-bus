import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export function CollapsingTitle({
  children,
  className,
}: {
  children: string;
  className?: string;
}) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    const title = titleRef.current;
    if (!title) return;

    const observer = new IntersectionObserver(
      ([entry]) => setCollapsed(!entry?.isIntersecting),
      { threshold: 0 },
    );
    observer.observe(title);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <h1 ref={titleRef} className={cn("text-3xl font-bold", className)}>
        {children}
      </h1>
      <div
        aria-hidden="true"
        className={cn(
          "collapsing-title-bar glass-surface pointer-events-none fixed inset-x-0 top-0 z-40 flex h-[calc(3.25rem+env(safe-area-inset-top))] items-end justify-center border border-x-0 border-t-0 px-4 pb-3 md:hidden",
          "origin-top transition-[opacity,transform] duration-200 motion-reduce:transition-none",
          collapsed ? "translate-y-0 scale-100 opacity-100" : "-translate-y-2 scale-[0.98] opacity-0",
        )}
      >
        <span className="font-display text-base font-bold">{children}</span>
      </div>
    </>
  );
}