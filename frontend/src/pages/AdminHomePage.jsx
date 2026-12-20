import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Clock,
  PlayCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../api/adminApi';
import { dashboardApi } from '../api/dashboardApi';
import { lookupApi } from '../api/lookupApi';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { DataTable } from '../components/DataTable';
import { PageHeader } from '../components/PageHeader';
import { Select } from '../components/Select';
import { SkeletonCard } from '../components/Skeleton';
import { StatCard } from '../components/StatCard';
import { useLive } from '../context/LiveContext';
import { useAuth } from '../hooks/useAuth';
import { formatStatusLabel } from '../utils/dateUtils';
import { extractApiErrorMessage } from '../utils/validators';

const POLL_INTERVAL_MS = 15000;

export function AdminHomePage() {
  const { user, isSuperAdmin } = useAuth();
  const { setLiveStatus } = useLive();
  const queryClient = useQueryClient();

  const [stateId, setStateId] = useState('');
  const [runningEscalation, setRunningEscalation] = useState(false);

  const statesQuery = useQuery({
    queryKey: ['states'],
    queryFn: lookupApi.getStates,
    enabled: isSuperAdmin,
  });

  const scopedParams = useMemo(
    () => (isSuperAdmin && stateId ? { stateId: Number(stateId) } : undefined),
    [isSuperAdmin, stateId]
  );

  const statsQuery = useQuery({
    queryKey: ['admin-stats', stateId],
    queryFn: () => dashboardApi.getStats(scopedParams),
    refetchInterval: POLL_INTERVAL_MS,
    refetchIntervalInBackground: false,
    placeholderData: keepPreviousData,
  });

  const performanceQuery = useQuery({
    queryKey: ['admin-officer-performance', stateId],
    queryFn: () => dashboardApi.getOfficerPerformance(scopedParams),
    refetchInterval: POLL_INTERVAL_MS,
    refetchIntervalInBackground: false,
    placeholderData: keepPreviousData,
  });

  const handleRefresh = useCallback(() => {
    statsQuery.refetch();
    performanceQuery.refetch();
  }, [statsQuery, performanceQuery]);

  const latestUpdatedAt = Math.max(
    statsQuery.dataUpdatedAt || 0,
    performanceQuery.dataUpdatedAt || 0
  );

  useEffect(() => {
    setLiveStatus({
      active: true,
      updatedAt: latestUpdatedAt || null,
      isFetching: statsQuery.isFetching || performanceQuery.isFetching,
      onRefresh: handleRefresh,
    });
  }, [latestUpdatedAt, statsQuery.isFetching, performanceQuery.isFetching, handleRefresh, setLiveStatus]);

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

  async function handleRunEscalation() {
    setRunningEscalation(true);
    try {
      const res = await adminApi.runEscalation();
      toast.success(`SLA job: checked ${res.checked}, escalated ${res.escalated}`);
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
      queryClient.invalidateQueries({ queryKey: ['admin-complaints'] });
      queryClient.invalidateQueries({ queryKey: ['admin-escalated'] });
      queryClient.invalidateQueries({ queryKey: ['admin-officer-performance'] });
    } catch (error) {
      toast.error(extractApiErrorMessage(error, 'Failed to run SLA escalation'));
    } finally {
      setRunningEscalation(false);
    }
  }

  const stats = statsQuery.data;
  const totalComplaints = stats?.totalComplaints ?? 0;
  const byStatus = stats?.byStatus || {};
  const byPriority = stats?.byPriority || {};
  const byDepartment = stats?.byDepartment || [];
  const trend = stats?.last30DaysTrend || [];
  const maxTrendValue = useMemo(
    () => Math.max(1, ...trend.map((d) => Math.max(d.created, d.resolved))),
    [trend]
  );

  const stateOptions = (statesQuery.data || []).map((s) => ({
    value: String(s.id),
    label: s.name,
  }));

  const officerColumns = [
    {
      key: 'name',
      header: 'Officer',
      render: (row) => (
        <div>
          <p className="font-medium text-slate-900">{row.name}</p>
          <p className="text-[13px] text-slate-500">{row.department || '-'}</p>
        </div>
      ),
    },
    { key: 'assignedCount', header: 'Assigned' },
    { key: 'resolvedCount', header: 'Resolved' },
    { key: 'currentlyOpenCount', header: 'Open' },
    {
      key: 'overdueCount',
      header: 'Overdue',
      render: (row) => (
        <span className={row.overdueCount > 0 ? 'font-medium text-red-600' : 'text-slate-600'}>
          {row.overdueCount}
        </span>
      ),
    },
    {
      key: 'avgResolutionHours',
      header: 'Avg hours',
      render: (row) => <span>{row.avgResolutionHours}h</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Operations Dashboard"
        subtitle={
          isSuperAdmin
            ? 'Cross-state civic complaint monitoring and SLA overview'
            : `${user?.stateName || 'State'} administration overview`
        }
        actions={
          <div className="flex flex-wrap items-center gap-3">
            {isSuperAdmin && (
              <div className="w-44">
                <Select
                  aria-label="Filter dashboard by state"
                  placeholder="All states"
                  options={stateOptions}
                  value={stateId}
                  onChange={(e) => setStateId(e.target.value)}
                />
              </div>
            )}
            {isSuperAdmin && (
              <Button
                type="button"
                variant="accent"
                loading={runningEscalation}
                onClick={handleRunEscalation}
              >
                <PlayCircle className="h-[18px] w-[18px]" strokeWidth={1.75} />
                <span>Run SLA check</span>
              </Button>
            )}
          </div>
        }
      />

      {statsQuery.isLoading ? (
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
            label="Total complaints"
            value={totalComplaints}
            helper="Across selected scope"
            tone="navy"
          />
          <StatCard
            icon={Clock}
            label="Overdue SLA"
            value={stats?.overdueCount ?? 0}
            helper="Past deadline & unresolved"
            tone={(stats?.overdueCount ?? 0) > 0 ? 'red' : 'emerald'}
          />
          <StatCard
            icon={AlertTriangle}
            label="Active escalated"
            value={stats?.escalatedCount ?? 0}
            helper="Unresolved escalated cases"
            tone={(stats?.escalatedCount ?? 0) > 0 ? 'amber' : 'navy'}
          />
          <StatCard
            icon={CheckCircle2}
            label="Resolved this month"
            value={stats?.resolvedThisMonth ?? 0}
            helper={`Avg ${stats?.avgResolutionHours ?? 0}h resolution`}
            tone="emerald"
          />
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card
          title="Status distribution"
          action={
            <Link to="/admin/complaints" className="text-[13px] font-medium text-navy hover:underline">
              Browse all
            </Link>
          }
        >
          <div className="space-y-3">
            {Object.entries(byStatus).map(([statusKey, count]) => {
              const pct = totalComplaints > 0 ? Math.round((count / totalComplaints) * 100) : 0;
              return (
                <div key={statusKey} className="space-y-1">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-700">{formatStatusLabel(statusKey)}</span>
                    <span className="font-medium text-slate-900">
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-navy transition-all duration-150"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        <Card title="Priority breakdown">
          <div className="space-y-3">
            {Object.entries(byPriority).map(([priorityKey, count]) => {
              const pct = totalComplaints > 0 ? Math.round((count / totalComplaints) * 100) : 0;
              const barColor =
                priorityKey === 'CRITICAL'
                  ? 'bg-red-600'
                  : priorityKey === 'HIGH'
                  ? 'bg-amber-600'
                  : priorityKey === 'MEDIUM'
                  ? 'bg-sky-600'
                  : 'bg-slate-400';
              return (
                <div key={priorityKey} className="space-y-1">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-700">{priorityKey}</span>
                    <span className="font-medium text-slate-900">
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full transition-all duration-150 ${barColor}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <Card title="Department summary">
            <div className="divide-y divide-bordergray">
              {byDepartment.map((dept) => (
                <div key={dept.name} className="flex items-center justify-between py-3 first:pt-0 last:pb-0 text-sm">
                  <div>
                    <p className="font-medium text-slate-900">{dept.name}</p>
                    <p className="text-xs text-slate-500">
                      {dept.resolved} resolved · {dept.pending} pending
                    </p>
                  </div>
                  <span className="rounded-md border border-bordergray bg-canvas px-2.5 py-1 text-xs font-semibold text-navy">
                    {dept.total}
                  </span>
                </div>
              ))}
            </div>
          </Card>
        </div>

        <div className="lg:col-span-7">
          <Card
            title="30-day activity trend"
            subtitle="Daily created (navy) vs resolved (amber) complaints"
          >
            <div className="flex h-44 items-end gap-1 pt-4">
              {trend.map((day) => {
                const createdPct = Math.round((day.created / maxTrendValue) * 100);
                const resolvedPct = Math.round((day.resolved / maxTrendValue) * 100);
                return (
                  <div
                    key={day.date}
                    title={`${day.date}: ${day.created} created, ${day.resolved} resolved`}
                    className="flex h-full flex-1 items-end gap-0.5"
                  >
                    <div
                      className="w-1/2 rounded-t bg-navy"
                      style={{ height: `${Math.max(day.created > 0 ? 8 : 2, createdPct)}%` }}
                    />
                    <div
                      className="w-1/2 rounded-t bg-accent"
                      style={{ height: `${Math.max(day.resolved > 0 ? 8 : 2, resolvedPct)}%` }}
                    />
                  </div>
                );
              })}
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-bordergray pt-2 text-xs text-slate-500">
              <span>{trend[0]?.date || ''}</span>
              <div className="flex items-center gap-4">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-navy" />
                  Created
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-accent" />
                  Resolved
                </span>
              </div>
              <span>{trend[trend.length - 1]?.date || ''}</span>
            </div>
          </Card>
        </div>
      </div>

      <Card
        title="Officer performance"
        action={
          <Link to="/admin/officers" className="text-[13px] font-medium text-navy hover:underline">
            View officers
          </Link>
        }
        bodyClassName="p-0"
      >
        <div className="p-4 sm:p-0">
          <DataTable
            columns={officerColumns}
            data={performanceQuery.data || []}
            loading={performanceQuery.isLoading}
            keyField="officerId"
            emptyTitle="No officer metrics available"
            emptyText="No active officers found in this scope."
          />
        </div>
      </Card>
    </div>
  );
}
