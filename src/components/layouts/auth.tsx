import { lazy, Suspense } from 'react';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';

const CommunicationCallDock = lazy(() =>
  import('@/features/communication/call-workspace').then((module) => ({
    default: module.CommunicationCallDock,
  })),
);
import { WorkspaceShell } from '@/features/shell';
import { useAppearanceStore } from '@/stores/appearance-store';
import { AppSidebar } from '../sidebar';

import { SiteHeader } from '../sidebar/header';
import { ScreenTimeoutGuard } from '@/features/auth/components/screen-timeout-guard';

function ClassicLayout({ children }: { children: React.ReactNode }) {
  return (
    <SidebarProvider
      style={
        {
          '--sidebar-width': '370px',
        } as React.CSSProperties
      }
    >
      <ScreenTimeoutGuard />
      <AppSidebar variant="inset" />
      <SidebarInset>
        <SiteHeader />
        <div className="flex flex-1 flex-col gap-4 ">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  );
}

/** Signed-in layout. The navigation layout is a per-browser appearance setting. */
export function AuthenticatedLayout({ children }: { children: React.ReactNode }) {
  const navigationLayout = useAppearanceStore((state) => state.navigationLayout);
  return (
    <>
      {navigationLayout === 'workspace' ? (
        <WorkspaceShell>{children}</WorkspaceShell>
      ) : (
        <ClassicLayout>{children}</ClassicLayout>
      )}
      <Suspense fallback={null}>
        <CommunicationCallDock />
      </Suspense>
    </>
  );
}
