import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../hooks/useAuth';

const LiveContext = createContext(null);
const MAX_NOTIFICATIONS = 10;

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
  const { user } = useAuth();
  const userId = user?.id;

  const [notifications, setNotifications] = useState(() => readStoredNotifications(userId));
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

  const addNotifications = useCallback((items) => {
    if (!items || items.length === 0) return;
    setNotifications((prev) => [...items, ...prev].slice(0, MAX_NOTIFICATIONS));
  }, []);

  const markAllAsRead = useCallback(() => {
    setNotifications((prev) => prev.map((item) => ({ ...item, read: true })));
  }, []);

  const unreadCount = useMemo(
    () => notifications.filter((item) => !item.read).length,
    [notifications]
  );

  const value = useMemo(
    () => ({
      notifications,
      unreadCount,
      addNotifications,
      markAllAsRead,
      liveStatus,
      setLiveStatus,
    }),
    [notifications, unreadCount, addNotifications, markAllAsRead, liveStatus]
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
