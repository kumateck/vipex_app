import { Skeleton } from '@/components/ui/skeleton';

const SKELETON = (
  <div className="grid gap-layout md:grid-cols-2" role="status" aria-label="Loading form">
    <Skeleton className="h-field" />
    <Skeleton className="h-field" />
    <Skeleton className="h-field" />
    <Skeleton className="h-field" />
  </div>
);

/** Placeholder for `FormFields` while an edit page loads its record. */
export function FormFieldsSkeleton() {
  return SKELETON;
}
