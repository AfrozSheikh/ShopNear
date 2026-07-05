import { useQuery } from '@tanstack/react-query';
import { shopsApi } from '../api/shops';

export function useShop(shopId) {
  return useQuery({
    queryKey: ['shop', shopId],
    enabled: Boolean(shopId),
    staleTime: 60000,
    queryFn: async () => {
      const res = await shopsApi.getShopById(shopId);
      return res.data.shop;
    },
  });
}

