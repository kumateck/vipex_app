import { useState } from 'react';
import type { UseFormReturn } from 'react-hook-form';
import type {
  SelfServiceBookingFormValues,
  SelfServiceReceiverEntry,
} from '../types/self-service-form.types';
import {
  createEmptyReceiverEntry,
  readReceiverEntry,
  withReceiverEntry,
} from '../utils/self-service-receiver-entry';

/**
 * Keeps the saved receivers of a multiple-receiver booking. The receiver editor reuses the
 * form's receiver, destination and parcel fields; saving copies them into the list and clears them.
 */
export function useSelfServiceReceiverList(form: UseFormReturn<SelfServiceBookingFormValues>) {
  const [entries, setEntries] = useState<SelfServiceReceiverEntry[]>([]);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);

  const load = (entry: SelfServiceReceiverEntry) =>
    form.reset(withReceiverEntry(form.getValues(), entry), { keepDefaultValues: true });

  const startNew = () => {
    setEditingIndex(null);
    load(createEmptyReceiverEntry());
  };

  const edit = (index: number) => {
    const entry = entries[index];
    if (!entry) return;
    setEditingIndex(index);
    load(entry);
  };

  /** Saves the editor's fields as a new or edited receiver. */
  const save = () => {
    const entry = readReceiverEntry(form.getValues());
    setEntries((current) =>
      editingIndex === null ? [...current, entry] : current.with(editingIndex, entry),
    );
    setEditingIndex(null);
    load(createEmptyReceiverEntry());
  };

  /** Leaves the editor without saving. Unsaved text is kept only when the list is still empty. */
  const cancel = () => {
    const wasEditing = editingIndex !== null;
    setEditingIndex(null);
    if (wasEditing || entries.length > 0) load(createEmptyReceiverEntry());
  };

  const remove = (index: number) =>
    setEntries((current) => current.filter((_, position) => position !== index));

  /** Single path → multiple: the receiver already entered becomes receiver 1. */
  const adoptCurrent = () => {
    setEntries([readReceiverEntry(form.getValues())]);
    setEditingIndex(null);
    load(createEmptyReceiverEntry());
  };

  /** Multiple path with one receiver → single: loads it back into the single form. */
  const takeSingle = () => {
    const [entry] = entries;
    if (!entry || entries.length !== 1) return false;
    setEntries([]);
    setEditingIndex(null);
    load(entry);
    return true;
  };

  return { entries, editingIndex, startNew, edit, save, cancel, remove, adoptCurrent, takeSingle };
}
