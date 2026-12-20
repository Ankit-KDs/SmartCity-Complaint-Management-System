import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Search, UserPlus, X } from 'lucide-react';
import { complaintApi } from '../api/complaintApi';
import { lookupApi } from '../api/lookupApi';
import { AssignOfficerModal } from '../components/AssignOfficerModal';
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
import { useAuth } from '../hooks/useAuth';

const PAGE_SIZE = 10;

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

const SORT_OPTIONS = [
  { value: 'createdAt', label: 'Newest / Created' },
  { value: 'slaDeadline', label: 'SLA deadline' },
  { value: 'priority', label: 'Priority' },
  { value: 'escalationLevel', label: 'Escalation level' },
];

export function AdminComplaintsPage() {
  const { isSuperAdmin } = useAuth();
  const navigate = useNavigate();

  const [page, setPage] = useState(0);
  const [keyword, setKeyword] = useState('');
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [stateId, setStateId] = useState('');
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [escalatedOnly, setEscalatedOnly] = useState(false);
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortDir, setSortDir] = useState('desc');
  const [assignTarget, setAssignTarget] = useState(null);

  const departmentsQuery = useQuery({
    queryKey: ['departments'],
    queryFn: lookupApi.getDepartments,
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
      departmentId,
      stateId,
      overdueOnly,
      escalatedOnly,
      sortBy,
      sortDir,
    ],
    queryFn: () =>
      complaintApi.getAdminComplaints({
        page,
        size: PAGE_SIZE,
        sortBy,
        sortDir,
        keyword: keyword.trim() || undefined,
        status: status || undefined,
        priority: priority || undefined,
        departmentId: departmentId ? Number(departmentId) : undefined,
        stateId: isSuperAdmin && stateId ? Number(stateId) : undefined,
        overdue: overdueOnly ? true : undefined,
        escalated: escalatedOnly ? true : undefined,
      }),
    refetchInterval: 15000,
    refetchIntervalInBackground: false,
    placeholderData: keepPreviousData,
  });

  const hasFilters = Boolean(
    keyword.trim() || status || priority || departmentId || stateId || overdueOnly || escalatedOnly
  );

  function clearFilters() {
    setKeyword('');
    setStatus('');
    setPriority('');
    setDepartmentId('');
    setStateId('');
    setOverdueOnly(false);
    setEscalatedOnly(false);
    setPage(0);
  }

  const departmentOptions = (departmentsQuery.data || []).map((d) => ({
    value: String(d.id),
    label: d.name,
  }));

  const stateOptions = (statesQuery.data || []).map((s) => ({
    value: String(s.id),
    label: s.name,
  }));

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
            {row.state} · {row.department} · {row.category}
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
      key: 'assignedOfficerName',
      header: 'Officer',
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
      key: 'actions',
      header: 'Action',
      render: (row) =>
        row.status !== 'RESOLVED' ? (
          <Button
            type="button"
            size="sm"
            variant={row.assignedOfficerName ? 'secondary' : 'accent'}
            onClick={(e) => {
              e.stopPropagation();
              setAssignTarget(row);
            }}
          >
            <UserPlus className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>{row.assignedOfficerName ? 'Reassign' : 'Assign'}</span>
          </Button>
        ) : (
          <span className="text-xs text-slate-400">Resolved</span>
        ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="All complaints"
        subtitle="Filter, inspect, and assign complaints to department officers."
      />

      <Card bodyClassName="p-0">
        <div className="space-y-3 border-b border-bordergray p-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div className="lg:col-span-2">
              <Input
                icon={Search}
                aria-label="Search complaints"
                placeholder="Search by tracking ID or title..."
                value={keyword}
                onChange={(e) => {
                  setKeyword(e.target.value);
                  setPage(0);
                }}
              />
            </div>
            <Select
              aria-label="Filter by status"
              placeholder="All statuses"
              options={STATUS_OPTIONS}
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(0);
              }}
            />
            <Select
              aria-label="Filter by priority"
              placeholder="All priorities"
              options={PRIORITY_OPTIONS}
              value={priority}
              onChange={(e) => {
                setPriority(e.target.value);
                setPage(0);
              }}
            />
            <Select
              aria-label="Filter by department"
              placeholder="All departments"
              options={departmentOptions}
              value={departmentId}
              onChange={(e) => {
                setDepartmentId(e.target.value);
                setPage(0);
              }}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              {isSuperAdmin && (
                <div className="w-40">
                  <Select
                    aria-label="Filter by state"
                    placeholder="All states"
                    options={stateOptions}
                    value={stateId}
                    onChange={(e) => {
                      setStateId(e.target.value);
                      setPage(0);
                    }}
                  />
                </div>
              )}

              <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={overdueOnly}
                  onChange={(e) => {
                    setOverdueOnly(e.target.checked);
                    setPage(0);
                  }}
                  className="h-4 w-4 rounded border-bordergray text-navy focus:ring-navy"
                />
                <span>Overdue only</span>
              </label>

              <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={escalatedOnly}
                  onChange={(e) => {
                    setEscalatedOnly(e.target.checked);
                    setPage(0);
                  }}
                  className="h-4 w-4 rounded border-bordergray text-navy focus:ring-navy"
                />
                <span>Escalated only</span>
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="w-44">
                <Select
                  aria-label="Sort by"
                  options={SORT_OPTIONS}
                  value={sortBy}
                  onChange={(e) => {
                    setSortBy(e.target.value);
                    setPage(0);
                  }}
                />
              </div>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'))}
              >
                {sortDir === 'desc' ? 'Desc' : 'Asc'}
              </Button>
              {hasFilters && (
                <Button type="button" variant="ghost" size="sm" onClick={clearFilters}>
                  <X className="h-4 w-4" strokeWidth={1.75} />
                  <span>Clear</span>
                </Button>
              )}
            </div>
          </div>
        </div>

        <div className="p-4 sm:p-0">
          <DataTable
            columns={columns}
            data={complaintsQuery.data?.content || []}
            loading={complaintsQuery.isLoading}
            emptyTitle="No complaints found"
            emptyText="Try adjusting your filters."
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
                  {row.state} · {row.department} · {row.assignedOfficerName || 'Unassigned'}
                </p>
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
      </Card>

      <AssignOfficerModal
        complaint={assignTarget}
        open={Boolean(assignTarget)}
        onClose={() => setAssignTarget(null)}
      />
    </div>
  );
}
