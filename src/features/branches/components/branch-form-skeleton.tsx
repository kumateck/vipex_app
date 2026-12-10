import { Skeleton } from '@/components/ui/skeleton';

export function BranchFormSkeleton() {
  return (
    <div aria-busy="true" className="space-y-3">
      <Skeleton className="h-48 w-full" />
      <Skeleton className="h-32 w-full" />
    </div>
  );
}
