import { Command as C } from "cmdk";
import { SearchIcon } from "lucide-react";
import type * as React from "react";
import { cn } from "@/lib/utils";

function Command({ className, ...props }: React.ComponentProps<typeof C>) {
  return <C className={cn("flex h-full w-full flex-col overflow-hidden rounded-2xl bg-popover text-popover-foreground", className)} {...props} />;
}
function CommandInput({ className, ...props }: React.ComponentProps<typeof C.Input>) {
  return (
    <div className="flex items-center gap-3 border-b px-4">
      <SearchIcon className="size-5 shrink-0 text-muted-foreground" />
      <C.Input className={cn("flex h-14 w-full bg-transparent text-base outline-none placeholder:text-muted-foreground", className)} {...props} />
    </div>
  );
}
const CommandList = ({ className, ...p }: React.ComponentProps<typeof C.List>) => <C.List className={cn("max-h-[60vh] overflow-y-auto overscroll-contain p-2", className)} {...p} />;
const CommandEmpty = (p: React.ComponentProps<typeof C.Empty>) => <C.Empty className="py-10 text-center text-sm text-muted-foreground" {...p} />;
const CommandGroup = ({ className, ...p }: React.ComponentProps<typeof C.Group>) => (
  <C.Group className={cn("[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-2 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:text-muted-foreground", className)} {...p} />
);
const CommandItem = ({ className, ...p }: React.ComponentProps<typeof C.Item>) => (
  <C.Item className={cn("flex cursor-pointer items-center gap-3 rounded-xl px-2 py-2 text-sm outline-none data-[selected=true]:bg-accent", className)} {...p} />
);
export { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList };
