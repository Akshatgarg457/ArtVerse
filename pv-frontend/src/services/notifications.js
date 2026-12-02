import api from './api';

function unwrap(response) {
  return response.data?.data ?? response.data;
}

function mapPage(page = {}) {
  return {
    content: page.content ?? [],
    number: page.page ?? page.number ?? 0,
    totalPages: page.totalPages ?? 0,
    totalElements: page.totalElements ?? 0,
  };
}

export async function fetchNotifications({ unreadOnly = false, page = 0, size = 20, signal } = {}) {
  const { data } = await api.get('/notifications', {
    params: { unreadOnly, page, size },
    signal,
  });
  return mapPage(unwrap({ data }));
}

export async function fetchUnreadCount({ signal } = {}) {
  const { data } = await api.get('/notifications/unread-count', { signal });
  return Number(unwrap({ data })) || 0;
}

export async function markNotificationRead(notificationId) {
  await api.post(`/notifications/${notificationId}/read`);
}

export async function markAllNotificationsRead() {
  await api.post('/notifications/read-all');
}
