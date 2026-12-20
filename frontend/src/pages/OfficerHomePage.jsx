import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Clock,
  Play,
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

  const queueQuery = useQuery({
    queryKey: ['officer-complaints', 'overview'],
    queryFn: () => complaintApi.getOfficerComplaints({ page: 0, size: 20 }),
    refetchInterval: POLL_INTERVAL_MS,
    refetchIntervalInBackground: false,
    placeholderData: keepPreviousData,
  });

  const handleRefresh = useCallback(() => {
    summaryQuery.refetch();
    queueQuery.refetch();
  }, [summaryQuery, queueQuery]);

  const latestUpdatedAt = Math.max(
    summaryQuery.dataUpdatedAt || 0,
    queueQuery.dataUpdatedAt || 0
  );

  useEffect(() => {
    setLiveStatus({
      active: true,
      updatedAt: latestUpdatedAt || null,
      isFetching: summaryQuery.isFetching || queueQuery.isFetching,
      onRefresh: handleRefresh,
    });
  }, [latestUpdatedAt, summaryQuery.isFetching, queueQuery.isFetching, handleRefresh, setLiveStatus]);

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
  const activeQueue = (queueQuery.data?.content || []).filter((c) => c.status !== 'RESOLVED');

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Hello, ${firstName}`}
        subtitle={`${formatTodayDate()}${user?.departmentName ? ` · ${user.departmentName} Department` : ''}`}
        actions={
          <Button variant="accent" onClick={() => navigate('/officer/complaints')}>
            <ClipboardList className="h-[18px] w-[18px]" strokeWidth={1.75} />
            <span>Open assigned queue</span>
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
            label="Total assigned"
            value={summaryQuery.data?.totalComplaints ?? 0}
            helper="All assigned complaints"
            tone="navy"
          />
          <StatCard
            icon={Clock}
            label="Pending start"
            value={byStatus.ASSIGNED || 0}
            helper="Awaiting field inspection"
            tone="navy"
          />
          <StatCard
            icon={Play}
            label="In progress"
            value={byStatus.IN_PROGRESS || 0}
            helper="Active work underway"
            tone="amber"
          />
          <StatCard
            icon={AlertTriangle}
            label="Overdue SLA"
            value={summaryQuery.data?.overdueCount ?? 0}
            helper="Require immediate action"
            tone={(summaryQuery.data?.overdueCount ?? 0) > 0 ? 'red' : 'emerald'}
          />
        </div>
      )}

      <Card
        title={`Priority queue (${activeQueue.length})`}
        subtitle="Ordered by nearest SLA deadline"
        action={
          <Link to="/officer/complaints" className="text-[13px] font-medium text-navy hover:underline">
            View all
          </Link>
        }
      >
        {queueQuery.isLoading ? (
          <div className="grid gap-4 md:grid-cols-2">
            <SkeletonCard />
            <SkeletonCard />
          </div>
        ) : activeQueue.length === 0 ? (
          <EmptyState
            icon={CheckCircle2}
            title="Queue is clear"
            text="No open complaints are currently assigned to you."
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {activeQueue.slice(0, 6).map((complaint) => (
              <div
                key={complaint.id}
                className="flex flex-col justify-between rounded-lg border border-bordergray bg-canvas/40 p-5"
              >
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-navy">
                      {complaint.trackingId}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <PriorityBadge priority={complaint.priority} />
                      <StatusBadge status={complaint.status} />
                    </div>
                  </div>

                  <h3 className="text-sm font-semibold text-slate-900">{complaint.title}</h3>
                  <p className="text-[13px] text-slate-600">{complaint.address}</p>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-slate-500">
                    <SlaChip slaDeadline={complaint.slaDeadline} status={complaint.status} />
                    <span>
                      Submitted <RelativeTime date={complaint.createdAt} />
                    </span>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-bordergray pt-3">
                  <div className="flex items-center gap-2">
                    {complaint.status === 'ASSIGNED' && (
                      <Button
                        type="button"
                        size="sm"
                        variant="primary"
                        loading={startingId === complaint.id}
                        onClick={() => handleStartWork(complaint)}
                      >
                        Start work
                      </Button>
                    )}
                    {(complaint.status === 'IN_PROGRESS' || complaint.status === 'ESCALATED') && (
                      <Button
                        type="button"
                        size="sm"
                        variant="accent"
                        onClick={() => setResolveTarget(complaint)}
                      >
                        Mark resolved
                      </Button>
                    )}
                  </div>
                  <Link
                    to={`/officer/complaints/${complaint.id}`}
                    className="inline-flex items-center gap-1 text-[13px] font-medium text-navy hover:underline"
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
