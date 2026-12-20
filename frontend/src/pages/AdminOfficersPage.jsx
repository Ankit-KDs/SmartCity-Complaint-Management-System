import { useCallback, useEffect, useMemo, useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { AlertCircle, ArrowUpDown, RefreshCw } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { dashboardApi } from '../api/dashboardApi';
import { lookupApi } from '../api/lookupApi';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { DataTable } from '../components/DataTable';
import { PageHeader } from '../components/PageHeader';
import { Select } from '../components/Select';
import { useLive } from '../context/LiveContext';
import { useAuth } from '../hooks/useAuth';
import { extractApiErrorMessage } from '../utils/validators';

const POLL_INTERVAL_MS = 15000;

export function AdminOfficersPage() {
  const { isSuperAdmin } = useAuth();
  const { setLiveStatus } = useLive();

  const [stateId, setStateId] = useState('');
  const [sortField, setSortField] = useState('resolvedCount');
  const [sortDir, setSortDir] = useState('desc');

  const statesQuery = useQuery({
    queryKey: ['states'],
    queryFn: lookupApi.getStates,
    enabled: isSuperAdmin,
  });

  const performanceQuery = useQuery({
    queryKey: ['admin-officer-performance', stateId],
    queryFn: () =>
      dashboardApi.getOfficerPerformance(
        isSuperAdmin && stateId ? { stateId: Number(stateId) } : undefined
      ),
    refetchInterval: POLL_INTERVAL_MS,
    refetchIntervalInBackground: false,
    placeholderData: keepPreviousData,
  });

  const handleRefresh = useCallback(() => {
    performanceQuery.refetch();
  }, [performanceQuery]);

  useEffect(() => {
    setLiveStatus({
      active: true,
      updatedAt: performanceQuery.dataUpdatedAt || null,
      isFetching: performanceQuery.isFetching,
      onRefresh: handleRefresh,
    });
  }, [performanceQuery.dataUpdatedAt, performanceQuery.isFetching, handleRefresh, setLiveStatus]);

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

  function handleSort(field) {
    if (sortField === field) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir(field === 'name' || field === 'department' ? 'asc' : 'desc');
    }
  }

  const rows = useMemo(() => {
    const raw = (performanceQuery.data || []).map((row) => ({
      ...row,
      resolutionRate:
        row.assignedCount > 0
          ? Math.round((row.resolvedCount / row.assignedCount) * 100)
          : 0,
    }));

    return [...raw].sort((a, b) => {
      const valA = a[sortField];
      const valB = b[sortField];
      if (typeof valA === 'string' || typeof valB === 'string') {
        const cmp = String(valA || '').localeCompare(String(valB || ''));
        return sortDir === 'asc' ? cmp : -cmp;
      }
      const cmp = (Number(valA) || 0) - (Number(valB) || 0);
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [performanceQuery.data, sortField, sortDir]);

  function SortHeader({ label, field }) {
    const active = sortField === field;
    return (
      <button
        type="button"
        onClick={() => handleSort(field)}
        className={`inline-flex items-center gap-1 text-left font-semibold transition-colors duration-150 ${
          active ? 'text-navy' : 'text-slate-700 hover:text-navy'
        }`}
      >
        <span>{label}</span>
        <ArrowUpDown className="h-3.5 w-3.5" strokeWidth={1.75} />
      </button>
    );
  }

  const columns = [
    {
      key: 'name',
      renderHeader: () => <SortHeader label="Name" field="name" />,
      render: (row) => <span className="font-medium text-slate-900">{row.name}</span>,
    },
    {
      key: 'department',
      renderHeader: () => <SortHeader label="Department" field="department" />,
      render: (row) => <span>{row.department || '-'}</span>,
    },
    {
      key: 'assignedCount',
      renderHeader: () => <SortHeader label="Assigned" field="assignedCount" />,
    },
    {
      key: 'resolvedCount',
      renderHeader: () => <SortHeader label="Resolved" field="resolvedCount" />,
    },
    {
      key: 'resolutionRate',
      renderHeader: () => <SortHeader label="Resolution rate" field="resolutionRate" />,
      render: (row) => (
        <div className="flex w-32 items-center gap-2">
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-emerald-600"
              style={{ width: `${row.resolutionRate}%` }}
            />
          </div>
          <span className="w-9 text-right text-xs font-medium text-slate-700">
            {row.resolutionRate}%
          </span>
        </div>
      ),
    },
    {
      key: 'avgResolutionHours',
      renderHeader: () => <SortHeader label="Avg hours" field="avgResolutionHours" />,
      render: (row) => <span>{row.avgResolutionHours}h</span>,
    },
    {
      key: 'currentlyOpenCount',
      renderHeader: () => <SortHeader label="Open" field="currentlyOpenCount" />,
    },
    {
      key: 'overdueCount',
      renderHeader: () => <SortHeader label="Overdue" field="overdueCount" />,
      render: (row) => (
        <span className={row.overdueCount > 0 ? 'font-medium text-red-600' : 'text-slate-600'}>
          {row.overdueCount}
        </span>
      ),
    },
  ];

  const stateOptions = (statesQuery.data || []).map((s) => ({
    value: String(s.id),
    label: s.name,
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Officer Performance"
        subtitle="Workload, resolution rates, and SLA compliance across active officers."
        actions={
          isSuperAdmin && (
            <div className="w-48">
              <Select
                aria-label="Filter officers by state"
                placeholder="All states"
                options={stateOptions}
                value={stateId}
                onChange={(e) => setStateId(e.target.value)}
              />
            </div>
          )
        }
      />

      {performanceQuery.isError ? (
        <Card>
          <div className="py-8 text-center">
            <AlertCircle className="mx-auto h-7 w-7 text-red-600" strokeWidth={1.75} />
            <p className="mt-2 text-sm text-slate-700">
              {extractApiErrorMessage(performanceQuery.error, 'Unable to load officer performance')}
            </p>
            <div className="mt-4">
              <Button type="button" variant="secondary" onClick={handleRefresh}>
                <RefreshCw className="h-4 w-4" strokeWidth={1.75} />
                <span>Retry</span>
              </Button>
            </div>
          </div>
        </Card>
      ) : (
        <>
          {rows.length > 0 && (
            <Card title="Resolved complaints per officer">
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={rows} margin={{ top: 8, right: 16, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748B' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748B' }} />
                    <Tooltip />
                    <Bar
                      dataKey="resolvedCount"
                      name="Resolved"
                      fill="#0F2A4A"
                      radius={[4, 4, 0, 0]}
                      isAnimationActive={false}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          )}

          <Card bodyClassName="p-0">
            <div className="p-4 md:p-0">
              <DataTable
                columns={columns}
                data={rows}
                loading={performanceQuery.isLoading}
                keyField="officerId"
                emptyTitle="No active officers"
                emptyText="No active officers found in this scope."
              />
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
