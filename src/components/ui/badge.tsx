import { cn } from "@/lib/utils";
function Badge({ className, ...p }: React.ComponentProps<"span">) {
  return <span className={cn("inline-flex items-center gap-1 rounded-md bg-foreground/10 px-1.5 py-0.5 text-[10px] font-bold tracking-wide uppercase", className)} {...p} />;
}
export { Badge };
