import { api } from '@/services/api';

type Target = { parcelId: string; targetReceiver: 'main' | 'second' };

const riderOtpApi = api.injectEndpoints({
  endpoints: (builder) => ({
    sendRiderOtp: builder.mutation<void, Target>({
      query: ({ parcelId, ...body }) => ({
        url: `/deliveries/dd/${parcelId}/otp/request`,
        method: 'POST',
        body,
      }),
    }),
    verifyRiderOtp: builder.mutation<
      { verificationToken: string; expiresAt: string },
      Target & { otp: string }
    >({
      query: ({ parcelId, ...body }) => ({
        url: `/deliveries/dd/${parcelId}/otp/verify`,
        method: 'POST',
        body,
      }),
    }),
  }),
});

export const { useSendRiderOtpMutation, useVerifyRiderOtpMutation } = riderOtpApi;
