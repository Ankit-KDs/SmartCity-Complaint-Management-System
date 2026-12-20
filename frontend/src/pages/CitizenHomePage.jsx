import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { keepPreviousData, useQueries, useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Clock,
  FilePlus2,
  Inbox,
  Search,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { complaintApi } from '../api/complaintApi';
import { dashboardApi } from '../api/dashboardApi';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { DataTable } from '../components/DataTable';
import { EmptyState } from '../components/EmptyState';
import { Input } from '../components/Input';
import { PageHeader } from '../components/PageHeader';
import { Pagination } from '../components/Pagination';
import { PriorityBadge } from '../components/PriorityBadge';
import { RelativeTime } from '../components/RelativeTime';
import { Select } from '../components/Select';
import { SkeletonCard, SkeletonLine } from '../components/Skeleton';
import { StatCard } from '../components/StatCard';
import { StatusBadge } from '../components/StatusBadge';
import { useLive } from '../context/LiveContext';
import { useAuth } from '../hooks/useAuth';
import {
  formatSlaRemaining,
  formatStatusLabel,
  formatTodayDate,
} from '../utils/dateUtils';

const POLL_INTERVAL_MS = 15000;
const STEPPER_STAGES = [
  { key: 'SUBMITTED', label: 'Submitted' },
  { key: 'ASSIGNED', label: 'Assigned' },
  { key: 'IN_PROGRESS', label: 'In progress' },
  { key: 'RESOLVED', label: 'Resolved' },
];

const STATUS_FILTER_OPTIONS = [
  { value: 'SUBMITTED', label: 'Submitted' },
  { value: 'ASSIGNED', label: 'Assigned' },
  { value: 'IN_PROGRESS', label: 'In Progress' },
  { value: 'RESOLVED', label: 'Resolved' },
  { value: 'ESCALATED', label: 'Escalated' },
  { value: 'REOPENED', label: 'Reopened' },
];

const DOT_COLOR_BY_STATUS = {
  SUBMITTED: 'bg-slate-500',
  ASSIGNED: 'bg-sky-600',
  IN_PROGRESS: 'bg-amber-600',
  RESOLVED: 'bg-emerald-600',
  ESCALATED: 'bg-red-600',
  REOPENED: 'bg-orange-600',
};

function getStepperIndex(status) {
  switch (status) {
    case 'SUBMITTED':
    case 'REOPENED':
      return 0;
    case 'ASSIGNED':
      return 1;
    case 'IN_PROGRESS':
    case 'ESCALATED':
      return 2;
    case 'RESOLVED':
      return 3;
    default:
      return 0;
  }
}

function StatusStepper({ status }) {
  const currentIdx = getStepperIndex(status);

  return (
    <div className="mt-3 grid grid-cols-4 gap-1.5" aria-label={`Progress: ${formatStatusLabel(status)}`}>
      {STEPPER_STAGES.map((stage, idx) => {
        const completed = idx < currentIdx;
        const current = idx === currentIdx;
        return (
          <div key={stage.key} className="space-y-1">
            <div
              className={`h-1.5 rounded-full transition-colors duration-150 ${
                current
                  ? status === 'ESCALATED'
                    ? 'bg-red-600'
                    : 'bg-accent'
                  : completed
                  ? 'bg-navy'
                  : 'bg-slate-200'
              }`}
            />
            <p
              className={`truncate text-[11px] ${
                current
                  ? 'font-semibold text-slate-900'
                  : completed
                  ? 'font-medium text-navy'
                  : 'text-slate-400'
              }`}
            >
              {stage.label}
            </p>
          </div>
        );
      })}
    </div>
  );
}

function EmptyComplaintsIllustration() {
  return (
    <svg
      viewBox="0 0 180 110"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="mx-auto mb-4 h-24 w-40"
      aria-hidden="true"
    >
      <rect x="28" y="20" width="124" height="74" rx="8" fill="#F4F6F9" stroke="#CBD5E1" strokeWidth="1.5" />
      <rect x="44" y="36" width="56" height="8" rx="3" fill="#0F2A4A" />
      <rect x="44" y="52" width="92" height="6" rx="2" fill="#CBD5E1" />
      <rect x="44" y="64" width="76" height="6" rx="2" fill="#CBD5E1" />
      <circle cx="130" cy="38" r="9" fill="#FEF3C7" stroke="#D97706" strokeWidth="1.5" />
      <path d="M126 38L129 41L135 35" stroke="#D97706" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function CitizenHomePage() {
  const { user } = useAuth();
  const { addNotifications, setLiveStatus } = useLive();
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(0);
  const prevStatusesRef = useRef(new Map());

  const firstName = user?.name ? user.name.trim().split(/\s+/)[0] : 'Citizen';

  const summaryQuery = useQuery({
    queryKey: ['citizen-summary'],
    queryFn: dashboardApi.getMySummary,
    refetchInterval: POLL_INTERVAL_MS,
    refetchIntervalInBackground: false,
    placeholderData: keepPreviousData,
  });

  const liveListQuery = useQuery({
    queryKey: ['citizen-complaints-live'],
    queryFn: () => complaintApi.getMyComplaints({ page: 0, size: 50 }),
    refetchInterval: POLL_INTERVAL_MS,
    refetchIntervalInBackground: false,
    placeholderData: keepPreviousData,
  });

  const hasSearch = search.trim().length > 0;

  const tableQuery = useQuery({
    queryKey: ['citizen-complaints-table', page, statusFilter],
    queryFn: () =>
      complaintApi.getMyComplaints({
        page,
        size: 10,
        status: statusFilter || undefined,
      }),
    enabled: !hasSearch,
    refetchInterval: POLL_INTERVAL_MS,
    refetchIntervalInBackground: false,
    placeholderData: keepPreviousData,
  });

  const liveComplaints = liveListQuery.data?.content || [];
  const activeComplaints = useMemo(
    () => liveComplaints.filter((c) => c.status !== 'RESOLVED'),
    [liveComplaints]
  );

  const recentComplaintIds = useMemo(
    () => liveComplaints.slice(0, 5).map((c) => ({ id: c.id, trackingId: c.trackingId })),
    [liveComplaints]
  );

  const detailQueries = useQueries({
    queries: recentComplaintIds.map((item) => ({
      queryKey: ['complaint-detail-mini', item.id],
      queryFn: () => complaintApi.getComplaintById(item.id),
      refetchInterval: POLL_INTERVAL_MS,
      refetchIntervalInBackground: false,
      staleTime: 10000,
    })),
  });

  const recentActivity = useMemo(() => {
    const events = [];
    for (const q of detailQueries) {
      const detail = q.data;
      if (!detail?.history) continue;
      for (const entry of detail.history) {
        events.push({
          complaintId: detail.id,
          trackingId: detail.trackingId,
          oldStatus: entry.oldStatus,
          newStatus: entry.newStatus,
          remarks: entry.remarks,
          changedAt: entry.changedAt,
        });
      }
    }
    events.sort((a, b) => new Date(b.changedAt).getTime() - new Date(a.changedAt).getTime());
    return events.slice(0, 8);
  }, [detailQueries]);

  const handleManualRefresh = useCallback(() => {
    summaryQuery.refetch();
    liveListQuery.refetch();
    if (!hasSearch) {
      tableQuery.refetch();
    }
    detailQueries.forEach((q) => q.refetch());
  }, [summaryQuery, liveListQuery, tableQuery, hasSearch, detailQueries]);

  const isAnyFetching =
    summaryQuery.isFetching || liveListQuery.isFetching || (!hasSearch && tableQuery.isFetching);
  const latestUpdatedAt = Math.max(
    summaryQuery.dataUpdatedAt || 0,
    liveListQuery.dataUpdatedAt || 0
  );

  useEffect(() => {
    setLiveStatus({
      active: true,
      updatedAt: latestUpdatedAt || null,
      isFetching: isAnyFetching,
      onRefresh: handleManualRefresh,
    });
  }, [latestUpdatedAt, isAnyFetching, handleManualRefresh, setLiveStatus]);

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

  useEffect(() => {
    if (!liveListQuery.data?.content) return;
    const currentList = liveListQuery.data.content;
    const prevMap = prevStatusesRef.current;

    if (prevMap.size > 0) {
      const newUpdates = [];
      for (const item of currentList) {
        const prevStatus = prevMap.get(item.id);
        if (prevStatus && prevStatus !== item.status) {
          const label = formatStatusLabel(item.status);
          toast.success(`${item.trackingId} is now ${label}`);
          newUpdates.push({
            id: `${item.id}-${item.status}-${Date.now()}`,
            complaintId: item.id,
            trackingId: item.trackingId,
            oldStatus: prevStatus,
            newStatus: item.status,
            timestamp: new Date().toISOString(),
            read: false,
          });
        }
      }
      if (newUpdates.length > 0) {
        addNotifications(newUpdates);
      }
    }

    const nextMap = new Map();
    for (const item of currentList) {
      nextMap.set(item.id, item.status);
    }
    prevStatusesRef.current = nextMap;
  }, [liveListQuery.data, addNotifications]);

  const filteredSearchRows = useMemo(() => {
    if (!hasSearch) return [];
    const term = search.trim().toLowerCase();
    return liveComplaints.filter((c) => {
      if (statusFilter && c.status !== statusFilter) return false;
      return (
        c.trackingId.toLowerCase().includes(term) ||
        c.title.toLowerCase().includes(term) ||
        c.category.toLowerCase().includes(term) ||
        c.department.toLowerCase().includes(term)
      );
    });
  }, [hasSearch, search, statusFilter, liveComplaints]);

  const tablePageData = useMemo(() => {
    if (!hasSearch) {
      return {
        content: tableQuery.data?.content || [],
        page: tableQuery.data?.page ?? page,
        totalPages: tableQuery.data?.totalPages ?? 0,
        totalElements: tableQuery.data?.totalElements ?? 0,
        loading: tableQuery.isLoading,
      };
    }

    const pageSize = 10;
    const totalElements = filteredSearchRows.length;
    const totalPages = Math.ceil(totalElements / pageSize);
    const safePage = Math.min(page, Math.max(0, totalPages - 1));
    const start = safePage * pageSize;

    return {
      content: filteredSearchRows.slice(start, start + pageSize),
      page: safePage,
      totalPages,
      totalElements,
      loading: liveListQuery.isLoading,
    };
  }, [hasSearch, tableQuery.data, tableQuery.isLoading, page, filteredSearchRows, liveListQuery.isLoading]);

  const byStatus = summaryQuery.data?.byStatus || {};
  const totalCount = summaryQuery.data?.totalComplaints ?? 0;
  const openCount = (byStatus.SUBMITTED || 0) + (byStatus.ASSIGNED || 0);
  const inProgressCount = byStatus.IN_PROGRESS || 0;
  const resolvedCount = byStatus.RESOLVED || 0;

  const isEmptyDashboard =
    !summaryQuery.isLoading && !liveListQuery.isLoading && totalCount === 0 && liveComplaints.length === 0;

  const columns = [
    {
      key: 'trackingId',
      header: 'Tracking ID',
      render: (row) => (
        <span className="font-mono text-xs font-semibold text-navy">{row.trackingId}</span>
      ),
    },
    {
      key: 'title',
      header: 'Complaint',
      render: (row) => (
        <div className="max-w-xs">
          <p className="truncate font-medium text-slate-900">{row.title}</p>
          <p className="truncate text-[13px] text-slate-500">
            {row.department} · {row.category}
          </p>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'priority',
      header: 'Priority',
      render: (row) => <PriorityBadge priority={row.priority} />,
    },
    {
      key: 'slaDeadline',
      header: 'SLA',
      render: (row) => {
        const sla = formatSlaRemaining(row.slaDeadline, row.status);
        return (
          <span className={`text-[13px] ${sla.overdue ? 'font-medium text-red-600' : 'text-slate-600'}`}>
            {sla.text}
          </span>
        );
      },
    },
    {
      key: 'createdAt',
      header: 'Submitted',
      render: (row) => <RelativeTime date={row.createdAt} className="text-[13px] text-slate-500" />,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Hello, ${firstName}`}
        subtitle={formatTodayDate()}
        actions={
          <Button variant="accent" onClick={() => navigate('/citizen/new')}>
            <FilePlus2 className="h-[18px] w-[18px]" strokeWidth={1.75} />
            <span>Register a complaint</span>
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
            label="Total complaints"
            value={totalCount}
            helper="All submitted records"
            tone="navy"
          />
          <StatCard
            icon={Inbox}
            label="Open"
            value={openCount}
            helper="Submitted & assigned"
            tone="navy"
          />
          <StatCard
            icon={Clock}
            label="In progress"
            value={inProgressCount}
            helper="Currently being resolved"
            tone="amber"
          />
          <StatCard
            icon={CheckCircle2}
            label="Resolved"
            value={resolvedCount}
            helper="Closed with resolution"
            tone="emerald"
          />
        </div>
      )}

      {isEmptyDashboard ? (
        <div className="rounded-lg border border-bordergray bg-white px-6 py-12 text-center shadow-sm">
          <EmptyComplaintsIllustration />
          <h2 className="text-base font-semibold text-slate-900">No complaints submitted yet</h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
            Report civic issues in your state to get a tracking ID and follow department resolution.
          </p>
          <div className="mt-5">
            <Button variant="accent" onClick={() => navigate('/citizen/new')}>
              <FilePlus2 className="h-[18px] w-[18px]" strokeWidth={1.75} />
              <span>Register a complaint</span>
            </Button>
          </div>
        </div>
      ) : (
        <>
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-8">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-slate-900">
                  Active complaints ({activeComplaints.length})
                </h2>
                <Link
                  to="/citizen/complaints"
                  className="text-[13px] font-medium text-navy hover:underline"
                >
                  View all
                </Link>
              </div>

              {liveListQuery.isLoading ? (
                <div className="grid gap-4 sm:grid-cols-2">
                  <SkeletonCard />
                  <SkeletonCard />
                </div>
              ) : activeComplaints.length === 0 ? (
                <EmptyState
                  icon={CheckCircle2}
                  title="No active complaints"
                  text="All of your submitted complaints have been resolved."
                />
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  {activeComplaints.slice(0, 4).map((complaint) => {
                    const sla = formatSlaRemaining(complaint.slaDeadline, complaint.status);
                    return (
                      <div
                        key={complaint.id}
                        className="flex flex-col justify-between rounded-lg border border-bordergray bg-white p-5 shadow-sm transition-colors duration-150 hover:border-slate-300"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-xs font-semibold text-navy">
                              {complaint.trackingId}
                            </span>
                            <StatusBadge status={complaint.status} />
                          </div>

                          <h3 className="mt-2.5 line-clamp-2 text-sm font-semibold text-slate-900">
                            {complaint.title}
                          </h3>
                          <p className="mt-1 text-[13px] text-slate-500">
                            {complaint.department} · {complaint.category}
                          </p>

                          <StatusStepper status={complaint.status} />
                        </div>

                        <div className="mt-4 flex items-center justify-between border-t border-bordergray pt-3 text-[13px]">
                          <span className={sla.overdue ? 'font-medium text-red-600' : 'text-slate-600'}>
                            {sla.text}
                          </span>
                          <Link
                            to={`/citizen/complaints/${complaint.id}`}
                            className="inline-flex items-center gap-1 font-medium text-navy hover:underline"
                          >
                            <span>Details</span>
                            <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="lg:col-span-4">
              <Card title="Recent activity" subtitle="Latest status updates" bodyClassName="p-0">
                {detailQueries.some((q) => q.isLoading) && recentActivity.length === 0 ? (
                  <div className="space-y-4 p-5">
                    <SkeletonLine className="h-4 w-full" />
                    <SkeletonLine className="h-4 w-5/6" />
                    <SkeletonLine className="h-4 w-4/5" />
                  </div>
                ) : recentActivity.length === 0 ? (
                  <div className="px-5 py-8 text-center text-[13px] text-slate-500">
                    No status updates recorded yet.
                  </div>
                ) : (
                  <ul className="divide-y divide-bordergray">
                    {recentActivity.map((event, idx) => {
                      const dotClass = DOT_COLOR_BY_STATUS[event.newStatus] || 'bg-slate-400';
                      const isEscalationNote =
                        event.oldStatus === event.newStatus &&
                        event.remarks?.toLowerCase().includes('auto-escalated');
                      const actionText = isEscalationNote
                        ? `${event.trackingId} auto-escalated`
                        : `${event.trackingId} moved to ${formatStatusLabel(event.newStatus)}`;

                      return (
                        <li key={`${event.complaintId}-${event.changedAt}-${idx}`}>
                          <Link
                            to={`/citizen/complaints/${event.complaintId}`}
                            className="flex items-start gap-3 px-5 py-3.5 transition-colors duration-150 hover:bg-slate-50"
                          >
                            <span
                              className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${dotClass}`}
                              aria-hidden="true"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="text-sm text-slate-800">{actionText}</p>
                              <p className="mt-0.5 text-xs text-slate-500">
                                <RelativeTime date={event.changedAt} />
                              </p>
                            </div>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </Card>
            </div>
          </div>

          <Card
            title="Recent complaints"
            subtitle="Search, filter, and open any complaint for full history"
            bodyClassName="p-0"
          >
            <div className="flex flex-col gap-3 border-b border-bordergray p-4 sm:flex-row sm:items-center">
              <div className="flex-1">
                <Input
                  icon={Search}
                  aria-label="Search recent complaints"
                  placeholder="Search by tracking ID, title, category, or department..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(0);
                  }}
                />
              </div>
              <div className="w-full sm:w-48">
                <Select
                  aria-label="Filter by status"
                  placeholder="All statuses"
                  options={STATUS_FILTER_OPTIONS}
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    setPage(0);
                  }}
                />
              </div>
            </div>

            <div className="p-4 sm:p-0">
              <DataTable
                columns={columns}
                data={tablePageData.content}
                loading={tablePageData.loading}
                emptyTitle="No matching complaints"
                emptyText="Try clearing your search or status filter."
                onRowClick={(row) => navigate(`/citizen/complaints/${row.id}`)}
                renderMobileCard={(row) => {
                  const sla = formatSlaRemaining(row.slaDeadline, row.status);
                  return (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-semibold text-navy">
                          {row.trackingId}
                        </span>
                        <StatusBadge status={row.status} />
                      </div>
                      <p className="text-sm font-semibold text-slate-900">{row.title}</p>
                      <p className="text-[13px] text-slate-500">
                        {row.department} · {row.category}
                      </p>
                      <div className="flex items-center justify-between border-t border-bordergray pt-2 text-xs">
                        <PriorityBadge priority={row.priority} />
                        <span className={sla.overdue ? 'font-medium text-red-600' : 'text-slate-600'}>
                          {sla.text}
                        </span>
                        <RelativeTime date={row.createdAt} className="text-slate-500" />
                      </div>
                    </div>
                  );
                }}
              />
            </div>

            <Pagination
              page={tablePageData.page}
              totalPages={tablePageData.totalPages}
              totalElements={tablePageData.totalElements}
              onPageChange={setPage}
            />
          </Card>
        </>
      )}
    </div>
  );
}
