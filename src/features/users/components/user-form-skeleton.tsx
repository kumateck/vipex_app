import { Skeleton } from '@/components/ui/skeleton';

export function UserFormSkeleton() {
  return (
    <div aria-busy="true" className="space-y-3">
      <Skeleton className="h-40 w-full" />
      <Skeleton className="h-48 w-full" />
    </div>
  );
}
