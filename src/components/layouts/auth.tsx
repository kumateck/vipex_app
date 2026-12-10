import { lazy, Suspense } from 'react';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';

const CommunicationCallDock = lazy(() =>
  import('@/features/communication/call-workspace').then((module) => ({
    default: module.CommunicationCallDock,
  })),
);
import { ContentScroller, WorkspaceShell } from '@/features/shell';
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
      {/* The window never scrolls (index.css): the inset is one screen tall and the content
          area below the header is the page's scroller. The inset variant has an 8px margin. */}
      <SidebarInset className="h-svh min-h-0 overflow-hidden md:h-[calc(100svh-1rem)]">
        <SiteHeader />
        <ContentScroller as="div">{children}</ContentScroller>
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
