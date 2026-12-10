import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

const instruction = 'Call the sender before this parcel is given to the receiver';

export function CallSenderBadge({
  callSender,
  className,
}: {
  callSender: boolean | null | undefined;
  className?: string;
}) {
  if (!callSender) return null;

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Badge
          role="img"
          aria-label={`CS. ${instruction}`}
          className={cn(
            'h-7 w-fit border-status-warning bg-status-warning-solid px-2.5 text-sm font-black text-status-on-warning-solid',
            className,
          )}
        >
          CS
        </Badge>
      </TooltipTrigger>
      <TooltipContent>{instruction}</TooltipContent>
    </Tooltip>
  );
}
