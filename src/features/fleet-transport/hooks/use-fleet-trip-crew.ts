import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { EmploymentStatus } from '@/db/schemas/enums';
import { useListEmployeeOptionsQuery } from '@/features/hr';
import { getErrorMessage } from '@/lib/TheAduseiErrorResponse';
import {
  useAssignFleetTripCrewMutation,
  useGetFleetTripQuery,
  useListFleetTripCrewQuery,
} from '../api/fleet-transport.api';

const LIST = '/fleet-transport/trips';

/** Crew selection for a trip: active employees, current crew preselected, driver excluded. */
export function useFleetTripCrew() {
  const navigate = useNavigate();
  const { id: tripId = '' } = useParams<{ id: string }>();
  const trip = useGetFleetTripQuery(tripId, { skip: !tripId });
  const crew = useListFleetTripCrewQuery({ id: tripId }, { skip: !tripId });
  const { data: employeeOptions = [] } = useListEmployeeOptionsQuery({
    status: EmploymentStatus.ACTIVE,
  });
  const [selected, setSelected] = useState<string[]>([]);
  const [assignCrew, { isLoading: saving }] = useAssignFleetTripCrewMutation();

  useEffect(() => {
    setSelected((crew.data ?? []).map((item) => item.employeeId));
  }, [crew.data]);

  const employees = useMemo(
    () => employeeOptions.filter((item) => item.employmentStatus === EmploymentStatus.ACTIVE),
    [employeeOptions],
  );

  const toggle = (employeeId: string, checked: boolean) =>
    setSelected((current) => {
      if (checked) return current.includes(employeeId) ? current : [...current, employeeId];
      return current.filter((id) => id !== employeeId);
    });

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!tripId) return;
    try {
      await assignCrew({ id: tripId, crewEmployeeIds: selected }).unwrap();
      toast.success('Trip crew updated');
      navigate(LIST);
    } catch (error) {
      toast.error(getErrorMessage(error, '') || 'Failed to update trip crew');
    }
  };

  return {
    tripId,
    trip,
    loading: trip.isLoading || crew.isLoading,
    employees,
    selected,
    toggle,
    saving,
    submit,
    cancel: () => navigate(LIST),
  };
}
