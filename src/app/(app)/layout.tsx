import { AppSidebar, SidebarInset, SidebarProvider } from "@/components";

/** Every page you see once logged in: the sidebar and the page beside it. */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset className="min-w-0">{children}</SidebarInset>
    </SidebarProvider>
  );
}
