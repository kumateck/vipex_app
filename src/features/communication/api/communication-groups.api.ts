import { api } from '@/services/api';

export type GroupMember = {
  id: string;
  name: string;
  role: string | null;
  branchName: string | null;
  locationName: string | null;
};

export type GroupInvitee = Omit<GroupMember, 'id' | 'role'> & { userId: string };

export type GroupDetails = {
  id: string;
  name: string | null;
  description: string | null;
  photo: string | null;
  branchId: string | null;
  locationId: string | null;
  role: string | null;
  createdAt: string;
  members: GroupMember[];
};

export type GroupChange =
  | { type: 'details'; details: { name: string; description: string; photo: string | null } }
  | { type: 'add'; userIds: string[] }
  | { type: 'role'; userId: string; admin: boolean }
  | { type: 'remove'; userId: string };

const groupTag = (id: string) => ({ type: 'Communication' as const, id: `GROUP:${id}` });

const communicationGroupsApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getGroupThread: builder.query<GroupDetails, string>({
      query: (id) => `/communication/groups/${id}`,
      providesTags: (_data, _error, id) => [groupTag(id)],
    }),
    listGroupInvitees: builder.query<GroupInvitee[], { threadId?: string }>({
      query: (params) => ({ url: '/communication/groups/invitees', params }),
      providesTags: (_data, _error, params) => (params.threadId ? [groupTag(params.threadId)] : []),
    }),
    updateGroupThread: builder.mutation<GroupDetails, { id: string; change: GroupChange }>({
      query: ({ id, change }) => ({
        url: `/communication/groups/${id}`,
        method: 'PATCH',
        body: change,
      }),
      invalidatesTags: (_data, _error, { id }) => [
        groupTag(id),
        { type: 'Communication', id: 'THREADS' },
      ],
    }),
  }),
});

export const { useGetGroupThreadQuery, useListGroupInviteesQuery, useUpdateGroupThreadMutation } =
  communicationGroupsApi;
