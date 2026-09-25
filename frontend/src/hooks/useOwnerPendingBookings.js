import { useQuery } from '@tanstack/react-query';
import { appointmentsApi } from '../api/appointments';

// Pending bookings across every shop and standalone service the owner has.
// Polls so the sidebar badge picks up new requests while the dashboard is open.
export function useOwnerPendingBookings({ enabled = true } = {}) {
  const query = useQuery({
    queryKey: ['owner-pending-bookings'],
    enabled,
    staleTime: 15000,
    refetchInterval: 30000,
    queryFn: async () => {
      const response = await appointmentsApi.getOwnerPendingCount();
      return response.data?.pending || 0;
    },
  });

  return { ...query, pending: query.data || 0 };
}
