import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

export function CallSenderBadge({ className }: { className?: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Badge
          className={cn(
            'h-7 border-amber-500 bg-amber-300 px-2.5 text-sm font-black text-amber-950',
            className,
          )}
        >
          CS
        </Badge>
      </TooltipTrigger>
      <TooltipContent>Call the sender before this parcel is given to the receiver</TooltipContent>
    </Tooltip>
  );
}
