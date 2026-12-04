import { EyeIcon, EyeOffIcon, LockIcon } from "lucide-react";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { strength } from "@/lib/password";
import { cn } from "@/lib/utils";

export function PasswordInput({ className, ...props }: React.ComponentProps<typeof Input>) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Input icon={<LockIcon />} {...props} type={show ? "text" : "password"} className={cn("pr-11", className)} />
      <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide password" : "Show password"} className="absolute top-1/2 right-3 -translate-y-1/2 rounded-md p-1 text-muted-foreground hover:text-foreground">
        {show ? <EyeOffIcon className="size-4" /> : <EyeIcon className="size-4" />}
      </button>
    </div>
  );
}

export function StrengthMeter({ password }: { password: string }) {
  const s = strength(password);
  const colors = ["bg-destructive", "bg-orange-500", "bg-amber-400", "bg-lime-500", "bg-emerald-500"];
  const labels = ["Too weak", "Weak", "Okay", "Good", "Strong"];
  if (!password) return null;
  return (
    <div className="flex items-center gap-2">
      <div className="flex flex-1 gap-1">
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className={`h-1 flex-1 rounded-full transition-colors ${i < s ? colors[s] : "bg-muted"}`} />
        ))}
      </div>
      <span className="text-xs text-muted-foreground">{labels[s]}</span>
    </div>
  );
}
