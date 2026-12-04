import type * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Rounded glass field. Focus lights the edge violet with a soft glow. Pass `icon` to show a
 * leading icon (the field pads itself for it).
 */
function Input({ className, type, icon, ...props }: React.ComponentProps<"input"> & { icon?: React.ReactNode }) {
  const field = (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "flex h-12 w-full min-w-0 rounded-2xl border border-glass-line bg-[var(--glass)] px-4 text-sm backdrop-blur-md transition-[color,box-shadow,border] outline-none placeholder:text-muted-foreground",
        "focus-visible:border-primary focus-visible:shadow-[0_0_0_3px_color-mix(in_oklab,var(--primary)_22%,transparent),0_8px_28px_-10px_var(--glow)] aria-invalid:border-destructive aria-invalid:shadow-none disabled:opacity-50",
        icon != null && "pl-11",
        className,
      )}
      {...props}
    />
  );
  if (icon == null) return field;
  return (
    <div className="group/input relative w-full">
      <span aria-hidden className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-muted-foreground transition-colors group-focus-within/input:text-primary [&_svg]:size-[1.1rem]">
        {icon}
      </span>
      {field}
    </div>
  );
}
export { Input };
