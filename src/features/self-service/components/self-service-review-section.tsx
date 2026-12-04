import type { ReactNode } from 'react';
import { Pencil } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function ReviewRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4 text-sm">
      <span className="shrink-0 text-white/40">{label}</span>
      <span className="max-w-[68%] break-words text-right font-medium text-white/90">{value}</span>
    </div>
  );
}

export function ReviewSection({
  title,
  onEdit,
  children,
}: {
  title: string;
  onEdit: () => void;
  children: ReactNode;
}) {
  return (
    <div className="space-y-3 rounded-2xl border border-white/10 bg-white/[0.05] p-4 shadow-lg shadow-black/5">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-white">{title}</h3>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-8 gap-1 rounded-full px-3 text-xs text-[#ff8087] hover:bg-white/10 hover:text-[#ff9ca1]"
          onClick={onEdit}
        >
          <Pencil className="h-3 w-3" /> Edit
        </Button>
      </div>
      <div className="space-y-2">{children}</div>
    </div>
  );
}
