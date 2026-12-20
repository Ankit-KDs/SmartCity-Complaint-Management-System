import { useCallback, useEffect, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { AlertCircle, RefreshCw, Search, X } from 'lucide-react';
import { complaintApi } from '../api/complaintApi';
import { lookupApi } from '../api/lookupApi';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { DataTable } from '../components/DataTable';
import { Input } from '../components/Input';
import { PageHeader } from '../components/PageHeader';
import { Pagination } from '../components/Pagination';
import { PriorityBadge } from '../components/PriorityBadge';
import { RelativeTime } from '../components/RelativeTime';
import { Select } from '../components/Select';
import { SlaChip } from '../components/SlaChip';
import { StatusBadge } from '../components/StatusBadge';
import { useLive } from '../context/LiveContext';
import { useAuth } from '../hooks/useAuth';
import { extractApiErrorMessage } from '../utils/validators';

const PAGE_SIZE = 10;
const POLL_INTERVAL_MS = 15000;

const STATUS_OPTIONS = [
  { value: 'SUBMITTED', label: 'Submitted' },
  { value: 'ASSIGNED', label: 'Assigned' },
  { value: 'IN_PROGRESS', label: 'In Progress' },
  { value: 'RESOLVED', label: 'Resolved' },
  { value: 'ESCALATED', label: 'Escalated' },
  { value: 'REOPENED', label: 'Reopened' },
];

const PRIORITY_OPTIONS = [
  { value: 'LOW', label: 'Low' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'HIGH', label: 'High' },
  { value: 'CRITICAL', label: 'Critical' },
];

export function AdminComplaintsPage() {
  const { isSuperAdmin } = useAuth();
  const { setLiveStatus } = useLive();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const page = Math.max(0, Number(searchParams.get('page') || '0') || 0);
  const keyword = searchParams.get('keyword') || '';
  const status = searchParams.get('status') || '';
  const priority = searchParams.get('priority') || '';
  const categoryId = searchParams.get('categoryId') || '';
  const departmentId = searchParams.get('departmentId') || '';
  const stateId = searchParams.get('stateId') || '';
  const escalatedOnly = searchParams.get('escalated') === 'true';
  const overdueOnly = searchParams.get('overdue') === 'true';
  const fromDate = searchParams.get('fromDate') || '';
  const toDate = searchParams.get('toDate') || '';

  const updateParams = useCallback(
    (patch, resetPage = true) => {
      const next = new URLSearchParams(searchParams);
      for (const [key, val] of Object.entries(patch)) {
        if (val === '' || val === null || val === undefined || val === false) {
          next.delete(key);
        } else {
          next.set(key, String(val));
        }
      }
      if (resetPage) {
        next.delete('page');
      }
      setSearchParams(next, { replace: true });
    },
    [searchParams, setSearchParams]
  );

  const departmentsQuery = useQuery({
    queryKey: ['departments'],
    queryFn: lookupApi.getDepartments,
  });

  const categoriesQuery = useQuery({
    queryKey: ['categories'],
    queryFn: lookupApi.getCategories,
  });

  const statesQuery = useQuery({
    queryKey: ['states'],
    queryFn: lookupApi.getStates,
    enabled: isSuperAdmin,
  });

  const complaintsQuery = useQuery({
    queryKey: [
      'admin-complaints',
      page,
      keyword,
      status,
      priority,
      categoryId,
      departmentId,
      stateId,
      escalatedOnly,
      overdueOnly,
      fromDate,
      toDate,
    ],
    queryFn: () =>
      complaintApi.getAdminComplaints({
        page,
        size: PAGE_SIZE,
        sortBy: 'createdAt',
        sortDir: 'desc',
        keyword: keyword.trim() || undefined,
        status: status || undefined,
        priority: priority || undefined,
        categoryId: categoryId ? Number(categoryId) : undefined,
        departmentId: departmentId ? Number(departmentId) : undefined,
        stateId: isSuperAdmin && stateId ? Number(stateId) : undefined,
        escalated: escalatedOnly ? true : undefined,
        overdue: overdueOnly ? true : undefined,
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
      }),
    refetchInterval: POLL_INTERVAL_MS,
    refetchIntervalInBackground: false,
    placeholderData: keepPreviousData,
  });

  const handleRefresh = useCallback(() => {
    complaintsQuery.refetch();
  }, [complaintsQuery]);

  useEffect(() => {
    setLiveStatus({
      active: true,
      updatedAt: complaintsQuery.dataUpdatedAt || null,
      isFetching: complaintsQuery.isFetching,
      onRefresh: handleRefresh,
    });
  }, [complaintsQuery.dataUpdatedAt, complaintsQuery.isFetching, handleRefresh, setLiveStatus]);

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

  const hasFilters = Boolean(
    keyword.trim() ||
      status ||
      priority ||
      categoryId ||
      departmentId ||
      stateId ||
      escalatedOnly ||
      overdueOnly ||
      fromDate ||
      toDate
  );

  const departmentOptions = useMemo(
    () => (departmentsQuery.data || []).map((d) => ({ value: String(d.id), label: d.name })),
    [departmentsQuery.data]
  );

  const categoryOptions = useMemo(
    () => (categoriesQuery.data || []).map((c) => ({ value: String(c.id), label: c.name })),
    [categoriesQuery.data]
  );

  const stateOptions = useMemo(
    () => (statesQuery.data || []).map((s) => ({ value: String(s.id), label: s.name })),
    [statesQuery.data]
  );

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
      header: 'Title',
      render: (row) => (
        <div className="max-w-xs">
          <p className="truncate font-medium text-slate-900">{row.title}</p>
          <p className="truncate text-[13px] text-slate-500">
            {row.state} · {row.department}
          </p>
        </div>
      ),
    },
    { key: 'category', header: 'Category' },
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
      key: 'assignedOfficerName',
      header: 'Assigned officer',
      render: (row) => (
        <span className="text-[13px] text-slate-700">
          {row.assignedOfficerName || 'Unassigned'}
        </span>
      ),
    },
    {
      key: 'slaDeadline',
      header: 'SLA',
      render: (row) => <SlaChip slaDeadline={row.slaDeadline} status={row.status} />,
    },
    {
      key: 'createdAt',
      header: 'Created',
      render: (row) => <RelativeTime date={row.createdAt} className="text-[13px] text-slate-500" />,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Complaints"
        subtitle="Filter and inspect complaints across your administrative scope."
      />

      <Card bodyClassName="p-0">
        <div className="space-y-3 border-b border-bordergray p-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
            <div className="lg:col-span-2">
              <Input
                icon={Search}
                aria-label="Search by title or tracking ID"
                placeholder="Search title or tracking ID..."
                value={keyword}
                onChange={(e) => updateParams({ keyword: e.target.value })}
              />
            </div>
            <Select
              aria-label="Filter by status"
              placeholder="All statuses"
              options={STATUS_OPTIONS}
              value={status}
              onChange={(e) => updateParams({ status: e.target.value })}
            />
            <Select
              aria-label="Filter by priority"
              placeholder="All priorities"
              options={PRIORITY_OPTIONS}
              value={priority}
              onChange={(e) => updateParams({ priority: e.target.value })}
            />
            <Select
              aria-label="Filter by department"
              placeholder="All departments"
              options={departmentOptions}
              value={departmentId}
              onChange={(e) => updateParams({ departmentId: e.target.value })}
            />
            <Select
              aria-label="Filter by category"
              placeholder="All categories"
              options={categoryOptions}
              value={categoryId}
              onChange={(e) => updateParams({ categoryId: e.target.value })}
            />
          </div>

          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="flex flex-wrap items-end gap-3">
              {isSuperAdmin && (
                <div className="w-44">
                  <Select
                    label="State"
                    placeholder="All states"
                    options={stateOptions}
                    value={stateId}
                    onChange={(e) => updateParams({ stateId: e.target.value })}
                  />
                </div>
              )}
              <div className="w-40">
                <Input
                  label="From date"
                  type="date"
                  value={fromDate}
                  onChange={(e) => updateParams({ fromDate: e.target.value })}
                />
              </div>
              <div className="w-40">
                <Input
                  label="To date"
                  type="date"
                  value={toDate}
                  onChange={(e) => updateParams({ toDate: e.target.value })}
                />
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2 pb-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={escalatedOnly}
                  onChange={(e) => updateParams({ escalated: e.target.checked })}
                  className="h-4 w-4 rounded border-bordergray text-navy focus:ring-navy"
                />
                <span>Escalated</span>
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2 pb-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={overdueOnly}
                  onChange={(e) => updateParams({ overdue: e.target.checked })}
                  className="h-4 w-4 rounded border-bordergray text-navy focus:ring-navy"
                />
                <span>Overdue</span>
              </label>
            </div>

            {hasFilters && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setSearchParams({}, { replace: true })}
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
                <span>Clear filters</span>
              </Button>
            )}
          </div>
        </div>

        {complaintsQuery.isError ? (
          <div className="p-8 text-center">
            <AlertCircle className="mx-auto h-7 w-7 text-red-600" strokeWidth={1.75} />
            <p className="mt-2 text-sm text-slate-700">
              {extractApiErrorMessage(complaintsQuery.error, 'Unable to load complaints')}
            </p>
            <div className="mt-4">
              <Button type="button" variant="secondary" onClick={handleRefresh}>
                <RefreshCw className="h-4 w-4" strokeWidth={1.75} />
                <span>Retry</span>
              </Button>
            </div>
          </div>
        ) : (
          <>
            <div className="p-4 sm:p-0">
              <DataTable
                columns={columns}
                data={complaintsQuery.data?.content || []}
                loading={complaintsQuery.isLoading}
                emptyTitle="No complaints found"
                emptyText="Try adjusting or clearing your filters."
                onRowClick={(row) => navigate(`/admin/complaints/${row.id}`)}
                renderMobileCard={(row) => (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-navy">
                        {row.trackingId}
                      </span>
                      <StatusBadge status={row.status} />
                    </div>
                    <p className="text-sm font-semibold text-slate-900">{row.title}</p>
                    <p className="text-[13px] text-slate-500">
                      {row.category} · {row.assignedOfficerName || 'Unassigned'}
                    </p>
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-bordergray pt-2 text-xs">
                      <PriorityBadge priority={row.priority} />
                      <SlaChip slaDeadline={row.slaDeadline} status={row.status} />
                      <RelativeTime date={row.createdAt} className="text-slate-500" />
                    </div>
                  </div>
                )}
              />
            </div>

            <Pagination
              page={complaintsQuery.data?.page ?? page}
              totalPages={complaintsQuery.data?.totalPages ?? 0}
              totalElements={complaintsQuery.data?.totalElements ?? 0}
              onPageChange={(nextPage) => updateParams({ page: nextPage || null }, false)}
            />
          </>
        )}
      </Card>
    </div>
  );
}
