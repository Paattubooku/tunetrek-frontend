import { KeyRoundIcon, Loader2Icon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { setPassword } from "@/lib/api/queries";
import { Panel } from "../Settings";
import { PasswordInput, StrengthMeter } from "./PasswordInput";

export function ChangePassword() {
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <Panel icon={<KeyRoundIcon />} title="Change password">
      <form
        className="flex flex-col gap-3 sm:flex-row sm:items-start"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          try {
            await setPassword(pw);
            setPw("");
            toast.success("Password updated");
          } catch {
            toast.error("Couldn't update the password");
          } finally {
            setBusy(false);
          }
        }}
      >
        <div className="flex-1 space-y-2">
          <PasswordInput aria-label="New password" placeholder="New password (8+ characters)" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} minLength={8} />
          <StrengthMeter password={pw} />
        </div>
        <Button type="submit" disabled={busy || pw.length < 8}>
          {busy && <Loader2Icon className="animate-spin" />} Update
        </Button>
      </form>
    </Panel>
  );
}
