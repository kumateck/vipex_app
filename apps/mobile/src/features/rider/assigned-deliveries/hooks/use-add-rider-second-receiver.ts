import { useRef, useState } from 'react';
import { Keyboard } from 'react-native';
import { getMobileErrorMessage } from '@mobile/lib/mobile-error-message';
import { useAuth } from '@mobile/providers/auth-provider';
import { addRiderSecondReceiver } from '../services';
import type { RiderSecondReceiver } from '../types';

export function useAddRiderSecondReceiver(
  parcelId: string,
  onSaved: (receiver: RiderSecondReceiver) => void,
) {
  const { withAuth } = useAuth();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();
  const pending = useRef(false);
  const fullname = name.trim();
  const canSave = editing && !saving && fullname.length > 0 && phone.length === 10;

  function close() {
    if (pending.current) return;
    Keyboard.dismiss();
    setEditing(false);
    setName('');
    setPhone('');
    setError(undefined);
  }

  async function save() {
    if (!canSave || pending.current) return;
    pending.current = true;
    Keyboard.dismiss();
    setSaving(true);
    setError(undefined);
    try {
      const receiver = await withAuth((token) =>
        addRiderSecondReceiver(token, parcelId, { fullname, telephone: phone }),
      );
      onSaved(receiver);
      setEditing(false);
      setName('');
      setPhone('');
    } catch (error) {
      setError(getMobileErrorMessage(error, 'Unable to save the second receiver. Try again.'));
    } finally {
      pending.current = false;
      setSaving(false);
    }
  }

  return {
    editing,
    saving,
    name,
    phone,
    error,
    canSave,
    open: () => setEditing(true),
    close,
    save,
    setName: (value: string) => {
      setName(value);
      setError(undefined);
    },
    setPhone: (value: string) => {
      setPhone(value.replace(/\D/g, ''));
      setError(undefined);
    },
  };
}
