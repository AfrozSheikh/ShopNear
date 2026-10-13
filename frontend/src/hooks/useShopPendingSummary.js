import { useQuery } from '@tanstack/react-query';
import { shopsApi } from '../api/shops';
import { POLL_INTERVAL } from './useNotifications';
import { useLiveOrderEvents } from './useLiveOrderEvents';

const DEFAULT_SUMMARY = {
  orders: 0,
  newOrders: 0,
  appointments: 0,
  customerCredit: 0,
  services: 0,
  total: 0,
};

export function useShopPendingSummary(shopId) {
  const query = useQuery({
    queryKey: ['shop-pending-summary', shopId],
    enabled: Boolean(shopId),
    staleTime: 0,
    // Polled like the notification feed, so the sidebar's "new orders" badge
    // appears (and clears) on any dashboard page, not only on the orders page.
    refetchInterval: POLL_INTERVAL,
    refetchIntervalInBackground: true,
    refetchOnWindowFocus: true,
    queryFn: async () => {
      const response = await shopsApi.getShopPendingSummary(shopId);
      return { ...DEFAULT_SUMMARY, ...response.data?.summary };
    },
  });

  // A new-order notification refreshes the counts straight away.
  useLiveOrderEvents(shopId);

  return {
    ...query,
    summary: query.data || DEFAULT_SUMMARY,
  };
}
