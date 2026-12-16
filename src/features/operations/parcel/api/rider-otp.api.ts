import { api } from '@/services/api';

type Target = { parcelId: string; targetReceiver: 'main' | 'second' };
type OtpDeadline = { expiresAt: string; serverNow?: string };
export type RiderOtpSession = OtpDeadline & { verificationToken?: string };

const riderOtpApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getRiderOtpSession: builder.query<RiderOtpSession | null, Target>({
      query: ({ parcelId, targetReceiver }) => ({
        url: `/deliveries/dd/${parcelId}/otp/session`,
        params: { targetReceiver },
      }),
      keepUnusedDataFor: 0,
    }),
    sendRiderOtp: builder.mutation<OtpDeadline, Target>({
      query: ({ parcelId, ...body }) => ({
        url: `/deliveries/dd/${parcelId}/otp/request`,
        method: 'POST',
        body,
      }),
    }),
    verifyRiderOtp: builder.mutation<
      OtpDeadline & { verificationToken: string },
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

export const {
  useLazyGetRiderOtpSessionQuery,
  useSendRiderOtpMutation,
  useVerifyRiderOtpMutation,
} = riderOtpApi;
