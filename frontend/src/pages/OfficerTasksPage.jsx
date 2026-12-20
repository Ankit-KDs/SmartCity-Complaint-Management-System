import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { AlertCircle, RefreshCw, Search, X } from 'lucide-react';
import { complaintApi } from '../api/complaintApi';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { DataTable } from '../components/DataTable';
import { Input } from '../components/Input';
import { PageHeader } from '../components/PageHeader';
import { Pagination } from '../components/Pagination';
import { PriorityBadge } from '../components/PriorityBadge';
import { SlaChip } from '../components/SlaChip';
import { StatusBadge } from '../components/StatusBadge';
import { Tabs } from '../components/Tabs';
import { useLive } from '../context/LiveContext';
import { extractApiErrorMessage } from '../utils/validators';

const PAGE_SIZE = 10;
const POLL_INTERVAL_MS = 15000;

const TASK_TABS = [
  { value: 'ALL', label: 'All' },
  { value: 'ASSIGNED', label: 'Assigned' },
  { value: 'IN_PROGRESS', label: 'In progress' },
  { value: 'ESCALATED', label: 'Escalated' },
  { value: 'RESOLVED', label: 'Resolved' },
];

export function OfficerTasksPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { setLiveStatus } = useLive();

  const [activeTab, setActiveTab] = useState('ALL');
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState(() => searchParams.get('keyword') || '');

  useEffect(() => {
    const paramKeyword = searchParams.get('keyword') || '';
    if (paramKeyword !== search) {
      setSearch(paramKeyword);
    }
  }, [searchParams]);

  const tasksQuery = useQuery({
    queryKey: ['officer-complaints', page, PAGE_SIZE, activeTab],
    queryFn: () =>
      complaintApi.getOfficerComplaints({
        page,
        size: PAGE_SIZE,
        status: activeTab === 'ALL' ? undefined : activeTab,
      }),
    refetchInterval: POLL_INTERVAL_MS,
    refetchIntervalInBackground: false,
    placeholderData: keepPreviousData,
  });

  const handleRefresh = useCallback(() => {
    tasksQuery.refetch();
  }, [tasksQuery]);

  useEffect(() => {
    setLiveStatus({
      active: true,
      updatedAt: tasksQuery.dataUpdatedAt || null,
      isFetching: tasksQuery.isFetching,
      onRefresh: handleRefresh,
    });
  }, [tasksQuery.dataUpdatedAt, tasksQuery.isFetching, handleRefresh, setLiveStatus]);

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

  const rows = tasksQuery.data?.content || [];
  const filteredRows = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return rows;
    return rows.filter(
      (item) =>
        item.title.toLowerCase().includes(term) ||
        item.trackingId.toLowerCase().includes(term)
    );
  }, [rows, search]);

  function handleSearchChange(val) {
    setSearch(val);
    if (val.trim()) {
      setSearchParams({ keyword: val.trim() }, { replace: true });
    } else {
      setSearchParams({}, { replace: true });
    }
  }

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
        </div>
      ),
    },
    { key: 'category', header: 'Category' },
    {
      key: 'priority',
      header: 'Priority',
      render: (row) => <PriorityBadge priority={row.priority} />,
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'slaDeadline',
      header: 'SLA due',
      render: (row) => <SlaChip slaDeadline={row.slaDeadline} status={row.status} />,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="My tasks"
        subtitle="Complaints assigned to you, ordered by SLA due ascending."
      />

      <Card bodyClassName="p-0">
        <div className="px-4 pt-3 sm:px-6">
          <Tabs
            tabs={TASK_TABS}
            activeTab={activeTab}
            onChange={(nextTab) => {
              setActiveTab(nextTab);
              setPage(0);
            }}
          />
        </div>

        <div className="flex flex-col gap-3 border-b border-bordergray p-4 sm:flex-row sm:items-center">
          <div className="flex-1">
            <Input
              icon={Search}
              aria-label="Search current page"
              placeholder="Search current page by title or tracking ID..."
              value={search}
              onChange={(e) => handleSearchChange(e.target.value)}
            />
          </div>
          {search.trim() && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => handleSearchChange('')}
            >
              <X className="h-4 w-4" strokeWidth={1.75} />
              <span>Clear</span>
            </Button>
          )}
        </div>

        {tasksQuery.isError ? (
          <div className="p-8 text-center">
            <AlertCircle className="mx-auto h-7 w-7 text-red-600" strokeWidth={1.75} />
            <p className="mt-2 text-sm text-slate-700">
              {extractApiErrorMessage(tasksQuery.error, 'Unable to load tasks')}
            </p>
            <div className="mt-4">
              <Button type="button" variant="secondary" onClick={() => tasksQuery.refetch()}>
                <RefreshCw className="h-4 w-4" strokeWidth={1.75} />
                <span>Retry</span>
              </Button>
            </div>
          </div>
        ) : (
          <>
            <div className="p-4 md:p-0">
              <DataTable
                columns={columns}
                data={filteredRows}
                loading={tasksQuery.isLoading}
                emptyTitle="No tasks found"
                emptyText="No complaints match the selected tab and search."
                getRowClassName={(row) =>
                  row.escalated ? 'border-l-4 border-l-accent bg-amber-50/30' : ''
                }
                onRowClick={(row) => navigate(`/officer/tasks/${row.id}`)}
                renderMobileCard={(row) => (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-navy">
                        {row.trackingId}
                      </span>
                      <StatusBadge status={row.status} />
                    </div>
                    <p className="text-sm font-semibold text-slate-900">{row.title}</p>
                    <p className="text-[13px] text-slate-500">{row.category}</p>
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-bordergray pt-2 text-xs">
                      <PriorityBadge priority={row.priority} />
                      <SlaChip slaDeadline={row.slaDeadline} status={row.status} />
                    </div>
                  </div>
                )}
              />
            </div>

            <Pagination
              page={tasksQuery.data?.page ?? page}
              totalPages={tasksQuery.data?.totalPages ?? 0}
              totalElements={tasksQuery.data?.totalElements ?? 0}
              onPageChange={setPage}
            />
          </>
        )}
      </Card>
    </div>
  );
}
