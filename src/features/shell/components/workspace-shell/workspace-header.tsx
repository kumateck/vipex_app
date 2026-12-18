import { MyDailySalesLink } from '@/features/cashiers/my-daily-sales/components/my-daily-sales-link';
import { memo } from 'react';
import { PanelLeft } from 'lucide-react';
import appLogo from '@/assets/logo.png';
import { CashierSessionControls } from '@/components/sidebar/cashier-session-controls';
import { UpdateIndicator } from '@/components/sidebar/update-indicator';
import { Button } from '@/components/ui/button';
import { ModeToggle } from '@/components/ui/mode-toggle';
import { Separator } from '@/components/ui/separator';
import { useSidebar } from '@/components/ui/sidebar';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { UserProfile } from '@/components/user-profile';
import { RegisterDeviceButton } from '@/features/auth/device-registration';
import { AppBreadcrumbs } from '@/shared/navigation/breadcrumbs';
import { cn } from '@/lib/utils';

type WorkspaceHeaderProps = { title: string; panelId: string };

/** Full-width header: brand, panel toggle, current group, and the same actions as the classic header. */
export const WorkspaceHeader = memo(function WorkspaceHeader({
  title,
  panelId,
}: WorkspaceHeaderProps) {
  const { isMobile, open, openMobile, toggleSidebar } = useSidebar();
  const expanded = isMobile ? openMobile : open;
  const toggleLabel = expanded ? 'Close navigation' : 'Open navigation';

  return (
    <header className="bg-sidebar flex h-12 shrink-0 items-center gap-3 pr-3.5">
      <div
        className={cn(
          'flex shrink-0 items-center gap-2 pl-3.5 md:justify-between md:pr-3',
          open ? 'md:w-[calc(3.5rem+var(--sidebar-width))]' : 'md:w-34',
        )}
      >
        <span className="flex items-center gap-2">
          <img src={appLogo} alt="" className="size-7 rounded-sm object-contain" />
          <span className="hidden text-sm font-semibold tracking-tight sm:inline">VipEx</span>
        </span>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              type="button"
              aria-label={toggleLabel}
              aria-expanded={expanded}
              aria-controls={panelId}
              onClick={toggleSidebar}
            >
              <PanelLeft aria-hidden="true" className="size-[1.125rem]" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom" sideOffset={6}>
            {toggleLabel}
          </TooltipContent>
        </Tooltip>
      </div>
      <Separator orientation="vertical" className="hidden !h-5 md:block" />
      <AppBreadcrumbs fallback={title} />
      <RegisterDeviceButton />
      <div className="ml-auto flex items-center gap-2">
        <UpdateIndicator />
        <ModeToggle />
        <MyDailySalesLink />
        <CashierSessionControls />
        <UserProfile variant="header" />
      </div>
    </header>
  );
});
