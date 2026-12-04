import { Loader2Icon, MailCheckIcon, MailIcon } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { forgotPassword } from "@/lib/api/queries";
import { AuthLayout, Field } from "./AuthLayout";

export default function Forgot() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string>();
  return (
    <AuthLayout title="Reset your password" subtitle="We'll email you a link to choose a new one.">
      {sent ? (
        <div className="flex flex-col items-center gap-4 rounded-3xl border bg-card p-8 text-center">
          <MailCheckIcon className="size-12 text-primary" />
          <p className="text-sm text-muted-foreground">If an account exists for that email, a reset link is on its way.</p>
          <Button asChild variant="secondary">
            <Link to="/login">Back to log in</Link>
          </Button>
        </div>
      ) : (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setError(undefined);
            try {
              await forgotPassword(email.trim());
              setSent(true);
            } catch {
              setError("Couldn't send the email. Try again shortly.");
            } finally {
              setBusy(false);
            }
          }}
          className="flex flex-col gap-5"
        >
          <Field label="Email" htmlFor="email" error={error}>
            <Input icon={<MailIcon />} id="email" type="email" autoComplete="email" autoFocus required value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <Button type="submit" variant="gradient" size="lg" disabled={busy || !email}>
            {busy && <Loader2Icon className="animate-spin" />} Send reset link
          </Button>
          <Button asChild variant="ghost">
            <Link to="/login">Back to log in</Link>
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
