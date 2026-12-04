"use client";

import { LockIcon, SparklesIcon } from "lucide-react";
import { useActionState } from "react";

import { login, type LoginState } from "@/actions/auth";
import { Button, Card, Input, Label, Spinner } from "@/components/ui";

export function LoginForm({ next }: Readonly<{ next: string }>) {
  const [state, action, pending] = useActionState<LoginState, FormData>(login.bind(null, next), null);

  return (
    <Card className="w-full max-w-sm gap-6 p-6">
      <div className="flex flex-col items-center gap-3 text-center">
        <span className="flex size-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-sm">
          <SparklesIcon className="size-5" />
        </span>
        <div>
          <h1 className="text-lg font-semibold tracking-tight">Welcome back</h1>
          <p className="text-sm text-muted-foreground">Enter your password to open June.</p>
        </div>
      </div>
      <form action={action} className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            autoFocus
            required
            aria-invalid={!!state?.error}
            aria-describedby={state?.error ? "password-error" : undefined}
          />
          {state?.error && (
            <p id="password-error" role="alert" className="text-sm text-destructive">
              {state.error}
            </p>
          )}
        </div>
        <Button type="submit" disabled={pending}>
          {pending ? <Spinner data-icon="inline-start" /> : <LockIcon data-icon="inline-start" />}
          Log in
        </Button>
      </form>
    </Card>
  );
}
