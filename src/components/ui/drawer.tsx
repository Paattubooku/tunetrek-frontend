import type * as React from "react";
import { Drawer as D } from "vaul";
import { cn } from "@/lib/utils";

const Drawer = (p: React.ComponentProps<typeof D.Root>) => <D.Root {...p} />;
const DrawerTitle = D.Title;
const DrawerDescription = D.Description;

function DrawerContent({ className, children, ...props }: React.ComponentProps<typeof D.Content>) {
  return (
    <D.Portal>
      <D.Overlay className="fixed inset-0 z-[90] bg-black/60 backdrop-blur-sm" />
      <D.Content
        className={cn("fixed inset-x-0 bottom-0 z-[90] mt-24 flex max-h-[85dvh] flex-col rounded-t-3xl border-t bg-popover outline-none", className)}
        {...props}
      >
        <div className="mx-auto mt-3 h-1.5 w-12 shrink-0 rounded-full bg-muted-foreground/30" />
        {children}
      </D.Content>
    </D.Portal>
  );
}
export { Drawer, DrawerContent, DrawerDescription, DrawerTitle };
