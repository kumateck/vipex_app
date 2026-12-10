import { EllipsisVertical } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { StackedCell } from '@/shared/datatable';
import type { Employee } from '../../api/hr.api';

/** Employee group: photo, then Name, Staff no. and Email as labelled lines. */
export function EmployeeIdentityCell({ employee }: { employee: Employee }) {
  return (
    <div className="flex min-w-0 items-start gap-2">
      <Avatar className="h-8 w-8">
        <AvatarImage src={employee.profileImageUrl ?? undefined} alt={employee.displayName} />
        <AvatarFallback>{employee.displayName.slice(0, 1).toUpperCase()}</AvatarFallback>
      </Avatar>
      <StackedCell
        lines={[
          { label: 'Name', value: employee.displayName, strong: true },
          { label: 'Staff no.', value: employee.employeeNumber },
          employee.email ? { label: 'Email', value: employee.email } : null,
        ]}
      />
    </div>
  );
}

/** Position group: job title and department. */
export function EmployeePositionCell({ employee }: { employee: Employee }) {
  return (
    <StackedCell
      lines={[
        { label: 'Title', value: employee.jobTitleName ?? 'No job title', strong: true },
        { label: 'Department', value: employee.departmentName ?? 'No department' },
      ]}
    />
  );
}

/** Assignment group: branch and reporting line. */
export function EmployeeAssignmentCell({
  employee,
  reportingTitle,
}: {
  employee: Employee;
  reportingTitle: string;
}) {
  return (
    <StackedCell
      lines={[
        { label: 'Branch', value: employee.branchName ?? 'No branch', strong: true },
        { label: 'Reports to', value: reportingTitle },
      ]}
    />
  );
}

export function EmployeeAccountBadge({ linked }: { linked: boolean }) {
  return linked ? (
    <Badge
      variant="outline"
      className="border-status-success/30 bg-status-success-surface text-status-success"
    >
      Linked
    </Badge>
  ) : (
    <Badge
      variant="outline"
      className="border-status-warning/30 bg-status-warning-surface text-status-warning"
    >
      Not linked
    </Badge>
  );
}

export function EmployeeActionsCell({
  employee,
  onCreateUser,
}: {
  employee: Employee;
  onCreateUser: (employee: Employee) => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="icon"
          className="h-8 w-8"
          aria-label={`Actions for ${employee.displayName}`}
        >
          <EllipsisVertical className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem asChild>
          <Link to={`/hr/employees/edit/${employee.id}`}>Edit</Link>
        </DropdownMenuItem>
        {!employee.hasUserAccount ? (
          <DropdownMenuItem disabled={!employee.email} onClick={() => onCreateUser(employee)}>
            Create user
          </DropdownMenuItem>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
