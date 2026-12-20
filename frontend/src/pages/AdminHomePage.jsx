import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Clock,
  RefreshCw,
  Timer,
  UserCheck,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { complaintApi } from '../api/complaintApi';
import { dashboardApi } from '../api/dashboardApi';
import { lookupApi } from '../api/lookupApi';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { EmptyState } from '../components/EmptyState';
import { PageHeader } from '../components/PageHeader';
import { Select } from '../components/Select';
import { SkeletonCard } from '../components/Skeleton';
import { SlaChip } from '../components/SlaChip';
import { StatCard } from '../components/StatCard';
import { StatusBadge } from '../components/StatusBadge';
import { useLive } from '../context/LiveContext';
import { useAuth } from '../hooks/useAuth';
import { formatStatusLabel } from '../utils/dateUtils';
import { extractApiErrorMessage } from '../utils/validators';

const POLL_INTERVAL_MS = 15000;

const STATUS_CHART_COLORS = {
  SUBMITTED: '#64748B',
  ASSIGNED: '#0284C7',
  IN_PROGRESS: '#D97706',
  RESOLVED: '#059669',
  ESCALATED: '#DC2626',
  REOPENED: '#EA580C',
};

const PRIORITY_CHART_COLORS = {
  LOW: '#64748B',
  MEDIUM: '#0284C7',
  HIGH: '#D97706',
  CRITICAL: '#DC2626',
};

function getEscalationBadgeClass(level) {
  if (level >= 3) return 'border-red-300 bg-red-100 text-red-900';
  if (level === 2) return 'border-orange-300 bg-orange-100 text-orange-900';
  return 'border-amber-300 bg-amber-50 text-amber-800';
}

export function AdminHomePage() {
  const { user, isSuperAdmin } = useAuth();
  const { setLiveStatus } = useLive();
  const [stateId, setStateId] = useState('');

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

  const escalatedQuery = useQuery({
    queryKey: ['admin-escalated', 'top5', stateId],
    queryFn: () =>
      complaintApi.getEscalatedComplaints({
        page: 0,
        size: 5,
        stateId: isSuperAdmin && stateId ? Number(stateId) : undefined,
      }),
    refetchInterval: POLL_INTERVAL_MS,
    refetchIntervalInBackground: false,
    placeholderData: keepPreviousData,
  });

  const handleRefresh = useCallback(() => {
    statsQuery.refetch();
    escalatedQuery.refetch();
  }, [statsQuery, escalatedQuery]);

  const latestUpdatedAt = Math.max(
    statsQuery.dataUpdatedAt || 0,
    escalatedQuery.dataUpdatedAt || 0
  );

  useEffect(() => {
    setLiveStatus({
      active: true,
      updatedAt: latestUpdatedAt || null,
      isFetching: statsQuery.isFetching || escalatedQuery.isFetching,
      onRefresh: handleRefresh,
    });
  }, [latestUpdatedAt, statsQuery.isFetching, escalatedQuery.isFetching, handleRefresh, setLiveStatus]);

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

  const stats = statsQuery.data;

  const trendData = useMemo(
    () =>
      (stats?.last30DaysTrend || []).map((item) => ({
        date: item.date?.slice(5) || item.date,
        created: item.created,
        resolved: item.resolved,
      })),
    [stats?.last30DaysTrend]
  );

  const statusChartData = useMemo(
    () =>
      Object.entries(stats?.byStatus || {})
        .filter(([, count]) => count > 0)
        .map(([key, value]) => ({
          key,
          name: formatStatusLabel(key),
          value,
          color: STATUS_CHART_COLORS[key] || '#64748B',
        })),
    [stats?.byStatus]
  );

  const priorityChartData = useMemo(
    () =>
      Object.entries(stats?.byPriority || {}).map(([key, value]) => ({
        key,
        name: key.charAt(0) + key.slice(1).toLowerCase(),
        count: value,
        color: PRIORITY_CHART_COLORS[key] || '#0F2A4A',
      })),
    [stats?.byPriority]
  );

  const departmentData = stats?.byDepartment || [];
  const escalatedTop5 = escalatedQuery.data?.content || [];
  const stateOptions = (statesQuery.data || []).map((s) => ({
    value: String(s.id),
    label: s.name,
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        title={isSuperAdmin ? 'Operations Dashboard' : `${user?.stateName || 'State'} Dashboard`}
        subtitle={
          isSuperAdmin
            ? 'Cross-state grievance metrics, SLA trends, and escalated items'
            : `Monitoring complaints and SLA compliance for ${user?.stateName || 'your state'}`
        }
        actions={
          isSuperAdmin && (
            <div className="w-48">
              <Select
                aria-label="Filter dashboard by state"
                placeholder="All states"
                options={stateOptions}
                value={stateId}
                onChange={(e) => setStateId(e.target.value)}
              />
            </div>
          )
        }
      />

      {statsQuery.isError ? (
        <Card>
          <div className="py-8 text-center">
            <AlertCircle className="mx-auto h-7 w-7 text-red-600" strokeWidth={1.75} />
            <p className="mt-2 text-sm text-slate-700">
              {extractApiErrorMessage(statsQuery.error, 'Unable to load dashboard statistics')}
            </p>
            <div className="mt-4">
              <Button type="button" variant="secondary" onClick={handleRefresh}>
                <RefreshCw className="h-4 w-4" strokeWidth={1.75} />
                <span>Retry</span>
              </Button>
            </div>
          </div>
        </Card>
      ) : statsQuery.isLoading ? (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
          <StatCard
            icon={ClipboardList}
            label="Total complaints"
            value={stats?.totalComplaints ?? 0}
            tone="navy"
          />
          <StatCard
            icon={Clock}
            label="Overdue"
            value={stats?.overdueCount ?? 0}
            tone={(stats?.overdueCount ?? 0) > 0 ? 'red' : 'emerald'}
          />
          <StatCard
            icon={AlertTriangle}
            label="Escalated"
            value={stats?.escalatedCount ?? 0}
            tone={(stats?.escalatedCount ?? 0) > 0 ? 'amber' : 'navy'}
          />
          <StatCard
            icon={CheckCircle2}
            label="Resolved this month"
            value={stats?.resolvedThisMonth ?? 0}
            tone="emerald"
          />
          <StatCard
            icon={Timer}
            label="Avg resolution"
            value={`${stats?.avgResolutionHours ?? 0}h`}
            tone="navy"
          />
          <Link
            to="/admin/approvals"
            className="block rounded-lg transition-opacity duration-150 hover:opacity-90"
          >
            <StatCard
              icon={UserCheck}
              label="Pending approvals"
              value={stats?.pendingApprovalsCount ?? 0}
              helper="Review requests"
              tone={(stats?.pendingApprovalsCount ?? 0) > 0 ? 'amber' : 'navy'}
            />
          </Link>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-8">
          <Card title="30-day trend" subtitle="Daily created vs resolved complaints">
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#64748B' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748B' }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Area
                    type="monotone"
                    dataKey="created"
                    name="Created"
                    stroke="#0F2A4A"
                    fill="#0F2A4A"
                    fillOpacity={0.12}
                    strokeWidth={2}
                    isAnimationActive={false}
                  />
                  <Area
                    type="monotone"
                    dataKey="resolved"
                    name="Resolved"
                    stroke="#D97706"
                    fill="#D97706"
                    fillOpacity={0.12}
                    strokeWidth={2}
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>

        <div className="min-w-0 lg:col-span-4">
          <Card title="By status" subtitle="Current distribution">
            {statusChartData.length === 0 ? (
              <div className="flex h-64 items-center justify-center text-sm text-slate-500">
                No complaints yet
              </div>
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusChartData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="45%"
                      innerRadius={50}
                      outerRadius={78}
                      paddingAngle={2}
                      isAnimationActive={false}
                    >
                      {statusChartData.map((entry) => (
                        <Cell key={entry.key} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-5">
          <Card title="By priority" subtitle="Complaint volume per priority">
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={priorityChartData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748B' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748B' }} />
                  <Tooltip />
                  <Bar dataKey="count" name="Complaints" radius={[4, 4, 0, 0]} isAnimationActive={false}>
                    {priorityChartData.map((entry) => (
                      <Cell key={entry.key} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>

        <div className="min-w-0 lg:col-span-7">
          <Card title="By department" subtitle="Resolved vs pending complaints">
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={departmentData}
                  layout="vertical"
                  margin={{ top: 8, right: 16, left: 16, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12, fill: '#64748B' }} />
                  <YAxis type="category" dataKey="name" width={90} tick={{ fontSize: 12, fill: '#334155' }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar
                    dataKey="resolved"
                    name="Resolved"
                    stackId="dept"
                    fill="#059669"
                    isAnimationActive={false}
                  />
                  <Bar
                    dataKey="pending"
                    name="Pending"
                    stackId="dept"
                    fill="#D97706"
                    isAnimationActive={false}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
      </div>

      <Card
        title="Needs attention"
        subtitle="Top 5 active escalated complaints"
        action={
          <Link to="/admin/escalations" className="text-[13px] font-medium text-navy hover:underline">
            View all escalations
          </Link>
        }
      >
        {escalatedQuery.isLoading ? (
          <SkeletonCard />
        ) : escalatedTop5.length === 0 ? (
          <EmptyState
            icon={CheckCircle2}
            title="No active escalations"
            text="No complaints require escalation review right now."
          />
        ) : (
          <div className="divide-y divide-bordergray">
            {escalatedTop5.map((item) => (
              <div
                key={item.id}
                className="flex flex-col justify-between gap-3 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-navy">
                      {item.trackingId}
                    </span>
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getEscalationBadgeClass(
                        item.escalationLevel
                      )}`}
                    >
                      Level {item.escalationLevel}
                    </span>
                    <StatusBadge status={item.status} />
                    <SlaChip slaDeadline={item.slaDeadline} status={item.status} />
                  </div>
                  <p className="truncate text-sm font-medium text-slate-900">{item.title}</p>
                  <p className="text-[13px] text-slate-500">
                    {item.state} · {item.department} · {item.assignedOfficerName || 'Unassigned'}
                  </p>
                </div>

                <Link
                  to={`/admin/complaints/${item.id}`}
                  className="inline-flex shrink-0 items-center gap-1 text-[13px] font-medium text-navy hover:underline"
                >
                  <span>Inspect</span>
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                </Link>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
