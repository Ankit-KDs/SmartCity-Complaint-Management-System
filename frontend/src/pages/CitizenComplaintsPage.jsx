import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { AlertCircle, FilePlus2, RefreshCw, Search, X } from 'lucide-react';
import { complaintApi } from '../api/complaintApi';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { DataTable } from '../components/DataTable';
import { Input } from '../components/Input';
import { PageHeader } from '../components/PageHeader';
import { Pagination } from '../components/Pagination';
import { PriorityBadge } from '../components/PriorityBadge';
import { RelativeTime } from '../components/RelativeTime';
import { Select } from '../components/Select';
import { StatusBadge } from '../components/StatusBadge';
import { formatSlaRemaining } from '../utils/dateUtils';
import { extractApiErrorMessage } from '../utils/validators';

const PAGE_SIZE = 10;

const STATUS_OPTIONS = [
  { value: 'SUBMITTED', label: 'Submitted' },
  { value: 'ASSIGNED', label: 'Assigned' },
  { value: 'IN_PROGRESS', label: 'In Progress' },
  { value: 'RESOLVED', label: 'Resolved' },
  { value: 'ESCALATED', label: 'Escalated' },
  { value: 'REOPENED', label: 'Reopened' },
];

export function CitizenComplaintsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [page, setPage] = useState(0);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState(() => searchParams.get('keyword') || '');

  useEffect(() => {
    const paramKeyword = searchParams.get('keyword') || '';
    if (paramKeyword !== search) {
      setSearch(paramKeyword);
    }
  }, [searchParams]);

  const complaintsQuery = useQuery({
    queryKey: ['my-complaints', page, PAGE_SIZE, statusFilter],
    queryFn: () =>
      complaintApi.getMyComplaints({
        page,
        size: PAGE_SIZE,
        status: statusFilter || undefined,
      }),
    placeholderData: keepPreviousData,
  });

  const rows = complaintsQuery.data?.content || [];
  const filteredRows = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return rows;
    return rows.filter(
      (item) =>
        item.title.toLowerCase().includes(term) ||
        item.trackingId.toLowerCase().includes(term)
    );
  }, [rows, search]);

  const hasFilters = Boolean(search.trim() || statusFilter);

  function handleClearFilters() {
    setSearch('');
    setStatusFilter('');
    setPage(0);
    setSearchParams({}, { replace: true });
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
    {
      key: 'category',
      header: 'Category',
      render: (row) => <span className="text-slate-700">{row.category}</span>,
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
      key: 'createdAt',
      header: 'Created',
      render: (row) => <RelativeTime date={row.createdAt} className="text-[13px] text-slate-500" />,
    },
    {
      key: 'slaDeadline',
      header: 'SLA due',
      render: (row) => {
        const sla = formatSlaRemaining(row.slaDeadline, row.status);
        return (
          <span className={`text-[13px] ${sla.overdue ? 'font-medium text-red-600' : 'text-slate-600'}`}>
            {sla.text}
          </span>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="My complaints"
        subtitle="View and filter all complaints submitted from your account."
        actions={
          <Button variant="accent" onClick={() => navigate('/citizen/new')}>
            <FilePlus2 className="h-[18px] w-[18px]" strokeWidth={1.75} />
            <span>Register a complaint</span>
          </Button>
        }
      />

      <Card bodyClassName="p-0">
        <div className="flex flex-col gap-3 border-b border-bordergray p-4 sm:flex-row sm:items-center">
          <div className="flex-1">
            <Input
              icon={Search}
              aria-label="Search by title or tracking ID"
              placeholder="Search current page by title or tracking ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="w-full sm:w-48">
            <Select
              aria-label="Filter by status"
              placeholder="All statuses"
              options={STATUS_OPTIONS}
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(0);
              }}
            />
          </div>
          {hasFilters && (
            <Button type="button" variant="ghost" size="sm" onClick={handleClearFilters}>
              <X className="h-4 w-4" strokeWidth={1.75} />
              <span>Clear filters</span>
            </Button>
          )}
        </div>

        {complaintsQuery.isError ? (
          <div className="p-8 text-center">
            <AlertCircle className="mx-auto h-7 w-7 text-red-600" strokeWidth={1.75} />
            <h2 className="mt-2 text-base font-semibold text-slate-900">
              Unable to load complaints
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {extractApiErrorMessage(complaintsQuery.error, 'Please try again.')}
            </p>
            <div className="mt-4">
              <Button type="button" variant="secondary" onClick={() => complaintsQuery.refetch()}>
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
                data={filteredRows}
                loading={complaintsQuery.isLoading}
                emptyTitle={hasFilters ? 'No matching complaints' : 'No complaints found'}
                emptyText={
                  hasFilters
                    ? 'Try clearing your search or selecting a different status.'
                    : 'You have not registered any civic complaints yet.'
                }
                emptyAction={
                  hasFilters ? (
                    <Button type="button" variant="secondary" onClick={handleClearFilters}>
                      Clear filters
                    </Button>
                  ) : (
                    <Link
                      to="/citizen/new"
                      className="inline-flex items-center gap-2 rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-dark"
                    >
                      Register a complaint
                    </Link>
                  )
                }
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
                      <p className="text-[13px] text-slate-500">{row.category}</p>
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
              page={complaintsQuery.data?.page ?? page}
              totalPages={complaintsQuery.data?.totalPages ?? 0}
              totalElements={complaintsQuery.data?.totalElements ?? 0}
              onPageChange={setPage}
            />
          </>
        )}
      </Card>
    </div>
  );
}
