import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, CheckCheck, Mail, MailOpen } from 'lucide-react';
import { getNotifications, markAllNotificationsRead, markNotificationRead } from '../../api/notifications';
import { EmptyState } from '../../components/EmptyState';
import { Loading } from '../../components/Loading';
import { formatDateTime } from '../../lib/date';
import type { Notification } from '../../lib/types';

export default function NotificationsPage() {
  const queryClient = useQueryClient();

  const notifications = useQuery({ queryKey: ['notifications'], queryFn: getNotifications });

  const markOne = useMutation({
    mutationFn: (id: number) => markNotificationRead(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const markAll = useMutation({
    mutationFn: markAllNotificationsRead,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const list = notifications.data ?? [];
  const unread = list.filter((n) => !n.read_at).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-text">Notifications</h1>
          <p className="mt-1 text-sm text-text-secondary">
            {unread > 0 ? `${unread} unread` : 'You’re all caught up'}
          </p>
        </div>
        {unread > 0 && (
          <button
            onClick={() => markAll.mutate()}
            disabled={markAll.isPending}
            className="flex items-center gap-2 rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-text-secondary transition hover:bg-gray-50 disabled:opacity-50"
          >
            <CheckCheck className="h-4 w-4" /> Mark all read
          </button>
        )}
      </div>

      {notifications.isPending ? (
        <Loading />
      ) : list.length === 0 ? (
        <EmptyState
          title="No notifications"
          description="Leave approvals, task assignments and meeting invites will show up here."
          icon={Bell}
        />
      ) : (
        <div className="space-y-2">
          {list.map((n: Notification) => (
            <button
              key={n.id}
              onClick={() => !n.read_at && markOne.mutate(n.id)}
              disabled={!!n.read_at}
              className={`flex w-full items-start gap-3 rounded-xl border border-gray-200 p-4 text-left transition ${
                n.read_at ? 'bg-card' : 'bg-sky-50/60 hover:bg-sky-50'
              }`}
            >
              <div
                className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                  n.read_at ? 'bg-gray-100 text-gray-400' : 'bg-primary/10 text-primary'
                }`}
              >
                {n.read_at ? <Mail className="h-4 w-4" /> : <MailOpen className="h-4 w-4" />}
              </div>
              <div className="min-w-0 flex-1">
                <p className={`text-sm text-text ${n.read_at ? '' : 'font-semibold'}`}>{n.title}</p>
                {n.body && <p className="mt-0.5 text-sm text-text-secondary">{n.body}</p>}
                <p className="mt-1 text-xs text-text-secondary">{formatDateTime(n.created_at)}</p>
              </div>
              {!n.read_at && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
