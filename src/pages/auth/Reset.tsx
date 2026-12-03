import { Loader2Icon } from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { setPassword } from "@/lib/api/queries";
import { AuthLayout, Field } from "./AuthLayout";
import { PasswordInput, StrengthMeter } from "./PasswordInput";

/** Landing page for the recovery email: the token arrives in the URL hash. */
export default function Reset() {
  const nav = useNavigate();
  const token = useMemo(() => new URLSearchParams(location.hash.slice(1)).get("access_token") ?? undefined, []);
  const [pw, setPw] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  if (!token)
    return (
      <AuthLayout title="Link expired" subtitle="This reset link is invalid or has already been used.">
        <Button asChild variant="gradient">
          <Link to="/forgot-password">Send a new link</Link>
        </Button>
      </AuthLayout>
    );
  return (
    <AuthLayout title="Choose a new password">
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (pw !== confirm) return setError("Passwords don't match.");
          setBusy(true);
          setError(undefined);
          try {
            await setPassword(pw, token);
            history.replaceState(null, "", location.pathname);
            toast.success("Password updated. Log in with your new password.");
            nav("/login", { replace: true });
          } catch {
            setError("Couldn't update the password. The link may have expired.");
          } finally {
            setBusy(false);
          }
        }}
        className="flex flex-col gap-5"
      >
        <Field label="New password" htmlFor="pw" hint={<StrengthMeter password={pw} />}>
          <PasswordInput id="pw" autoComplete="new-password" autoFocus required minLength={8} value={pw} onChange={(e) => setPw(e.target.value)} />
        </Field>
        <Field label="Confirm password" htmlFor="confirm" error={error}>
          <PasswordInput id="confirm" autoComplete="new-password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        </Field>
        <Button type="submit" variant="gradient" size="lg" disabled={busy || pw.length < 8}>
          {busy && <Loader2Icon className="animate-spin" />} Update password
        </Button>
      </form>
    </AuthLayout>
  );
}
