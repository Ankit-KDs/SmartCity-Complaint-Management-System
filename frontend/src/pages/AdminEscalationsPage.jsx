import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, AlertTriangle, PlayCircle, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../api/adminApi';
import { complaintApi } from '../api/complaintApi';
import { lookupApi } from '../api/lookupApi';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { DataTable } from '../components/DataTable';
import { PageHeader } from '../components/PageHeader';
import { Pagination } from '../components/Pagination';
import { PriorityBadge } from '../components/PriorityBadge';
import { Select } from '../components/Select';
import { SlaChip } from '../components/SlaChip';
import { StatusBadge } from '../components/StatusBadge';
import { useLive } from '../context/LiveContext';
import { useAuth } from '../hooks/useAuth';
import { formatSlaRemaining } from '../utils/dateUtils';
import { extractApiErrorMessage } from '../utils/validators';

const POLL_INTERVAL_MS = 15000;

function getLevelBadgeClass(level) {
  if (level >= 3) return 'border-red-400 bg-red-100 text-red-900';
  if (level === 2) return 'border-orange-300 bg-orange-100 text-orange-900';
  return 'border-amber-300 bg-amber-50 text-amber-800';
}

export function AdminEscalationsPage() {
  const { isSuperAdmin } = useAuth();
  const { setLiveStatus } = useLive();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [page, setPage] = useState(0);
  const [stateId, setStateId] = useState('');
  const [runningCheck, setRunningCheck] = useState(false);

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
    refetchInterval: POLL_INTERVAL_MS,
    refetchIntervalInBackground: false,
    placeholderData: keepPreviousData,
  });

  const handleRefresh = useCallback(() => {
    escalatedQuery.refetch();
  }, [escalatedQuery]);

  useEffect(() => {
    setLiveStatus({
      active: true,
      updatedAt: escalatedQuery.dataUpdatedAt || null,
      isFetching: escalatedQuery.isFetching,
      onRefresh: handleRefresh,
    });
  }, [escalatedQuery.dataUpdatedAt, escalatedQuery.isFetching, handleRefresh, setLiveStatus]);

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

  async function handleRunEscalationCheck() {
    setRunningCheck(true);
    try {
      const res = await adminApi.runEscalation();
      toast.success(`Checked ${res.checked}, escalated ${res.escalated}`);
      queryClient.invalidateQueries({ queryKey: ['admin-escalated'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
      queryClient.invalidateQueries({ queryKey: ['admin-complaints'] });
    } catch (error) {
      toast.error(extractApiErrorMessage(error, 'Failed to run escalation check'));
    } finally {
      setRunningCheck(false);
    }
  }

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
        <span
          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getLevelBadgeClass(
            row.escalationLevel
          )}`}
        >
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
      key: 'overdueDuration',
      header: 'Overdue duration',
      render: (row) => {
        const sla = formatSlaRemaining(row.slaDeadline, row.status);
        return (
          <span className={`text-[13px] ${sla.overdue ? 'font-medium text-red-700' : 'text-slate-600'}`}>
            {sla.text}
          </span>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Escalations"
        subtitle="Unresolved SLA-escalated complaints ordered by escalation level."
        actions={
          <div className="flex flex-wrap items-center gap-3">
            {isSuperAdmin && (
              <div className="w-full sm:w-44">
                <Select
                  aria-label="Filter escalations by state"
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
            {isSuperAdmin && (
              <Button
                type="button"
                variant="accent"
                loading={runningCheck}
                onClick={handleRunEscalationCheck}
              >
                <PlayCircle className="h-[18px] w-[18px]" strokeWidth={1.75} />
                <span>Run escalation check now</span>
              </Button>
            )}
          </div>
        }
      />

      <Card bodyClassName="p-0">
        {escalatedQuery.isError ? (
          <div className="p-8 text-center">
            <AlertCircle className="mx-auto h-7 w-7 text-red-600" strokeWidth={1.75} />
            <p className="mt-2 text-sm text-slate-700">
              {extractApiErrorMessage(escalatedQuery.error, 'Unable to load escalated complaints')}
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
            <div className="p-4 md:p-0">
              <DataTable
                columns={columns}
                data={escalatedQuery.data?.content || []}
                loading={escalatedQuery.isLoading}
                emptyTitle="No active escalations"
                emptyText="All complaints are currently within SLA or resolved."
                onRowClick={(row) => navigate(`/admin/complaints/${row.id}`)}
                renderMobileCard={(row) => (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-navy">
                        {row.trackingId}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold ${getLevelBadgeClass(
                          row.escalationLevel
                        )}`}
                      >
                        Level {row.escalationLevel}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-slate-900">{row.title}</p>
                    <p className="text-[13px] text-slate-500">
                      {row.state} · {row.department}
                    </p>
                    <div className="flex items-center justify-between border-t border-bordergray pt-2 text-xs">
                      <StatusBadge status={row.status} />
                      <SlaChip slaDeadline={row.slaDeadline} status={row.status} />
                    </div>
                  </div>
                )}
              />
            </div>

            <Pagination
              page={escalatedQuery.data?.page ?? page}
              totalPages={escalatedQuery.data?.totalPages ?? 0}
              totalElements={escalatedQuery.data?.totalElements ?? 0}
              onPageChange={setPage}
            />
          </>
        )}
      </Card>
    </div>
  );
}
