import { Tooltip as T } from "radix-ui";
import type * as React from "react";
import { cn } from "@/lib/utils";

const TooltipProvider = ({ delayDuration = 300, ...p }: React.ComponentProps<typeof T.Provider>) => <T.Provider delayDuration={delayDuration} {...p} />;

function Tip({ label, children, side = "top", shortcut }: { label: string; children: React.ReactNode; side?: "top" | "bottom" | "left" | "right"; shortcut?: string }) {
  return (
    <T.Root>
      <T.Trigger asChild>{children}</T.Trigger>
      <T.Portal>
        <T.Content
          side={side}
          sideOffset={8}
          className={cn(
            "z-[100] flex items-center gap-2 rounded-lg bg-foreground px-2.5 py-1.5 text-xs font-medium text-background shadow-lg",
            "animate-in fade-in-0 zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95",
          )}
        >
          {label}
          {shortcut && <kbd className="rounded bg-background/20 px-1 font-sans text-[10px]">{shortcut}</kbd>}
        </T.Content>
      </T.Portal>
    </T.Root>
  );
}
export { Tip, TooltipProvider };
