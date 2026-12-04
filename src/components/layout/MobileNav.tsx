import { motion } from "motion/react";
import { NavLink } from "react-router";
import { cn } from "@/lib/utils";
import { NAV } from "./nav";

/** Floating glass tab bar: the active tab glows violet with a light bar above it. */
export function MobileNav() {
  return (
    <nav
      aria-label="Main"
      className="glass-strong edge-glow shadow-glow-lg fixed inset-x-3 bottom-[calc(0.6rem+env(safe-area-inset-bottom))] z-40 grid h-[4.25rem] grid-cols-4 rounded-[1.75rem] md:hidden"
    >
      {NAV.map(({ to, label, icon: Icon, end }) => (
        <NavLink key={to} to={to} end={end} className="relative flex flex-col items-center justify-center gap-1 text-[11px] font-medium">
          {({ isActive }) => (
            <>
              {isActive && (
                <motion.span
                  layoutId="mnav"
                  className="absolute top-0 h-[3px] w-12 rounded-full bg-primary shadow-[0_0_14px_2px_var(--glow)]"
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                />
              )}
              <motion.span animate={{ scale: isActive ? 1.08 : 1 }} transition={{ type: "spring", stiffness: 500, damping: 25 }}>
                <Icon
                  className={cn("size-6 transition-colors", isActive ? "text-primary drop-shadow-[0_0_8px_var(--glow)]" : "text-foreground/80")}
                  fill={isActive && to === "/" ? "currentColor" : "none"}
                  fillOpacity={0.35}
                />
              </motion.span>
              <span className={isActive ? "text-primary" : "text-foreground/80"}>{label}</span>
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
}
