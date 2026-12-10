import { Pencil, Reply, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

type Props = {
  mode: 'reply' | 'edit';
  title: string;
  preview: string;
  onCancel: () => void;
};

/** The reply quote or "Editing message" strip above the input; Escape also cancels it. */
export function ComposerContextBanner({ mode, title, preview, onCancel }: Props) {
  const Icon = mode === 'edit' ? Pencil : Reply;
  return (
    <div className="bg-card flex items-center gap-2.5 rounded-xl border py-1.5 pr-1 pl-3">
      <Icon className="text-primary size-4 shrink-0" aria-hidden />
      <div className="border-primary min-w-0 flex-1 border-l-2 pl-2.5 text-sm">
        <p className="text-primary truncate font-medium">{title}</p>
        <p className="text-muted-foreground truncate text-xs">{preview}</p>
      </div>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        className="rounded-full"
        aria-label={mode === 'edit' ? 'Cancel editing' : 'Cancel reply'}
        title={mode === 'edit' ? 'Cancel editing (Esc)' : 'Cancel reply (Esc)'}
        onClick={onCancel}
      >
        <X aria-hidden />
      </Button>
    </div>
  );
}
