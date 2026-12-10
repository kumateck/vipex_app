import { z } from 'zod';
import type { FormFieldConfig } from '@/shared/forms';
import { PHONE_DIGITS, isTenDigitPhone, limitPhoneDigits, phoneLengthMessage } from '@/lib/phone';

export const profileFormSchema = z.object({
  fullname: z.string().refine((value) => value.trim().length > 0, 'Enter your full name'),
  telephone: z.string().refine(isTenDigitPhone, phoneLengthMessage()),
});

export type ProfileFormValues = z.infer<typeof profileFormSchema>;

export const EMPTY_PROFILE: ProfileFormValues = { fullname: '', telephone: '' };

export const PROFILE_FIELDS: FormFieldConfig<ProfileFormValues>[] = [
  { type: 'text', name: 'fullname', label: 'Full name', required: true, placeholder: 'Full name' },
  {
    type: 'tel',
    name: 'telephone',
    label: 'Telephone',
    required: true,
    placeholder: '0240000000',
    inputMode: 'numeric',
    autoComplete: 'tel',
    maxLength: PHONE_DIGITS,
    normalize: limitPhoneDigits,
  },
];

export const PROFILE_FIELD_NAMES = PROFILE_FIELDS.map((field) => field.name);
