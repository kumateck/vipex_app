import { Button } from '@mobile/components/ui/v2';

export function StickerRetryButton({
  bookingCode,
  onRetry,
  action = 'print',
}: {
  bookingCode: string;
  onRetry: () => void;
  action?: 'print' | 'log';
}) {
  return (
    <Button
      title={`${action === 'print' ? 'Print Sticker' : 'Retry Print Log'}: ${bookingCode}`}
      onPress={onRetry}
      variant="secondary"
    />
  );
}
