"use client";

import { CalendarDaysIcon, CheckCircle2Icon, CircleDashedIcon, SendIcon, UnplugIcon } from "lucide-react";
import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { SectionHeader } from "@/components/molecules";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  Badge,
  Button,
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Spinner,
} from "@/components/ui";
import { useDisconnectGoogle } from "@/hooks/calendar";
import { useDelivery, useGoogleStatus } from "@/hooks/connections";
import { useTestDelivery } from "@/hooks/reminders";
import { GOOGLE_CONNECT_URL, type GoogleStatus } from "@/lib/calendar";
import type { Delivery } from "@/lib/reminders";

type ConnectionsViewProps = {
  initial: { delivery: Delivery; google: GoogleStatus };
  /** How connecting Google went, when Google has just sent the user back here. */
  googleResult?: string;
};

const GOOGLE_RESULTS: Record<string, () => void> = {
  connected: () => toast.success("Google Calendar is connected."),
  failed: () => toast.error("Google Calendar wasn't connected. Try again."),
  login: () => toast.error("Log in again, then connect Google Calendar."),
};

export function ConnectionsView({ initial, googleResult }: Readonly<ConnectionsViewProps>) {
  useEffect(() => {
    if (googleResult) GOOGLE_RESULTS[googleResult]?.();
  }, [googleResult]);

  return (
    <div className="flex flex-col gap-6">
      <SectionHeader
        as="h1"
        title="Connections"
        description="Where June sends reminders, and the calendar it can look at and change."
      />
      <TelegramCard initial={initial.delivery} />
      <GoogleCard initial={initial.google} />
    </div>
  );
}

function ConnectionBadge({ on, onLabel, offLabel }: Readonly<{ on: boolean; onLabel: string; offLabel: string }>) {
  return on ? (
    <Badge className="gap-1 border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
      <CheckCircle2Icon /> {onLabel}
    </Badge>
  ) : (
    <Badge variant="outline" className="gap-1 text-muted-foreground">
      <CircleDashedIcon /> {offLabel}
    </Badge>
  );
}

function Steps({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <ol className="flex list-decimal flex-col gap-1.5 pl-5 text-sm text-muted-foreground marker:text-muted-foreground/70">
      {children}
    </ol>
  );
}

const Code = ({ children }: Readonly<{ children: ReactNode }>) => (
  <code className="rounded bg-muted px-1 py-0.5 font-mono text-xs text-foreground">{children}</code>
);

function TelegramCard({ initial }: Readonly<{ initial: Delivery }>) {
  const delivery = useDelivery(initial);
  const test = useTestDelivery();
  const configured = delivery.data?.configured ?? false;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <SendIcon className="size-4 text-sky-500" aria-hidden /> Telegram
        </CardTitle>
        <CardDescription>Reminders arrive here, and you can chat with June from Telegram too.</CardDescription>
        <CardAction>
          <ConnectionBadge on={configured} onLabel="Set up" offLabel="Not set up" />
        </CardAction>
      </CardHeader>
      {!configured && (
        <CardContent>
          <Steps>
            <li>
              In Telegram, message <Code>@BotFather</Code>, send <Code>/newbot</Code> and copy the token it gives you.
            </li>
            <li>
              Put it in the backend&rsquo;s <Code>.env</Code> as <Code>TELEGRAM_BOT_TOKEN=…</Code>.
            </li>
            <li>Open your new bot, press Start and send it any message.</li>
            <li>
              Run <Code>uv run python -m june_backend.telegram_chat</Code> in <Code>june-backend</Code> and copy the{" "}
              <Code>TELEGRAM_CHAT_ID=…</Code> line it prints into <Code>.env</Code>.
            </li>
            <li>Restart the backend.</li>
          </Steps>
        </CardContent>
      )}
      {configured && (
        <CardFooter className="justify-between gap-3">
          <p className="text-xs text-muted-foreground">Send a test message to check it reaches you.</p>
          <Button variant="outline" size="sm" disabled={test.isPending} onClick={() => test.mutate()}>
            {test.isPending ? <Spinner data-icon="inline-start" /> : <SendIcon data-icon="inline-start" />}
            Send test message
          </Button>
        </CardFooter>
      )}
    </Card>
  );
}

function GoogleCard({ initial }: Readonly<{ initial: GoogleStatus }>) {
  const status = useGoogleStatus(initial);
  const disconnect = useDisconnectGoogle();
  const [confirming, setConfirming] = useState(false);
  const configured = status.data?.configured ?? false;
  const connected = status.data?.connected ?? false;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CalendarDaysIcon className="size-4 text-blue-500" aria-hidden /> Google Calendar
        </CardTitle>
        <CardDescription>June&rsquo;s Task Manager reads and changes events in your primary calendar.</CardDescription>
        <CardAction>
          <ConnectionBadge on={connected} onLabel="Connected" offLabel={configured ? "Not connected" : "Not set up"} />
        </CardAction>
      </CardHeader>

      {!configured && (
        <CardContent>
          <Steps>
            <li>
              In the Google Cloud Console, create a project and enable the <strong>Google Calendar API</strong>.
            </li>
            <li>On the OAuth consent screen, choose External and add your Gmail address as a test user.</li>
            <li>
              Under Credentials, create an <strong>OAuth client ID</strong> of type Web application, with this authorized
              redirect URI: <Code>http://localhost:3000/api/integrations/google/callback</Code> (your real address once deployed)
            </li>
            <li>
              Put the client ID and secret in the backend&rsquo;s <Code>.env</Code> as <Code>GOOGLE_CLIENT_ID</Code> and{" "}
              <Code>GOOGLE_CLIENT_SECRET</Code>, then restart it.
            </li>
          </Steps>
        </CardContent>
      )}

      {configured && (
        <CardFooter className="justify-between gap-3">
          <p className="text-xs text-muted-foreground">
            {connected
              ? "June asks you before it adds, moves or deletes anything."
              : "Google asks you to allow access, then sends you back here."}
          </p>
          {connected ? (
            <Button variant="outline" size="sm" onClick={() => setConfirming(true)}>
              <UnplugIcon data-icon="inline-start" /> Disconnect
            </Button>
          ) : (
            <Button size="sm" asChild>
              <a href={GOOGLE_CONNECT_URL}>
                <CalendarDaysIcon data-icon="inline-start" /> Connect
              </a>
            </Button>
          )}
        </CardFooter>
      )}

      <AlertDialog open={confirming} onOpenChange={(open) => !disconnect.isPending && setConfirming(open)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Disconnect Google Calendar?</AlertDialogTitle>
            <AlertDialogDescription>
              June will lose access to your calendar and the permission is cancelled with Google. Your events stay as they
              are. You can connect again any time.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={disconnect.isPending}>Keep connected</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={disconnect.isPending}
              onClick={(event) => {
                event.preventDefault();
                disconnect.mutate(undefined, { onSuccess: () => setConfirming(false) });
              }}
            >
              Disconnect
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
