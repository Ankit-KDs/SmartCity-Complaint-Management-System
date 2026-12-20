import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { dashboardApi } from '../api/dashboardApi';
import { lookupApi } from '../api/lookupApi';
import { Card } from '../components/Card';
import { DataTable } from '../components/DataTable';
import { PageHeader } from '../components/PageHeader';
import { Select } from '../components/Select';
import { useAuth } from '../hooks/useAuth';

export function AdminOfficersPage() {
  const { isSuperAdmin } = useAuth();
  const [departmentId, setDepartmentId] = useState('');
  const [stateId, setStateId] = useState('');

  const departmentsQuery = useQuery({
    queryKey: ['departments'],
    queryFn: lookupApi.getDepartments,
  });

  const statesQuery = useQuery({
    queryKey: ['states'],
    queryFn: lookupApi.getStates,
    enabled: isSuperAdmin,
  });

  const officersQuery = useQuery({
    queryKey: ['admin-officers', departmentId, stateId],
    queryFn: () =>
      lookupApi.getOfficers({
        departmentId: departmentId ? Number(departmentId) : undefined,
        stateId: isSuperAdmin && stateId ? Number(stateId) : undefined,
      }),
  });

  const performanceQuery = useQuery({
    queryKey: ['admin-officer-performance', stateId],
    queryFn: () =>
      dashboardApi.getOfficerPerformance(
        isSuperAdmin && stateId ? { stateId: Number(stateId) } : undefined
      ),
  });

  const perfMap = useMemo(() => {
    const map = new Map();
    for (const row of performanceQuery.data || []) {
      map.set(row.officerId, row);
    }
    return map;
  }, [performanceQuery.data]);

  const mergedRows = useMemo(
    () =>
      (officersQuery.data || []).map((officer) => {
        const perf = perfMap.get(officer.id);
        return {
          ...officer,
          assignedCount: perf?.assignedCount ?? 0,
          resolvedCount: perf?.resolvedCount ?? 0,
          overdueCount: perf?.overdueCount ?? 0,
          avgResolutionHours: perf?.avgResolutionHours ?? 0,
        };
      }),
    [officersQuery.data, perfMap]
  );

  const columns = [
    {
      key: 'name',
      header: 'Officer',
      render: (row) => <span className="font-medium text-slate-900">{row.name}</span>,
    },
    { key: 'departmentName', header: 'Department' },
    { key: 'stateName', header: 'State' },
    { key: 'openComplaintCount', header: 'Open' },
    { key: 'resolvedCount', header: 'Resolved' },
    {
      key: 'overdueCount',
      header: 'Overdue',
      render: (row) => (
        <span className={row.overdueCount > 0 ? 'font-medium text-red-600' : 'text-slate-600'}>
          {row.overdueCount}
        </span>
      ),
    },
    {
      key: 'avgResolutionHours',
      header: 'Avg resolution',
      render: (row) => <span>{row.avgResolutionHours}h</span>,
    },
  ];

  const departmentOptions = (departmentsQuery.data || []).map((d) => ({
    value: String(d.id),
    label: d.name,
  }));

  const stateOptions = (statesQuery.data || []).map((s) => ({
    value: String(s.id),
    label: s.name,
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Department officers"
        subtitle="Active field officers and current workload metrics."
        actions={
          <div className="flex flex-wrap items-center gap-3">
            {isSuperAdmin && (
              <div className="w-44">
                <Select
                  aria-label="Filter officers by state"
                  placeholder="All states"
                  options={stateOptions}
                  value={stateId}
                  onChange={(e) => setStateId(e.target.value)}
                />
              </div>
            )}
            <div className="w-44">
              <Select
                aria-label="Filter officers by department"
                placeholder="All departments"
                options={departmentOptions}
                value={departmentId}
                onChange={(e) => setDepartmentId(e.target.value)}
              />
            </div>
          </div>
        }
      />

      <Card bodyClassName="p-0">
        <div className="p-4 sm:p-0">
          <DataTable
            columns={columns}
            data={mergedRows}
            loading={officersQuery.isLoading}
            emptyTitle="No officers found"
            emptyText="No active officers match the selected filters."
          />
        </div>
      </Card>
    </div>
  );
}
