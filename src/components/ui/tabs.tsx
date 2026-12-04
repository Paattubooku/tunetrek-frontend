import { Tabs as TabsPrimitive } from "radix-ui";
import type * as React from "react";
import { cn } from "@/lib/utils";

const Tabs = TabsPrimitive.Root;
function TabsList({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.List>) {
  return <TabsPrimitive.List className={cn("inline-flex max-w-full items-center gap-2 overflow-x-auto px-0.5 py-1.5 scrollbar-none", className)} {...props} />;
}
function TabsTrigger({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.Trigger>) {
  return (
    <TabsPrimitive.Trigger
      className={cn(
        "inline-flex items-center gap-2 rounded-full border border-glass-line px-5 py-2 text-sm font-semibold whitespace-nowrap text-foreground/75 transition-all hover:text-foreground [&_svg]:size-4",
        "data-[state=active]:bg-brand data-[state=active]:shadow-glow data-[state=active]:border-transparent data-[state=active]:text-white focus-visible:ring-[3px] focus-visible:ring-ring/50 outline-none",
        className,
      )}
      {...props}
    />
  );
}
const TabsContent = ({ className, ...p }: React.ComponentProps<typeof TabsPrimitive.Content>) => <TabsPrimitive.Content className={cn("outline-none", className)} {...p} />;
export { Tabs, TabsContent, TabsList, TabsTrigger };
