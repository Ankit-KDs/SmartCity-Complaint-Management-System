import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { AlertTriangle, UserPlus } from 'lucide-react';
import { complaintApi } from '../api/complaintApi';
import { lookupApi } from '../api/lookupApi';
import { AssignOfficerModal } from '../components/AssignOfficerModal';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { DataTable } from '../components/DataTable';
import { PageHeader } from '../components/PageHeader';
import { Pagination } from '../components/Pagination';
import { PriorityBadge } from '../components/PriorityBadge';
import { Select } from '../components/Select';
import { SlaChip } from '../components/SlaChip';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../hooks/useAuth';

export function AdminEscalatedPage() {
  const { isSuperAdmin } = useAuth();
  const navigate = useNavigate();

  const [page, setPage] = useState(0);
  const [stateId, setStateId] = useState('');
  const [assignTarget, setAssignTarget] = useState(null);

  const statesQuery = useQuery({
    queryKey: ['states'],
    queryFn: lookupApi.getStates,
    enabled: isSuperAdmin,
  });

  const escalatedQuery = useQuery({
    queryKey: ['admin-escalated', page, stateId],
    queryFn: () =>
      complaintApi.getEscalatedComplaints({
        page,
        size: 10,
        stateId: isSuperAdmin && stateId ? Number(stateId) : undefined,
      }),
    refetchInterval: 15000,
    refetchIntervalInBackground: false,
    placeholderData: keepPreviousData,
  });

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
      key: 'escalationLevel',
      header: 'Level',
      render: (row) => (
        <span className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-700">
          <AlertTriangle className="h-3.5 w-3.5" strokeWidth={1.75} />
          <span>Level {row.escalationLevel}</span>
        </span>
      ),
    },
    {
      key: 'title',
      header: 'Complaint',
      render: (row) => (
        <div className="max-w-xs">
          <p className="truncate font-medium text-slate-900">{row.title}</p>
          <p className="truncate text-[13px] text-slate-500">
            {row.state} · {row.department} · {row.assignedOfficerName || 'Unassigned'}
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
      render: (row) => <SlaChip slaDeadline={row.slaDeadline} status={row.status} />,
    },
    {
      key: 'actions',
      header: 'Action',
      render: (row) => (
        <Button
          type="button"
          size="sm"
          variant="accent"
          onClick={(e) => {
            e.stopPropagation();
            setAssignTarget(row);
          }}
        >
          <UserPlus className="h-3.5 w-3.5" strokeWidth={1.75} />
          <span>{row.assignedOfficerName ? 'Reassign' : 'Assign'}</span>
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Escalated queue"
        subtitle="Active unresolved complaints sorted by highest escalation level and earliest deadline."
        actions={
          isSuperAdmin && (
            <div className="w-44">
              <Select
                aria-label="Filter escalated queue by state"
                placeholder="All states"
                options={stateOptions}
                value={stateId}
                onChange={(e) => {
                  setStateId(e.target.value);
                  setPage(0);
                }}
              />
            </div>
          )
        }
      />

      <Card bodyClassName="p-0">
        <div className="p-4 sm:p-0">
          <DataTable
            columns={columns}
            data={escalatedQuery.data?.content || []}
            loading={escalatedQuery.isLoading}
            emptyTitle="No escalated complaints"
            emptyText="There are no active SLA-escalated complaints right now."
            onRowClick={(row) => navigate(`/admin/complaints/${row.id}`)}
          />
        </div>

        <Pagination
          page={escalatedQuery.data?.page ?? page}
          totalPages={escalatedQuery.data?.totalPages ?? 0}
          totalElements={escalatedQuery.data?.totalElements ?? 0}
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
