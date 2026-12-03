import { useQueryClient } from "@tanstack/react-query";
import { Loader2Icon } from "lucide-react";
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ApiError } from "@/lib/api/client";
import { login } from "@/lib/api/queries";
import { AuthLayout, Field } from "./AuthLayout";
import { PasswordInput } from "./PasswordInput";

export default function Login() {
  const nav = useNavigate();
  const loc = useLocation();
  const qc = useQueryClient();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const from = (loc.state as { from?: string } | null)?.from ?? "/";

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(undefined);
    setBusy(true);
    try {
      await login(identifier.trim(), password);
      await qc.invalidateQueries({ queryKey: ["me"] });
      toast.success("Welcome back!");
      nav(from, { replace: true });
    } catch (err) {
      setError(err instanceof ApiError && (err.status === 400 || err.status === 401) ? "Wrong username/email or password." : "Couldn't log in. Try again in a moment.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      title="Welcome back"
      subtitle={
        <>
          New here?{" "}
          <Link to="/register" className="font-semibold text-primary hover:underline">
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="flex flex-col gap-5">
        <Field label="Email or username" htmlFor="identifier">
          <Input id="identifier" autoComplete="username" autoFocus required value={identifier} onChange={(e) => setIdentifier(e.target.value)} />
        </Field>
        <Field
          label="Password"
          htmlFor="password"
          error={error}
          hint={
            <Link to="/forgot-password" className="hover:text-foreground hover:underline">
              Forgot password?
            </Link>
          }
        >
          <PasswordInput id="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} aria-invalid={!!error} />
        </Field>
        <Button type="submit" variant="gradient" size="lg" disabled={busy || !identifier || !password}>
          {busy && <Loader2Icon className="animate-spin" />} Log in
        </Button>
        <Button asChild variant="ghost">
          <Link to="/">Continue without an account</Link>
        </Button>
      </form>
    </AuthLayout>
  );
}
