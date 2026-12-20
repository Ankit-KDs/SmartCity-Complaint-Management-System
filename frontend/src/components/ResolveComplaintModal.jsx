import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { complaintApi } from '../api/complaintApi';
import { Button } from './Button';
import { Modal } from './Modal';
import { Textarea } from './Textarea';
import { extractApiErrorMessage, extractFieldErrors } from '../utils/validators';

export function ResolveComplaintModal({ complaint, open, onClose, onResolved }) {
  const queryClient = useQueryClient();
  const [remarks, setRemarks] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setRemarks('');
      setError('');
    }
  }, [open, complaint?.id]);

  async function handleSubmit(e) {
    e.preventDefault();
    const trimmed = remarks.trim();
    if (trimmed.length < 10 || trimmed.length > 500) {
      setError('Resolution remarks must be between 10 and 500 characters.');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      await complaintApi.updateStatus(complaint.id, {
        newStatus: 'RESOLVED',
        remarks: trimmed,
      });
      toast.success(`${complaint.trackingId} marked as Resolved`);
      queryClient.invalidateQueries({ queryKey: ['officer-summary'] });
      queryClient.invalidateQueries({ queryKey: ['officer-complaints'] });
      queryClient.invalidateQueries({ queryKey: ['complaint-detail', String(complaint.id)] });
      onResolved?.();
      onClose();
    } catch (err) {
      const fieldErrors = extractFieldErrors(err);
      setError(
        fieldErrors.remarks ||
          extractApiErrorMessage(err, 'Unable to resolve complaint')
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Resolve complaint — ${complaint?.trackingId || ''}`}
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="resolve-complaint-form"
            variant="accent"
            loading={submitting}
          >
            Mark resolved
          </Button>
        </>
      }
    >
      <form id="resolve-complaint-form" onSubmit={handleSubmit} className="space-y-4">
        {complaint && (
          <div className="rounded-lg border border-bordergray bg-canvas p-3 text-sm">
            <p className="font-medium text-slate-900">{complaint.title}</p>
            <p className="mt-0.5 text-[13px] text-slate-500">{complaint.address}</p>
          </div>
        )}

        <Textarea
          label="Resolution remarks"
          rows={4}
          maxLength={500}
          value={remarks}
          onChange={(e) => {
            setRemarks(e.target.value);
            if (error) setError('');
          }}
          placeholder="Describe the field work completed (minimum 10 characters)"
          error={error}
        />
      </form>
    </Modal>
  );
}
