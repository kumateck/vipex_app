import { Fragment, memo, useMemo } from 'react';
import { ChevronLeft } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { cn } from '@/lib/utils';
import { ROUTES } from '../routes';
import { buildBreadcrumbs, indexNavigation, isNestedPath } from './build-breadcrumbs';

const ENTRIES = indexNavigation(ROUTES);

/**
 * Header breadcrumbs from the navigation tree, on nested pages only. Wide screens show the whole
 * trail; phones show a back link to the parent page.
 */
export const AppBreadcrumbs = memo(function AppBreadcrumbs({
  className,
  fallback,
}: {
  className?: string;
  /** Shown on wide screens when the page is outside the navigation (the workspace group title). */
  fallback?: string;
}) {
  const { pathname } = useLocation();
  const crumbs = useMemo(
    () => (isNestedPath(pathname, ENTRIES) ? buildBreadcrumbs(pathname, ENTRIES) : []),
    [pathname],
  );
  // Only nested pages (a record, edit or create page below a menu page) get breadcrumbs.
  if (!crumbs.length) {
    return fallback ? (
      <span className="text-ui hidden min-w-0 truncate font-medium md:inline">{fallback}</span>
    ) : null;
  }
  const parent = crumbs.at(-2);

  return (
    <div className={cn('min-w-0', className)}>
      {parent?.to ? (
        <Link
          to={parent.to!}
          className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-sm md:hidden"
        >
          <ChevronLeft aria-hidden="true" className="size-4" />
          {parent.label}
        </Link>
      ) : null}
      <Breadcrumb className="hidden md:block">
        <BreadcrumbList className="flex-nowrap">
          {crumbs.map((crumb, index) => (
            <Fragment key={`${crumb.label}-${index}`}>
              {index > 0 ? <BreadcrumbSeparator /> : null}
              <BreadcrumbItem className="min-w-0">
                {index === crumbs.length - 1 ? (
                  <BreadcrumbPage className="truncate">{crumb.label}</BreadcrumbPage>
                ) : crumb.to ? (
                  <BreadcrumbLink asChild>
                    <Link to={crumb.to} className="truncate">
                      {crumb.label}
                    </Link>
                  </BreadcrumbLink>
                ) : (
                  <span className="truncate">{crumb.label}</span>
                )}
              </BreadcrumbItem>
            </Fragment>
          ))}
        </BreadcrumbList>
      </Breadcrumb>
    </div>
  );
});
