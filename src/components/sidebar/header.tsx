import { MyDailySalesLink } from '@/features/cashiers/my-daily-sales/components/my-daily-sales-link';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { CashierSessionControls } from './cashier-session-controls';
import { UserProfile } from '../user-profile';
import { ModeToggle } from '@/components/ui/mode-toggle';
import { UpdateIndicator } from './update-indicator';
import { RegisterDeviceButton } from '@/features/auth/device-registration';
import { AppBreadcrumbs } from '@/shared/navigation/breadcrumbs';

export function SiteHeader() {
  return (
    <header className="flex h-(--header-height) shrink-0 items-center gap-2 border-b transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-(--header-height)">
      <div className="flex w-full items-center  gap-2 px-4 py-1 lg:gap-2 lg:px-6">
        <SidebarTrigger className="-ml-1" />
        <AppBreadcrumbs />
        <RegisterDeviceButton />
        <div className="ml-auto flex items-center gap-2">
          <UpdateIndicator />
          <ModeToggle />
          <MyDailySalesLink />
          <CashierSessionControls />
          <UserProfile variant="header" />
        </div>
      </div>
    </header>
  );
}
