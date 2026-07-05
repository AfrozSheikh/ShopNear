import { useQuery } from '@tanstack/react-query';
import { shopsApi } from '../api/shops';

const DEFAULT_SUMMARY = {
  orders: 0,
  appointments: 0,
  customerCredit: 0,
  services: 0,
  total: 0,
};

export function useShopPendingSummary(shopId) {
  const query = useQuery({
    queryKey: ['shop-pending-summary', shopId],
    enabled: Boolean(shopId),
    staleTime: 30000,
    queryFn: async () => {
      const response = await shopsApi.getShopPendingSummary(shopId);
      return response.data?.summary || DEFAULT_SUMMARY;
    },
  });

  return {
    ...query,
    summary: query.data || DEFAULT_SUMMARY,
  };
}

