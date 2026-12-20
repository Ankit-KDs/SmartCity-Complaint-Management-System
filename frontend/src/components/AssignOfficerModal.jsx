import { useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { complaintApi } from '../api/complaintApi';
import { lookupApi } from '../api/lookupApi';
import { Button } from './Button';
import { Modal } from './Modal';
import { Select } from './Select';
import { Textarea } from './Textarea';
import { extractApiErrorMessage, extractFieldErrors } from '../utils/validators';

export function AssignOfficerModal({ complaint, open, onClose, onAssigned }) {
  const queryClient = useQueryClient();
  const [officerId, setOfficerId] = useState('');
  const [remarks, setRemarks] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const departmentsQuery = useQuery({
    queryKey: ['departments'],
    queryFn: lookupApi.getDepartments,
    enabled: open,
  });

  const statesQuery = useQuery({
    queryKey: ['states'],
    queryFn: lookupApi.getStates,
    enabled: open,
  });

  const departmentId = useMemo(() => {
    if (!complaint?.department || !departmentsQuery.data) return undefined;
    return departmentsQuery.data.find((d) => d.name === complaint.department)?.id;
  }, [complaint?.department, departmentsQuery.data]);

  const stateId = useMemo(() => {
    if (!complaint?.state || !statesQuery.data) return undefined;
    return statesQuery.data.find((s) => s.name === complaint.state)?.id;
  }, [complaint?.state, statesQuery.data]);

  const officersQuery = useQuery({
    queryKey: ['eligible-officers', departmentId, stateId],
    queryFn: () => lookupApi.getOfficers({ departmentId, stateId }),
    enabled: open && Boolean(departmentId) && Boolean(stateId),
  });

  useEffect(() => {
    if (open) {
      setOfficerId('');
      setRemarks('');
      setError('');
    }
  }, [open, complaint?.id]);

  const officerOptions = useMemo(
    () =>
      (officersQuery.data || []).map((o) => ({
        value: String(o.id),
        label: `${o.name} (${o.openComplaintCount} open)`,
      })),
    [officersQuery.data]
  );

  async function handleSubmit(e) {
    e.preventDefault();
    if (!officerId) {
      setError('Select an officer');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      await complaintApi.assignComplaint(complaint.id, {
        officerId: Number(officerId),
        remarks: remarks.trim() || undefined,
      });
      toast.success(`${complaint.trackingId} assigned`);
      queryClient.invalidateQueries({ queryKey: ['admin-complaints'] });
      queryClient.invalidateQueries({ queryKey: ['admin-escalated'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
      queryClient.invalidateQueries({ queryKey: ['admin-officer-performance'] });
      queryClient.invalidateQueries({ queryKey: ['admin-officers'] });
      queryClient.invalidateQueries({ queryKey: ['complaint-detail', String(complaint.id)] });
      onAssigned?.();
      onClose();
    } catch (err) {
      const fieldErrors = extractFieldErrors(err);
      setError(
        fieldErrors.officerId ||
          extractApiErrorMessage(err, 'Unable to assign officer')
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Assign officer — ${complaint?.trackingId || ''}`}
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="assign-officer-form"
            variant="accent"
            loading={submitting}
          >
            Assign
          </Button>
        </>
      }
    >
      <form id="assign-officer-form" onSubmit={handleSubmit} className="space-y-4">
        {complaint && (
          <div className="rounded-lg border border-bordergray bg-canvas p-3 text-sm">
            <p className="font-medium text-slate-900">{complaint.title}</p>
            <p className="mt-0.5 text-[13px] text-slate-500">
              {complaint.state} · {complaint.department} Department · {complaint.category}
            </p>
          </div>
        )}

        <Select
          label="Eligible officer"
          value={officerId}
          onChange={(e) => {
            setOfficerId(e.target.value);
            if (error) setError('');
          }}
          options={officerOptions}
          placeholder={
            officersQuery.isLoading
              ? 'Loading eligible officers...'
              : officerOptions.length === 0
              ? 'No active officers in this state and department'
              : 'Select an officer'
          }
          disabled={officersQuery.isLoading || officerOptions.length === 0}
          error={error}
        />

        <Textarea
          label="Remarks (optional)"
          rows={3}
          maxLength={500}
          value={remarks}
          onChange={(e) => setRemarks(e.target.value)}
          placeholder="Optional instructions for the assigned officer"
        />
      </form>
    </Modal>
  );
}
