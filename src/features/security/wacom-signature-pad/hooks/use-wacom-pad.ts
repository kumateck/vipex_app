import { useEffect, useRef, useState } from 'react';
import { createWacomCapture, createWacomInk, type WacomCapture } from '@/shared/wacom';

const { startWacomCapture } = createWacomCapture();

export function useWacomPad() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const ink = useRef<ReturnType<typeof createWacomInk> | null>(null);
  const capture = useRef<WacomCapture | null>(null);
  const [state, setState] = useState<'connecting' | 'ready' | 'failed'>('connecting');
  const [error, setError] = useState('');
  const [signed, setSigned] = useState(false);
  const [clearing, setClearing] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    // Wait until the dialog is mounted and any Strict Mode effect replay has finished.
    queueMicrotask(async () => {
      if (signal.aborted || !canvas.current) return;
      const fail = (message: string) => {
        setState('failed');
        setError(message);
      };
      try {
        const preview = createWacomInk(canvas.current);
        ink.current = preview;
        capture.current = await startWacomCapture(signal, {
          onPoint(point) {
            if (preview.point(point)) setSigned(true);
          },
          onDisconnect() {
            fail('The pad disconnected. Close this window and reopen it to retry.');
          },
        });
        if (!signal.aborted) setState('ready');
      } catch (failure) {
        if (!signal.aborted) {
          fail(failure instanceof Error ? failure.message : 'Could not open the signature pad.');
        }
      }
    });
    return () => controller.abort();
  }, []);

  async function clear() {
    if (!capture.current || clearing) return;
    setClearing(true);
    try {
      await capture.current.clear();
      ink.current?.clear();
      setSigned(false);
      setError('');
    } catch {
      setState('failed');
      setError('Could not clear the pad. Close this window and reopen it to retry.');
    } finally {
      setClearing(false);
    }
  }

  return { canvas, state, error, signed, clearing, clear, image: () => ink.current?.image() };
}
