import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, RefreshCw, Search, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { complaintApi } from '../api/complaintApi';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { DataTable } from '../components/DataTable';
import { Input } from '../components/Input';
import { PageHeader } from '../components/PageHeader';
import { Pagination } from '../components/Pagination';
import { PriorityBadge } from '../components/PriorityBadge';
import { RelativeTime } from '../components/RelativeTime';
import { ResolveComplaintModal } from '../components/ResolveComplaintModal';
import { Select } from '../components/Select';
import { SlaChip } from '../components/SlaChip';
import { StatusBadge } from '../components/StatusBadge';
import { extractApiErrorMessage } from '../utils/validators';

const PAGE_SIZE = 10;

const STATUS_OPTIONS = [
  { value: 'ASSIGNED', label: 'Assigned' },
  { value: 'IN_PROGRESS', label: 'In Progress' },
  { value: 'ESCALATED', label: 'Escalated' },
  { value: 'RESOLVED', label: 'Resolved' },
];

export function OfficerComplaintsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [page, setPage] = useState(0);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [startingId, setStartingId] = useState(null);
  const [resolveTarget, setResolveTarget] = useState(null);

  const complaintsQuery = useQuery({
    queryKey: ['officer-complaints', page, PAGE_SIZE, statusFilter],
    queryFn: () =>
      complaintApi.getOfficerComplaints({
        page,
        size: PAGE_SIZE,
        status: statusFilter || undefined,
      }),
    refetchInterval: 15000,
    refetchIntervalInBackground: false,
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

  async function handleStartWork(e, row) {
    e.stopPropagation();
    setStartingId(row.id);
    try {
      await complaintApi.updateStatus(row.id, {
        newStatus: 'IN_PROGRESS',
        remarks: 'Field inspection started',
      });
      toast.success(`${row.trackingId} moved to In progress`);
      queryClient.invalidateQueries({ queryKey: ['officer-summary'] });
      queryClient.invalidateQueries({ queryKey: ['officer-complaints'] });
    } catch (error) {
      toast.error(extractApiErrorMessage(error, 'Unable to update status'));
    } finally {
      setStartingId(null);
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
      header: 'Complaint',
      render: (row) => (
        <div className="max-w-xs">
          <p className="truncate font-medium text-slate-900">{row.title}</p>
          <p className="truncate text-[13px] text-slate-500">{row.address}</p>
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
      render: (row) => <SlaChip slaDeadline={row.slaDeadline} status={row.status} />,
    },
    {
      key: 'actions',
      header: 'Action',
      render: (row) => {
        if (row.status === 'ASSIGNED') {
          return (
            <Button
              type="button"
              size="sm"
              variant="primary"
              loading={startingId === row.id}
              onClick={(e) => handleStartWork(e, row)}
            >
              Start work
            </Button>
          );
        }
        if (row.status === 'IN_PROGRESS' || row.status === 'ESCALATED') {
          return (
            <Button
              type="button"
              size="sm"
              variant="accent"
              onClick={(e) => {
                e.stopPropagation();
                setResolveTarget(row);
              }}
            >
              Resolve
            </Button>
          );
        }
        return <span className="text-xs text-slate-400">Closed</span>;
      },
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Assigned queue"
        subtitle="Sorted by nearest SLA deadline."
      />

      <Card bodyClassName="p-0">
        <div className="flex flex-col gap-3 border-b border-bordergray p-4 sm:flex-row sm:items-center">
          <div className="flex-1">
            <Input
              icon={Search}
              aria-label="Search assigned complaints"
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
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setSearch('');
                setStatusFilter('');
                setPage(0);
              }}
            >
              <X className="h-4 w-4" strokeWidth={1.75} />
              <span>Clear</span>
            </Button>
          )}
        </div>

        {complaintsQuery.isError ? (
          <div className="p-8 text-center">
            <AlertCircle className="mx-auto h-7 w-7 text-red-600" strokeWidth={1.75} />
            <p className="mt-2 text-sm text-slate-700">
              {extractApiErrorMessage(complaintsQuery.error, 'Unable to load assigned complaints')}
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
                emptyTitle="No assigned complaints"
                emptyText="No complaints match the current filter."
                onRowClick={(row) => navigate(`/officer/complaints/${row.id}`)}
                renderMobileCard={(row) => (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-navy">
                        {row.trackingId}
                      </span>
                      <StatusBadge status={row.status} />
                    </div>
                    <p className="text-sm font-semibold text-slate-900">{row.title}</p>
                    <p className="text-[13px] text-slate-500">{row.address}</p>
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-bordergray pt-2 text-xs">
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
              onPageChange={setPage}
            />
          </>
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
