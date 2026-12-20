import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { useAuth } from '../hooks/useAuth';

const LiveContext = createContext(null);
const MAX_NOTIFICATIONS = 10;
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api';

function readStoredNotifications(userId) {
  if (!userId) return [];
  try {
    const raw = localStorage.getItem(`sc_notifications_${userId}`);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.slice(0, MAX_NOTIFICATIONS) : [];
  } catch {
    return [];
  }
}

export function LiveProvider({ children }) {
  const { user, token, isAuthenticated } = useAuth();
  const queryClient = useQueryClient();
  const userId = user?.id;

  const [notifications, setNotifications] = useState(() => readStoredNotifications(userId));
  const [sseConnected, setSseConnected] = useState(false);
  const [lastEventAt, setLastEventAt] = useState(null);
  const recentKeysRef = useRef(new Map());

  const [liveStatus, setLiveStatus] = useState({
    active: false,
    updatedAt: null,
    isFetching: false,
    onRefresh: null,
  });

  useEffect(() => {
    setNotifications(readStoredNotifications(userId));
  }, [userId]);

  useEffect(() => {
    if (!userId) return;
    try {
      localStorage.setItem(`sc_notifications_${userId}`, JSON.stringify(notifications));
    } catch {
      // Ignore storage quota errors.
    }
  }, [userId, notifications]);

  const shouldEmitEvent = useCallback((dedupeKey) => {
    const now = Date.now();
    const lastSeen = recentKeysRef.current.get(dedupeKey);
    if (lastSeen && now - lastSeen < 5000) {
      return false;
    }
    recentKeysRef.current.set(dedupeKey, now);
    for (const [key, ts] of recentKeysRef.current.entries()) {
      if (now - ts > 15000) {
        recentKeysRef.current.delete(key);
      }
    }
    return true;
  }, []);

  const addNotifications = useCallback((items) => {
    if (!items || items.length === 0) return;
    setNotifications((prev) => [...items, ...prev].slice(0, MAX_NOTIFICATIONS));
  }, []);

  useEffect(() => {
    if (!isAuthenticated || !token) {
      setSseConnected(false);
      return undefined;
    }

    const streamUrl = `${API_BASE_URL}/events/stream?token=${encodeURIComponent(token)}`;
    const eventSource = new EventSource(streamUrl);

    eventSource.addEventListener('connected', () => {
      setSseConnected(true);
      setLastEventAt(Date.now());
    });

    eventSource.addEventListener('complaint-update', (event) => {
      try {
        const payload = JSON.parse(event.data);
        setLastEventAt(Date.now());

        queryClient.invalidateQueries({ queryKey: ['citizen-summary'] });
        queryClient.invalidateQueries({ queryKey: ['citizen-complaints-live'] });
        queryClient.invalidateQueries({ queryKey: ['citizen-complaints-table'] });
        queryClient.invalidateQueries({ queryKey: ['my-complaints'] });
        queryClient.invalidateQueries({ queryKey: ['officer-summary'] });
        queryClient.invalidateQueries({ queryKey: ['officer-complaints'] });
        queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
        queryClient.invalidateQueries({ queryKey: ['admin-complaints'] });
        queryClient.invalidateQueries({ queryKey: ['admin-escalated'] });
        queryClient.invalidateQueries({ queryKey: ['admin-officer-performance'] });
        queryClient.invalidateQueries({ queryKey: ['admin-officers'] });
        if (payload.complaintId) {
          queryClient.invalidateQueries({ queryKey: ['complaint-detail', String(payload.complaintId)] });
          queryClient.invalidateQueries({ queryKey: ['complaint-detail-mini', payload.complaintId] });
        }

        const dedupeKey = `${payload.complaintId}-${payload.status}-${payload.type}`;
        if (shouldEmitEvent(dedupeKey)) {
          if (payload.message) {
            toast.success(payload.message);
          }
          addNotifications([
            {
              id: `${dedupeKey}-${Date.now()}`,
              complaintId: payload.complaintId,
              trackingId: payload.trackingId,
              newStatus: payload.status,
              message: payload.message,
              timestamp: payload.timestamp || new Date().toISOString(),
              read: false,
            },
          ]);
        }
      } catch {
        // Ignore malformed SSE frames.
      }
    });

    eventSource.onerror = () => {
      setSseConnected(false);
    };

    return () => {
      setSseConnected(false);
      eventSource.close();
    };
  }, [isAuthenticated, token, queryClient, addNotifications, shouldEmitEvent]);

  const markAllAsRead = useCallback(() => {
    setNotifications((prev) => prev.map((item) => ({ ...item, read: true })));
  }, []);

  const unreadCount = useMemo(
    () => notifications.filter((item) => !item.read).length,
    [notifications]
  );

  const effectiveLiveStatus = useMemo(
    () => ({
      ...liveStatus,
      active: liveStatus.active || sseConnected,
      sseConnected,
      updatedAt:
        Math.max(liveStatus.updatedAt || 0, lastEventAt || 0) || null,
    }),
    [liveStatus, sseConnected, lastEventAt]
  );

  const value = useMemo(
    () => ({
      notifications,
      unreadCount,
      addNotifications,
      markAllAsRead,
      liveStatus: effectiveLiveStatus,
      setLiveStatus,
      shouldEmitEvent,
    }),
    [notifications, unreadCount, addNotifications, markAllAsRead, effectiveLiveStatus, shouldEmitEvent]
  );

  return <LiveContext.Provider value={value}>{children}</LiveContext.Provider>;
}

export function useLive() {
  const ctx = useContext(LiveContext);
  if (!ctx) {
    throw new Error('useLive must be used within LiveProvider');
  }
  return ctx;
}
