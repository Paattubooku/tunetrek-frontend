import { AtSignIcon, CheckCircle2Icon, Loader2Icon, MailCheckIcon, MailIcon, XCircleIcon } from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useDebounced } from "@/hooks/use-debounce";
import { ApiError } from "@/lib/api/client";
import { login, register, usernameAvailable } from "@/lib/api/queries";
import { AuthLayout, Field } from "./AuthLayout";
import { PasswordInput, StrengthMeter } from "./PasswordInput";

const USERNAME = /^[a-zA-Z0-9_.]{3,30}$/;

export default function Register() {
  const nav = useNavigate();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [sent, setSent] = useState(false);
  const [checked, setChecked] = useState<{ name: string; status: "yes" | "no" | "idle" } | null>(null);
  const du = useDebounced(username.trim(), 400);
  const avail = !USERNAME.test(du) || du !== username.trim() ? "idle" : checked?.name === du ? checked.status : "checking";

  useEffect(() => {
    if (!USERNAME.test(du)) return;
    let alive = true;
    usernameAvailable(du)
      .then((r) => alive && setChecked({ name: du, status: r.available ? "yes" : "no" }))
      .catch(() => alive && setChecked({ name: du, status: "idle" }));
    return () => {
      alive = false;
    };
  }, [du]);

  const usernameError = username && !USERNAME.test(username.trim()) ? "3–30 letters, numbers, _ or ." : avail === "no" ? "That username is taken." : undefined;
  const valid = USERNAME.test(username.trim()) && avail !== "no" && /\S+@\S+\.\S+/.test(email) && password.length >= 8;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    setBusy(true);
    setError(undefined);
    try {
      const r = await register(username.trim(), email.trim(), password);
      if (r.needsConfirmation) return setSent(true);
      await login(email.trim(), password);
      toast.success(`Welcome to TuneTrek, ${username.trim()}!`);
      nav("/", { replace: true });
    } catch (err) {
      setError(err instanceof ApiError && err.status === 409 ? "An account with that email or username already exists." : err instanceof ApiError && err.status === 400 ? err.message : "Couldn't create your account. Try again.");
    } finally {
      setBusy(false);
    }
  };

  if (sent)
    return (
      <AuthLayout title="Check your inbox">
        <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="flex flex-col items-center gap-4 rounded-3xl border bg-card p-8 text-center">
          <MailCheckIcon className="size-12 text-primary" />
          <p className="text-sm text-muted-foreground">We sent a confirmation link to the email you entered. Open it, then log in.</p>
          <Button asChild variant="gradient">
            <Link to="/login">Go to log in</Link>
          </Button>
        </motion.div>
      </AuthLayout>
    );

  return (
    <AuthLayout
      title="Create your account"
      subtitle={
        <>
          Already have one?{" "}
          <Link to="/login" className="font-semibold text-primary hover:underline">
            Log in
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="flex flex-col gap-5">
        <Field label="Username" htmlFor="username" error={usernameError} hint={avail === "yes" ? <span className="text-emerald-500">Nice, it's available.</span> : "This is how you'll appear."}>
          <div className="relative">
            <Input icon={<AtSignIcon />} id="username" autoComplete="username" autoFocus required value={username} onChange={(e) => setUsername(e.target.value)} aria-invalid={!!usernameError} className="pr-10" />
            <span className="absolute top-1/2 right-3 -translate-y-1/2">
              {avail === "checking" && <Loader2Icon className="size-4 animate-spin text-muted-foreground" />}
              {avail === "yes" && <CheckCircle2Icon className="size-4 text-emerald-500" />}
              {avail === "no" && <XCircleIcon className="size-4 text-destructive" />}
            </span>
          </div>
        </Field>
        <Field label="Email" htmlFor="email">
          <Input icon={<MailIcon />} id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Field label="Password" htmlFor="password" error={error} hint={<StrengthMeter password={password} />}>
          <PasswordInput id="password" autoComplete="new-password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 8 characters" />
        </Field>
        <Button type="submit" variant="gradient" size="lg" disabled={busy || !valid}>
          {busy && <Loader2Icon className="animate-spin" />} Create account
        </Button>
      </form>
    </AuthLayout>
  );
}
