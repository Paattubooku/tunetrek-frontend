import { motion } from "motion/react";
import { NavLink } from "react-router";
import { cn } from "@/lib/utils";
import { NAV } from "./nav";

export function MobileNav() {
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t bg-background/85 pb-[env(safe-area-inset-bottom)] backdrop-blur-2xl md:hidden">
      {NAV.map(({ to, label, icon: Icon, end }) => (
        <NavLink key={to} to={to} end={end} className="relative flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium">
          {({ isActive }) => (
            <>
              {isActive && <motion.span layoutId="mnav" className="absolute top-0 h-0.5 w-10 rounded-full bg-primary" />}
              <motion.span animate={{ scale: isActive ? 1.1 : 1 }} transition={{ type: "spring", stiffness: 500, damping: 25 }}>
                <Icon className={cn("size-6", isActive ? "text-foreground" : "text-muted-foreground")} />
              </motion.span>
              <span className={isActive ? "text-foreground" : "text-muted-foreground"}>{label}</span>
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
}
