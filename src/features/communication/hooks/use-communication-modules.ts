import { useListCompanyModulesQuery } from '@/features/company-modules/api';
import { normalizeModuleRows } from '@/components/sidebar/sidebar-permissions';
import { useAuthStore } from '@/stores/auth-store';

export function useCommunicationModules() {
  const signedIn = useAuthStore((state) => Boolean(state.accessToken));
  const { data } = useListCompanyModulesQuery(undefined, { skip: !signedIn });
  const modules = normalizeModuleRows(data);
  return {
    chat: modules.some((module) => module.code === 'communication_internal' && module.isEnabled),
    calls: modules.some(
      (module) => module.code === 'communication_calls_livekit' && module.isEnabled,
    ),
  };
}
