import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Clock,
  RefreshCw,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { complaintApi } from '../api/complaintApi';
import { dashboardApi } from '../api/dashboardApi';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { EmptyState } from '../components/EmptyState';
import { PageHeader } from '../components/PageHeader';
import { PriorityBadge } from '../components/PriorityBadge';
import { RelativeTime } from '../components/RelativeTime';
import { ResolveComplaintModal } from '../components/ResolveComplaintModal';
import { SkeletonCard } from '../components/Skeleton';
import { SlaChip } from '../components/SlaChip';
import { StatCard } from '../components/StatCard';
import { StatusBadge } from '../components/StatusBadge';
import { useLive } from '../context/LiveContext';
import { useAuth } from '../hooks/useAuth';
import { formatTodayDate } from '../utils/dateUtils';
import { extractApiErrorMessage } from '../utils/validators';

const POLL_INTERVAL_MS = 15000;

export function OfficerHomePage() {
  const { user } = useAuth();
  const { setLiveStatus } = useLive();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [startingId, setStartingId] = useState(null);
  const [resolveTarget, setResolveTarget] = useState(null);

  const firstName = user?.name ? user.name.trim().split(/\s+/)[0] : 'Officer';

  const summaryQuery = useQuery({
    queryKey: ['officer-summary'],
    queryFn: dashboardApi.getMySummary,
    refetchInterval: POLL_INTERVAL_MS,
    refetchIntervalInBackground: false,
    placeholderData: keepPreviousData,
  });

  const urgentQuery = useQuery({
    queryKey: ['officer-complaints', 'urgent'],
    queryFn: () => complaintApi.getOfficerComplaints({ page: 0, size: 10 }),
    refetchInterval: POLL_INTERVAL_MS,
    refetchIntervalInBackground: false,
    placeholderData: keepPreviousData,
  });

  const handleRefresh = useCallback(() => {
    summaryQuery.refetch();
    urgentQuery.refetch();
  }, [summaryQuery, urgentQuery]);

  const latestUpdatedAt = Math.max(
    summaryQuery.dataUpdatedAt || 0,
    urgentQuery.dataUpdatedAt || 0
  );

  useEffect(() => {
    setLiveStatus({
      active: true,
      updatedAt: latestUpdatedAt || null,
      isFetching: summaryQuery.isFetching || urgentQuery.isFetching,
      onRefresh: handleRefresh,
    });
  }, [latestUpdatedAt, summaryQuery.isFetching, urgentQuery.isFetching, handleRefresh, setLiveStatus]);

  useEffect(() => {
    return () => {
      setLiveStatus({
        active: false,
        updatedAt: null,
        isFetching: false,
        onRefresh: null,
      });
    };
  }, [setLiveStatus]);

  async function handleStartWork(complaint) {
    setStartingId(complaint.id);
    try {
      await complaintApi.updateStatus(complaint.id, {
        newStatus: 'IN_PROGRESS',
        remarks: 'Field inspection started',
      });
      toast.success(`${complaint.trackingId} moved to In progress`);
      queryClient.invalidateQueries({ queryKey: ['officer-summary'] });
      queryClient.invalidateQueries({ queryKey: ['officer-complaints'] });
    } catch (error) {
      toast.error(extractApiErrorMessage(error, 'Unable to update status'));
    } finally {
      setStartingId(null);
    }
  }

  const byStatus = summaryQuery.data?.byStatus || {};
  const urgentTasks = (urgentQuery.data?.content || [])
    .filter((c) => c.status !== 'RESOLVED')
    .slice(0, 5);

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Hello, ${firstName}`}
        subtitle={`${formatTodayDate()}${user?.departmentName ? ` · ${user.departmentName} Department` : ''}`}
        actions={
          <Button variant="accent" onClick={() => navigate('/officer/tasks')}>
            <ClipboardList className="h-[18px] w-[18px]" strokeWidth={1.75} />
            <span>My tasks</span>
          </Button>
        }
      />

      {summaryQuery.isLoading ? (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard
            icon={ClipboardList}
            label="Assigned"
            value={byStatus.ASSIGNED || 0}
            helper="Awaiting start"
            tone="navy"
          />
          <StatCard
            icon={Clock}
            label="In progress"
            value={byStatus.IN_PROGRESS || 0}
            helper="Active fieldwork"
            tone="amber"
          />
          <StatCard
            icon={CheckCircle2}
            label="Resolved"
            value={byStatus.RESOLVED || 0}
            helper="Completed complaints"
            tone="emerald"
          />
          <StatCard
            icon={AlertTriangle}
            label="Overdue"
            value={summaryQuery.data?.overdueCount ?? 0}
            helper="Past SLA deadline"
            tone={(summaryQuery.data?.overdueCount ?? 0) > 0 ? 'red' : 'emerald'}
          />
        </div>
      )}

      <Card
        title="Urgent tasks"
        subtitle="Top 5 open tasks ordered by nearest SLA deadline"
        action={
          <Link to="/officer/tasks" className="text-[13px] font-medium text-navy hover:underline">
            View all tasks
          </Link>
        }
      >
        {urgentQuery.isError ? (
          <div className="py-6 text-center">
            <AlertCircle className="mx-auto h-6 w-6 text-red-600" strokeWidth={1.75} />
            <p className="mt-2 text-sm text-slate-700">
              {extractApiErrorMessage(urgentQuery.error, 'Unable to load urgent tasks')}
            </p>
            <div className="mt-3">
              <Button type="button" variant="secondary" size="sm" onClick={() => urgentQuery.refetch()}>
                <RefreshCw className="h-4 w-4" strokeWidth={1.75} />
                <span>Retry</span>
              </Button>
            </div>
          </div>
        ) : urgentQuery.isLoading ? (
          <div className="space-y-3">
            <SkeletonCard />
            <SkeletonCard />
          </div>
        ) : urgentTasks.length === 0 ? (
          <EmptyState
            icon={CheckCircle2}
            title="No urgent tasks"
            text="All assigned tasks are currently resolved."
          />
        ) : (
          <div className="space-y-3">
            {urgentTasks.map((task) => (
              <div
                key={task.id}
                className={`flex flex-col justify-between gap-4 rounded-lg border border-bordergray bg-white p-4 sm:flex-row sm:items-center ${
                  task.escalated ? 'border-l-4 border-l-accent bg-amber-50/30' : ''
                }`}
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-navy">
                      {task.trackingId}
                    </span>
                    <StatusBadge status={task.status} />
                    <PriorityBadge priority={task.priority} />
                    <SlaChip slaDeadline={task.slaDeadline} status={task.status} />
                  </div>
                  <p className="truncate text-sm font-semibold text-slate-900">{task.title}</p>
                  <p className="truncate text-[13px] text-slate-500">
                    {task.category} · {task.address} · Submitted <RelativeTime date={task.createdAt} />
                  </p>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  {task.status === 'ASSIGNED' && (
                    <Button
                      type="button"
                      size="sm"
                      variant="primary"
                      loading={startingId === task.id}
                      onClick={() => handleStartWork(task)}
                    >
                      Start work
                    </Button>
                  )}
                  {(task.status === 'IN_PROGRESS' || task.status === 'ESCALATED') && (
                    <Button
                      type="button"
                      size="sm"
                      variant="accent"
                      onClick={() => setResolveTarget(task)}
                    >
                      Mark as resolved
                    </Button>
                  )}
                  <Link
                    to={`/officer/tasks/${task.id}`}
                    className="inline-flex items-center gap-1 rounded-md border border-bordergray bg-white px-3 py-1.5 text-[13px] font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <span>Details</span>
                    <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <ResolveComplaintModal
        complaint={resolveTarget}
        open={Boolean(resolveTarget)}
        onClose={() => setResolveTarget(null)}
      />
    </div>
  );
}
