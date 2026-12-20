import { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ImagePlus, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { complaintApi } from '../api/complaintApi';
import { Button } from './Button';
import { Modal } from './Modal';
import { Textarea } from './Textarea';
import { extractApiErrorMessage, extractFieldErrors } from '../utils/validators';

const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png'];

export function ResolveComplaintModal({ complaint, open, onClose, onResolved }) {
  const queryClient = useQueryClient();
  const fileInputRef = useRef(null);

  const [remarks, setRemarks] = useState('');
  const [error, setError] = useState('');
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState('');
  const [photoError, setPhotoError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setRemarks('');
      setError('');
      setPhotoError('');
      setPhotoFile(null);
      setPhotoPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return '';
      });
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  }, [open, complaint?.id]);

  useEffect(() => {
    return () => {
      if (photoPreviewUrl) {
        URL.revokeObjectURL(photoPreviewUrl);
      }
    };
  }, [photoPreviewUrl]);

  function handleSelectFile(file) {
    if (!file) return;
    const lowerName = file.name.toLowerCase();
    const validExt =
      lowerName.endsWith('.jpg') || lowerName.endsWith('.jpeg') || lowerName.endsWith('.png');
    const validType = ALLOWED_IMAGE_TYPES.includes(file.type);

    if (!validExt || !validType) {
      setPhotoError('Only JPG and PNG images are allowed.');
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setPhotoError('Image size must not exceed 2 MB.');
      return;
    }

    if (photoPreviewUrl) {
      URL.revokeObjectURL(photoPreviewUrl);
    }
    setPhotoError('');
    setPhotoFile(file);
    setPhotoPreviewUrl(URL.createObjectURL(file));
  }

  function handleRemovePhoto() {
    if (photoPreviewUrl) {
      URL.revokeObjectURL(photoPreviewUrl);
    }
    setPhotoFile(null);
    setPhotoPreviewUrl('');
    setPhotoError('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const trimmed = remarks.trim();
    if (!photoFile && !complaint?.resolutionImageUrl) {
      setPhotoError('Resolution proof photo is required.');
      return;
    }
    if (trimmed.length > 500) {
      setError('Resolution remarks must not exceed 500 characters.');
      return;
    }

    setError('');
    setPhotoError('');
    setSubmitting(true);
    try {
      if (photoFile) {
        try {
          await complaintApi.uploadResolutionImage(complaint.id, photoFile);
        } catch (uploadErr) {
          setPhotoError(
            extractApiErrorMessage(uploadErr, 'Unable to upload resolution proof photo')
          );
          return;
        }
      }
      await complaintApi.updateStatus(complaint.id, {
        newStatus: 'RESOLVED',
        remarks: trimmed || undefined,
      });
      toast.success(`${complaint.trackingId} marked as Resolved`);
      queryClient.invalidateQueries({ queryKey: ['officer-summary'] });
      queryClient.invalidateQueries({ queryKey: ['officer-complaints'] });
      queryClient.invalidateQueries({ queryKey: ['complaint-detail', String(complaint.id)] });
      onResolved?.();
      onClose();
    } catch (err) {
      const fieldErrors = extractFieldErrors(err);
      const message =
        fieldErrors.remarks ||
        extractApiErrorMessage(err, 'Unable to resolve complaint');
      setError(message);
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
          label="Resolution remarks (optional)"
          rows={3}
          maxLength={500}
          value={remarks}
          onChange={(e) => {
            setRemarks(e.target.value);
            if (error) setError('');
          }}
          placeholder="Optional details about the completed field work"
          error={error}
        />

        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-slate-700">
            Resolution proof photo <span className="text-red-600">*</span>
          </label>
          <input
            ref={fileInputRef}
            type="file"
            accept=".jpg,.jpeg,.png,image/jpeg,image/png"
            className="hidden"
            onChange={(e) => handleSelectFile(e.target.files?.[0])}
          />

          {photoPreviewUrl ? (
            <div className="relative inline-block overflow-hidden rounded-lg border border-bordergray bg-canvas">
              <img
                src={photoPreviewUrl}
                alt="Resolution proof preview"
                className="h-36 w-auto max-w-full object-cover"
              />
              <button
                type="button"
                onClick={handleRemovePhoto}
                aria-label="Remove resolution photo"
                className="absolute right-2 top-2 rounded-md border border-bordergray bg-white p-1 text-slate-700 shadow-sm hover:bg-slate-50"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-bordergray bg-canvas px-4 py-4 text-sm text-slate-600 transition-colors duration-150 hover:border-navy hover:bg-white hover:text-navy"
            >
              <ImagePlus className="h-[18px] w-[18px]" strokeWidth={1.75} />
              <span>Attach JPG or PNG photo (max 2 MB)</span>
            </button>
          )}

          {photoError && <p className="text-[13px] text-red-600">{photoError}</p>}
        </div>
      </form>
    </Modal>
  );
}
