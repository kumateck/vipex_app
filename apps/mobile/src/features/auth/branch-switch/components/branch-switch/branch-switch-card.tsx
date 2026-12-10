import { AppText, Button, Card, SelectField } from '@mobile/components/ui/v2';
import { useAuth } from '@mobile/providers/auth-provider';
import { PermissionKeys } from '@/shared/permissions/constants';
import { selectBranch } from '@/shared/auth/branch-switch';
import { useBranchSwitch } from '../../hooks/use-branch-switch';

function BranchSwitchFields() {
  const { options, selection, branch, canSwitch, loading, saving, error, setChoice, load, submit } =
    useBranchSwitch();

  return (
    <Card>
      {options ? (
        <>
          <SelectField
            label="Branch"
            value={selection?.branchId ?? ''}
            options={options.branches.map(({ id, name }) => ({ value: id, label: name }))}
            disabled={saving}
            onChange={(id) => {
              const next = options.branches.find((candidate) => candidate.id === id);
              if (next) setChoice(selectBranch(next, options.current));
            }}
          />
          {branch?.locations.length ? (
            <SelectField
              label="Location"
              value={selection?.locationId ?? ''}
              options={branch.locations.map(({ id, name }) => ({ value: id, label: name }))}
              disabled={saving}
              onChange={(locationId) => setChoice({ branchId: branch.id, locationId })}
            />
          ) : null}
          <Button
            title="Switch branch"
            loading={saving}
            disabled={saving || !canSwitch}
            onPress={() => void submit()}
          />
        </>
      ) : (
        <Button
          title={error ? 'Retry loading branches' : 'Switch branch'}
          variant="secondary"
          loading={loading}
          disabled={loading}
          onPress={() => void load()}
        />
      )}
      {error ? (
        <AppText accessibilityRole="alert" variant="subhead" tone="danger">
          {error}
        </AppText>
      ) : null}
    </Card>
  );
}

export function BranchSwitchCard() {
  const { session } = useAuth();
  return session.user?.permissions?.includes(PermissionKeys.CanSwitchBranch) ? (
    <BranchSwitchFields />
  ) : null;
}
