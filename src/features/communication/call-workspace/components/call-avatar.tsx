import { memo } from 'react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';
import { initialsOf } from '../utils/call-state';

/** Initials avatar used by the incoming card, companion card and call stage. */
export const CallAvatar = memo(function CallAvatar({
  name,
  className,
}: {
  name: string;
  className?: string;
}) {
  return (
    <Avatar className={cn('size-12', className)} aria-hidden="true">
      <AvatarFallback className="bg-primary/12 text-primary font-semibold">
        {initialsOf(name)}
      </AvatarFallback>
    </Avatar>
  );
});
