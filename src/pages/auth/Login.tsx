import { useQueryClient } from "@tanstack/react-query";
import { Loader2Icon, UserIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ApiError } from "@/lib/api/client";
import { clearSession } from "@/lib/api/session";
import { login, loginWithLink } from "@/lib/api/queries";
import { parseAuthLink } from "@/lib/auth-link";
import { AuthLayout, Field, OrDivider } from "./AuthLayout";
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
  // Arriving from the confirmation email: Supabase puts the session (or an error) in the hash.
  const [link] = useState(() => parseAuthLink(location.hash));
  const [linkState, setLinkState] = useState<"working" | "failed" | null>(
    link?.kind === "session" ? "working" : null,
  );
  const started = useRef(false);

  useEffect(() => {
    if (!link || started.current) return;
    started.current = true;
    history.replaceState(null, "", location.pathname + location.search);
    if (link.kind === "error") return;
    loginWithLink(link)
      .then(async () => {
        await qc.invalidateQueries({ queryKey: ["me"] });
        toast.success(
          link.type === "signup"
            ? "Email confirmed. Welcome to TuneTrek!"
            : "You're signed in.",
        );
        nav("/", { replace: true });
      })
      .catch(() => {
        clearSession();
        setLinkState("failed");
      });
  }, [link, nav, qc]);

  if (linkState === "working")
    return (
      <AuthLayout title="Confirming your email…" subtitle="Signing you in.">
        <Loader2Icon
          className="mx-auto size-6 animate-spin text-muted-foreground"
          aria-label="Signing in"
        />
      </AuthLayout>
    );
  const linkNotice =
    link?.kind === "error" || linkState === "failed"
      ? link?.kind === "error" && link.code === "otp_expired"
        ? "That confirmation link has expired or was already used. If you already confirmed, just log in below."
        : "We couldn't sign you in from that link. Try logging in below."
      : undefined;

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
      setError(
        err instanceof ApiError && (err.status === 400 || err.status === 401)
          ? "Wrong username/email or password."
          : "Couldn't log in. Try again in a moment.",
      );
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
          <Link
            to="/register"
            className="font-semibold text-primary hover:underline"
          >
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="flex flex-col gap-5">
        {linkNotice && (
          <p
            role="status"
            className="rounded-lg border border-border bg-muted/50 px-3 py-2 text-sm text-muted-foreground"
          >
            {linkNotice}
          </p>
        )}
        <Field label="Email or username" htmlFor="identifier">
          <Input
            icon={<UserIcon />}
            placeholder="you@example.com or username"
            id="identifier"
            autoComplete="username"
            autoFocus
            required
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
          />
        </Field>
        <Field
          label="Password"
          htmlFor="password"
          error={error}
          hint={
            <Link
              to="/forgot-password"
              className="hover:text-foreground hover:underline"
            >
              Forgot password?
            </Link>
          }
        >
          <PasswordInput
            id="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-invalid={!!error}
          />
        </Field>
        <Button
          type="submit"
          variant="gradient"
          size="lg"
          disabled={busy || !identifier || !password}
        >
          {busy && <Loader2Icon className="animate-spin" />} Log in
        </Button>
        <OrDivider />
        <Button asChild variant="secondary" size="lg">
          <Link to="/">Continue without an account</Link>
        </Button>
      </form>
    </AuthLayout>
  );
}
