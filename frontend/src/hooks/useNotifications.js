import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { notificationsApi } from '../api/notifications';
import { useAuth } from '../context/AuthContext';

const EMPTY = {
  notifications: [],
  unreadCount: 0,
  pagination: { page: 1, limit: 20, total: 0, pages: 1 },
};

// How often the dashboard checks for new notifications. With no push transport
// this poll IS the delivery mechanism, so it needs to be reasonably brisk.
// Note: browsers throttle timers in background tabs, so a backgrounded tab may
// check closer to once a minute.
export const POLL_INTERVAL = 20000;

/**
 * The shared notification feed. One poll drives the bell badge, the dropdown
 * contents, the browser alerts and the live orders refresh, so the dashboard
 * makes a single request per interval rather than one per consumer.
 */
export function useNotificationFeed() {
  const { isAuthenticated } = useAuth();

  const query = useQuery({
    queryKey: ['notifications', 'feed'],
    enabled: isAuthenticated,
    queryFn: async () => {
      const response = await notificationsApi.getNotifications({ limit: 10 });
      return response.data || EMPTY;
    },
    refetchInterval: POLL_INTERVAL,
    // Keep polling while the tab is not focused, so an owner working in
    // another tab still gets alerted.
    refetchIntervalInBackground: true,
    // Override the global defaults (refetchOnWindowFocus:false, staleTime:5min)
    // which would otherwise leave the bell stale.
    refetchOnWindowFocus: true,
    staleTime: 0,
    retry: false,
  });

  return {
    ...query,
    notifications: query.data?.notifications || [],
    unreadCount: query.data?.unreadCount ?? 0,
  };
}

/** Filtered list for the full notifications page. */
export function useNotifications(filter = 'all') {
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['notifications', 'list', filter],
    enabled: isAuthenticated,
    queryFn: async () => {
      const response = await notificationsApi.getNotifications({ type: filter });
      return response.data || EMPTY;
    },
    refetchInterval: POLL_INTERVAL,
    refetchOnWindowFocus: true,
    staleTime: 0,
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['notifications'] });
  };

  const markAsRead = useMutation({
    mutationFn: (id) => notificationsApi.markAsRead(id),
    onSuccess: invalidate,
  });

  const markAllAsRead = useMutation({
    mutationFn: () => notificationsApi.markAllAsRead(),
    onSuccess: invalidate,
  });

  const clearAll = useMutation({
    mutationFn: () => notificationsApi.clearAll(),
    onSuccess: invalidate,
  });

  return {
    ...query,
    notifications: query.data?.notifications || [],
    unreadCount: query.data?.unreadCount ?? 0,
    markAsRead,
    markAllAsRead,
    clearAll,
    invalidate,
  };
}

/** Mutations bound to the shared feed, for the bell dropdown. */
export function useNotificationActions() {
  const queryClient = useQueryClient();

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['notifications'] });
  };

  return {
    markAsRead: useMutation({
      mutationFn: (id) => notificationsApi.markAsRead(id),
      onSuccess: invalidate,
    }),
    markAllAsRead: useMutation({
      mutationFn: () => notificationsApi.markAllAsRead(),
      onSuccess: invalidate,
    }),
    clearAll: useMutation({
      mutationFn: () => notificationsApi.clearAll(),
      onSuccess: invalidate,
    }),
  };
}
