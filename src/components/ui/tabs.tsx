import { Tabs as TabsPrimitive } from "radix-ui";
import type * as React from "react";
import { cn } from "@/lib/utils";

const Tabs = TabsPrimitive.Root;
function TabsList({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.List>) {
  return <TabsPrimitive.List className={cn("inline-flex max-w-full items-center gap-1.5 overflow-x-auto scrollbar-none", className)} {...props} />;
}
function TabsTrigger({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.Trigger>) {
  return (
    <TabsPrimitive.Trigger
      className={cn(
        "rounded-full border border-border px-4 py-1.5 text-sm font-medium whitespace-nowrap text-muted-foreground transition-all hover:text-foreground",
        "data-[state=active]:border-transparent data-[state=active]:bg-foreground data-[state=active]:text-background focus-visible:ring-[3px] focus-visible:ring-ring/50 outline-none",
        className,
      )}
      {...props}
    />
  );
}
const TabsContent = ({ className, ...p }: React.ComponentProps<typeof TabsPrimitive.Content>) => <TabsPrimitive.Content className={cn("outline-none", className)} {...p} />;
export { Tabs, TabsContent, TabsList, TabsTrigger };
