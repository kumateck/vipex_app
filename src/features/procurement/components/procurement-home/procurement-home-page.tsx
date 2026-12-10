import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { PermissionGuard } from '@/components/permissions/permission-guard';
import { FormSection, ListPage } from '@/shared/layout';
import { PROCUREMENT_HOME_GROUPS } from './procurement-home-links';

export function ProcurementHomePage() {
  return (
    <ListPage title="Procurement" description="Choose a procurement workflow.">
      {PROCUREMENT_HOME_GROUPS.map((group) => (
        <FormSection key={group.title} title={group.title} columns={1}>
          <div className="flex flex-wrap gap-2">
            {group.links.map((link) => (
              <PermissionGuard key={link.to} permissionKey={link.permission}>
                <Button asChild variant={link.primary ? 'default' : 'outline'}>
                  <Link to={link.to}>{link.label}</Link>
                </Button>
              </PermissionGuard>
            ))}
          </div>
        </FormSection>
      ))}
    </ListPage>
  );
}
