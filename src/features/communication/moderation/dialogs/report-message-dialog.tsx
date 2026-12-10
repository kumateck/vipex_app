import { useId, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Textarea } from '@/components/ui/textarea';
import type { ReportReason } from '../types/moderation.types';
import { REPORT_REASONS } from '../utils/report-reasons';

type Props = {
  isReporting: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (reason: ReportReason, note: string) => void;
};

/** Asks why a message is being reported; mounted only while open. */
export function ReportMessageDialog({ isReporting, onOpenChange, onSubmit }: Props) {
  const id = useId();
  const [reason, setReason] = useState<ReportReason>('spam');
  const [note, setNote] = useState('');
  const needsNote = reason === 'other' && !note.trim();
  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Report message</DialogTitle>
          <DialogDescription>
            A moderator will see this message and your reason. The sender is not told who reported
            it.
          </DialogDescription>
        </DialogHeader>
        <RadioGroup
          value={reason}
          onValueChange={(value) => setReason(value as ReportReason)}
          aria-label="Reason"
          className="gap-2"
        >
          {REPORT_REASONS.map((item) => (
            <Label
              key={item.value}
              htmlFor={`${id}-${item.value}`}
              className="border-surface-border has-[[data-state=checked]]:border-primary flex cursor-pointer items-start gap-3 rounded-lg border p-3 font-normal"
            >
              <RadioGroupItem id={`${id}-${item.value}`} value={item.value} className="mt-0.5" />
              <span className="grid gap-0.5">
                <span className="font-medium">{item.label}</span>
                <span className="text-muted-foreground text-xs">{item.description}</span>
              </span>
            </Label>
          ))}
        </RadioGroup>
        <div className="grid gap-1.5">
          <Label htmlFor={`${id}-note`}>
            Note {reason === 'other' ? '(required)' : '(optional)'}
          </Label>
          <Textarea
            id={`${id}-note`}
            value={note}
            maxLength={500}
            rows={3}
            onChange={(event) => setNote(event.target.value)}
            placeholder="What should the moderator know?"
          />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            disabled={isReporting || needsNote}
            onClick={() => onSubmit(reason, note)}
          >
            {isReporting ? 'Reporting…' : 'Report'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
