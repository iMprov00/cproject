import { Outlet } from "react-router-dom";
import { NotificationPermissionPrompt } from "./NotificationPermissionPrompt";
import { Sidebar } from "./Sidebar";

export const AppShell = () => (
  <div className="mx-auto flex min-h-dvh w-full max-w-[1440px] bg-[var(--bg)]">
    <Sidebar />
    <main className="min-w-0 w-full p-4 pb-24 md:p-6 md:pb-6">
      <NotificationPermissionPrompt />
      <Outlet />
    </main>
  </div>
);
