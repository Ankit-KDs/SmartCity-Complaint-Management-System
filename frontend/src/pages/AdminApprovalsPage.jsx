import { useCallback, useEffect, useState } from 'react';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, CheckCircle2, RefreshCw, UserCheck, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../api/adminApi';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { DataTable } from '../components/DataTable';
import { Modal } from '../components/Modal';
import { PageHeader } from '../components/PageHeader';
import { Pagination } from '../components/Pagination';
import { RelativeTime } from '../components/RelativeTime';
import { Textarea } from '../components/Textarea';
import { useLive } from '../context/LiveContext';
import { useAuth } from '../hooks/useAuth';
import { ROLE_LABELS } from '../utils/roles';
import { extractApiErrorMessage, extractFieldErrors } from '../utils/validators';

const POLL_INTERVAL_MS = 15000;

export function AdminApprovalsPage() {
  const { isSuperAdmin } = useAuth();
  const queryClient = useQueryClient();
  const { setLiveStatus } = useLive();

  const [page, setPage] = useState(0);
  const [approvingId, setApprovingId] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectError, setRejectError] = useState('');
  const [rejecting, setRejecting] = useState(false);

  const approvalsQuery = useQuery({
    queryKey: ['admin-approvals', page],
    queryFn: () => adminApi.getApprovals({ page, size: 10 }),
    refetchInterval: POLL_INTERVAL_MS,
    refetchIntervalInBackground: false,
    placeholderData: keepPreviousData,
  });

  const handleRefresh = useCallback(() => {
    approvalsQuery.refetch();
  }, [approvalsQuery]);

  useEffect(() => {
    setLiveStatus({
      active: true,
      updatedAt: approvalsQuery.dataUpdatedAt || null,
      isFetching: approvalsQuery.isFetching,
      onRefresh: handleRefresh,
    });
  }, [approvalsQuery.dataUpdatedAt, approvalsQuery.isFetching, handleRefresh, setLiveStatus]);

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

  function invalidateAfterDecision() {
    queryClient.invalidateQueries({ queryKey: ['admin-approvals'] });
    queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
    queryClient.invalidateQueries({ queryKey: ['pending-approvals-count'] });
    queryClient.invalidateQueries({ queryKey: ['admin-officer-performance'] });
    queryClient.invalidateQueries({ queryKey: ['admin-users'] });
  }

  async function handleApprove(row) {
    setApprovingId(row.id);
    try {
      await adminApi.approveUser(row.id);
      toast.success(`${row.name} approved`);
      invalidateAfterDecision();
    } catch (error) {
      toast.error(extractApiErrorMessage(error, 'Unable to approve request'));
    } finally {
      setApprovingId(null);
    }
  }

  async function handleRejectSubmit(e) {
    e.preventDefault();
    const trimmed = rejectReason.trim();
    if (trimmed.length < 10 || trimmed.length > 500) {
      setRejectError('Rejection reason must be between 10 and 500 characters.');
      return;
    }

    setRejectError('');
    setRejecting(true);
    try {
      await adminApi.rejectUser(rejectTarget.id, { reason: trimmed });
      toast.success(`${rejectTarget.name} rejected`);
      setRejectTarget(null);
      setRejectReason('');
      invalidateAfterDecision();
    } catch (error) {
      const fieldErrors = extractFieldErrors(error);
      setRejectError(
        fieldErrors.reason || extractApiErrorMessage(error, 'Unable to reject request')
      );
    } finally {
      setRejecting(false);
    }
  }

  const columns = [
    {
      key: 'name',
      header: 'Applicant',
      render: (row) => (
        <div>
          <p className="font-medium text-slate-900">{row.name}</p>
          <p className="text-[13px] text-slate-500">{row.email}</p>
        </div>
      ),
    },
    {
      key: 'phone',
      header: 'Phone',
      render: (row) => <span className="font-mono text-xs text-slate-700">{row.phone || '-'}</span>,
    },
    {
      key: 'role',
      header: 'Role',
      render: (row) => (
        <span className="rounded-full border border-bordergray bg-canvas px-2.5 py-0.5 text-xs font-medium text-slate-700">
          {ROLE_LABELS[row.role] || row.role}
        </span>
      ),
    },
    {
      key: 'stateName',
      header: 'State',
      render: (row) => <span>{row.stateName || '-'}</span>,
    },
    {
      key: 'departmentName',
      header: 'Department',
      render: (row) => <span>{row.departmentName || '-'}</span>,
    },
    {
      key: 'createdAt',
      header: 'Requested',
      render: (row) => <RelativeTime date={row.createdAt} className="text-[13px] text-slate-500" />,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <div className="flex items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant="primary"
            loading={approvingId === row.id}
            onClick={() => handleApprove(row)}
          >
            <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Approve</span>
          </Button>
          <Button
            type="button"
            size="sm"
            variant="danger"
            disabled={approvingId === row.id}
            onClick={() => {
              setRejectReason('');
              setRejectError('');
              setRejectTarget(row);
            }}
          >
            <XCircle className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Reject</span>
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Staff Approvals"
        subtitle={
          isSuperAdmin
            ? 'Review pending state administrator registration requests.'
            : 'Review pending officer registration requests in your state.'
        }
      />

      <Card bodyClassName="p-0">
        {approvalsQuery.isError ? (
          <div className="p-8 text-center">
            <AlertCircle className="mx-auto h-7 w-7 text-red-600" strokeWidth={1.75} />
            <p className="mt-2 text-sm text-slate-700">
              {extractApiErrorMessage(approvalsQuery.error, 'Unable to load pending requests')}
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
                data={approvalsQuery.data?.content || []}
                loading={approvalsQuery.isLoading}
                emptyTitle="No pending requests"
                emptyText="All staff registration requests have been reviewed."
                renderMobileCard={(row) => (
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900">{row.name}</p>
                        <p className="truncate text-[13px] text-slate-500">{row.email}</p>
                      </div>
                      <span className="shrink-0 rounded-full border border-bordergray bg-canvas px-2.5 py-0.5 text-xs font-medium text-slate-700">
                        {ROLE_LABELS[row.role] || row.role}
                      </span>
                    </div>

                    <div className="space-y-1 text-[13px] text-slate-600">
                      <p>Phone: {row.phone || '-'}</p>
                      <p>
                        {row.stateName || '-'}
                        {row.departmentName ? ` · ${row.departmentName}` : ''}
                      </p>
                      <p className="text-xs text-slate-500">
                        Requested <RelativeTime date={row.createdAt} />
                      </p>
                    </div>

                    <div className="flex items-center gap-2 border-t border-bordergray pt-3">
                      <Button
                        type="button"
                        size="sm"
                        variant="primary"
                        loading={approvingId === row.id}
                        onClick={() => handleApprove(row)}
                      >
                        Approve
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="danger"
                        disabled={approvingId === row.id}
                        onClick={() => {
                          setRejectReason('');
                          setRejectError('');
                          setRejectTarget(row);
                        }}
                      >
                        Reject
                      </Button>
                    </div>
                  </div>
                )}
              />
            </div>

            <Pagination
              page={approvalsQuery.data?.page ?? page}
              totalPages={approvalsQuery.data?.totalPages ?? 0}
              totalElements={approvalsQuery.data?.totalElements ?? 0}
              onPageChange={setPage}
            />
          </>
        )}
      </Card>

      <Modal
        open={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        title={`Reject request — ${rejectTarget?.name || ''}`}
        footer={
          <>
            <Button type="button" variant="secondary" onClick={() => setRejectTarget(null)}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="reject-approval-form"
              variant="danger"
              loading={rejecting}
            >
              Confirm reject
            </Button>
          </>
        }
      >
        <form id="reject-approval-form" onSubmit={handleRejectSubmit} className="space-y-3">
          <div className="flex items-start gap-2.5 rounded-lg border border-bordergray bg-canvas p-3 text-sm">
            <UserCheck className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" strokeWidth={1.75} />
            <div>
              <p className="font-medium text-slate-900">{rejectTarget?.email}</p>
              <p className="text-[13px] text-slate-500">
                {ROLE_LABELS[rejectTarget?.role] || rejectTarget?.role}
                {rejectTarget?.stateName ? ` · ${rejectTarget.stateName}` : ''}
                {rejectTarget?.departmentName ? ` · ${rejectTarget.departmentName}` : ''}
              </p>
            </div>
          </div>

          <Textarea
            label="Rejection reason"
            rows={4}
            maxLength={500}
            value={rejectReason}
            onChange={(e) => {
              setRejectReason(e.target.value);
              if (rejectError) setRejectError('');
            }}
            placeholder="Explain why the request is rejected (minimum 10 characters)"
            error={rejectError}
          />
        </form>
      </Modal>
    </div>
  );
}
