import { z } from 'zod';

export type NotificationTemplateFormValues = {
  channel: string;
  code: string;
  name: string;
  subject: string;
  body: string;
  variablesJson: unknown;
  isActive: boolean;
};

export type NotificationProviderFormValues = {
  channel: string;
  providerKey: string;
  name: string;
  configJson: unknown;
  isActive: boolean;
  isDefault: boolean;
};

/** Editable template fields; JSON is edited as text and parsed on save. */
export const templateFormSchema = z.object({
  channel: z.string(),
  code: z.string(),
  name: z.string(),
  subject: z.string(),
  body: z.string(),
  variablesText: z.string(),
  isActive: z.boolean(),
});
export type TemplateFormFields = z.infer<typeof templateFormSchema>;

export const providerFormSchema = z.object({
  channel: z.string(),
  providerKey: z.string(),
  name: z.string(),
  configText: z.string(),
  isActive: z.boolean(),
  isDefault: z.boolean(),
});
export type ProviderFormFields = z.infer<typeof providerFormSchema>;

export function toPrettyJson(value: unknown, empty: string) {
  if (value === null || value === undefined) return empty;
  if (typeof value === 'string') return value;
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return empty;
  }
}

/** Parses the JSON text; `undefined` means it was not valid JSON. Empty text is `null`. */
export function parseJsonText(text: string): unknown {
  if (!text.trim()) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return undefined;
  }
}
