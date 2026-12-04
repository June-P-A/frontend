"use client";

import {
  BellIcon,
  CalendarDaysIcon,
  LogOutIcon,
  MessageSquareIcon,
  NotebookPenIcon,
  SettingsIcon,
  SparklesIcon,
  WalletIcon,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "@/components/ui";
import { logout } from "@/actions/auth";
import { ThemeToggle } from "@/components/molecules";
import { useDelivery, useGoogleStatus } from "@/hooks/connections";
import { cn } from "@/lib/utils";

type NavItem = { href: string; label: string; icon: LucideIcon };

const MAIN: NavItem[] = [
  { href: "/", label: "Chat", icon: MessageSquareIcon },
  { href: "/finance", label: "Finance", icon: WalletIcon },
  { href: "/notes", label: "Notes", icon: NotebookPenIcon },
  { href: "/reminders", label: "Reminders", icon: BellIcon },
  { href: "/calendar", label: "Calendar", icon: CalendarDaysIcon },
];

const isActive = (pathname: string, href: string) =>
  href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

function NavLink({ item, pathname }: Readonly<{ item: NavItem; pathname: string }>) {
  const { isMobile, setOpenMobile } = useSidebar();
  const Icon = item.icon;
  return (
    <SidebarMenuItem>
      <SidebarMenuButton asChild isActive={isActive(pathname, item.href)} tooltip={item.label}>
        <Link href={item.href} onClick={() => isMobile && setOpenMobile(false)}>
          <Icon />
          <span>{item.label}</span>
        </Link>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}

type Dot = { label: string; state: "on" | "off" | "unknown"; detail: string };

/** Unknown until the status has loaded. */
function stateOf(on: boolean | undefined): Dot["state"] {
  if (on === undefined) return "unknown";
  return on ? "on" : "off";
}

/** One line per connection: a dot for each, with what it means in the tooltip. Opens Settings → Connections. */
function ConnectionStatus() {
  const delivery = useDelivery();
  const google = useGoogleStatus();
  const dots: Dot[] = [
    {
      label: "Telegram",
      state: stateOf(delivery.data?.configured),
      detail: delivery.data?.configured ? "Reminders are sent to Telegram" : "Telegram isn't set up",
    },
    {
      label: "Google",
      state: stateOf(google.data?.connected),
      detail: google.data?.connected ? "Google Calendar is connected" : "Google Calendar isn't connected",
    },
  ];
  const summary = dots.map((dot) => dot.detail).join(". ");

  return (
    <SidebarMenuItem>
      <SidebarMenuButton asChild tooltip={summary}>
        <Link href="/settings/connections" aria-label={`Connections: ${summary}`}>
          {/* Collapsed to icons there is only room for the dots. */}
          <span className="hidden size-4 shrink-0 items-center justify-center gap-0.5 group-data-[collapsible=icon]:flex">
            {dots.map((dot) => (
              <StatusDot key={dot.label} state={dot.state} />
            ))}
          </span>
          <span className="flex gap-3 text-xs text-muted-foreground group-data-[collapsible=icon]:hidden">
            {dots.map((dot) => (
              <span key={dot.label} className="flex items-center gap-1.5">
                <StatusDot state={dot.state} />
                {dot.label}
              </span>
            ))}
          </span>
        </Link>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}

function StatusDot({ state }: Readonly<{ state: Dot["state"] }>) {
  return (
    <span
      aria-hidden
      className={cn(
        "size-1.5 shrink-0 rounded-full",
        state === "on" && "bg-emerald-500",
        state === "off" && "bg-amber-500",
        state === "unknown" && "bg-muted-foreground/40",
      )}
    />
  );
}

export function AppSidebar() {
  const pathname = usePathname();
  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild tooltip="June">
              <Link href="/">
                <span className="flex aspect-square size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                  <SparklesIcon className="size-4" />
                </span>
                <span className="grid flex-1 text-left leading-tight">
                  <span className="truncate text-sm font-semibold">June</span>
                  <span className="truncate text-xs text-muted-foreground">Your assistant</span>
                </span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Workspace</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {MAIN.map((item) => (
                <NavLink key={item.href} item={item} pathname={pathname} />
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <SidebarMenu>
          <ConnectionStatus />
          <NavLink item={{ href: "/settings", label: "Settings", icon: SettingsIcon }} pathname={pathname} />
          <SidebarMenuItem>
            <ThemeToggle />
          </SidebarMenuItem>
          <SidebarMenuItem>
            <form action={logout}>
              <SidebarMenuButton type="submit" tooltip="Log out" className="text-muted-foreground">
                <LogOutIcon />
                <span>Log out</span>
              </SidebarMenuButton>
            </form>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
