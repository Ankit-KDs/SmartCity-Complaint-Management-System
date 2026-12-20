import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  ImagePlus,
  Info,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { complaintApi } from '../api/complaintApi';
import { lookupApi } from '../api/lookupApi';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Input } from '../components/Input';
import { LocationPickerMap } from '../components/LocationPickerMap';
import { PageHeader } from '../components/PageHeader';
import { Select } from '../components/Select';
import { Textarea } from '../components/Textarea';
import { useAuth } from '../hooks/useAuth';
import { extractApiErrorMessage, extractFieldErrors } from '../utils/validators';

const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png'];

const PRIORITY_OPTIONS = [
  {
    value: 'LOW',
    label: 'Low',
    activeClass: 'border-slate-400 bg-slate-100 text-slate-900',
  },
  {
    value: 'MEDIUM',
    label: 'Medium',
    activeClass: 'border-sky-400 bg-sky-50 text-sky-900',
  },
  {
    value: 'HIGH',
    label: 'High',
    activeClass: 'border-amber-400 bg-amber-50 text-amber-900',
  },
  {
    value: 'CRITICAL',
    label: 'Critical',
    activeClass: 'border-red-400 bg-red-50 text-red-900',
  },
];

const INITIAL_FORM = {
  categoryId: '',
  title: '',
  description: '',
  priority: 'MEDIUM',
  address: '',
  latitude: null,
  longitude: null,
};

export function CitizenNewComplaintPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const fileInputRef = useRef(null);

  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState('');
  const [photoError, setPhotoError] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [createdComplaint, setCreatedComplaint] = useState(null);
  const [copied, setCopied] = useState(false);

  const categoriesQuery = useQuery({
    queryKey: ['categories'],
    queryFn: lookupApi.getCategories,
  });

  const categories = categoriesQuery.data || [];
  const categoryOptions = useMemo(
    () => categories.map((c) => ({ value: String(c.id), label: c.name })),
    [categories]
  );

  const selectedCategory = useMemo(
    () => categories.find((c) => String(c.id) === String(form.categoryId)) || null,
    [categories, form.categoryId]
  );

  useEffect(() => {
    return () => {
      if (photoPreviewUrl) {
        URL.revokeObjectURL(photoPreviewUrl);
      }
    };
  }, [photoPreviewUrl]);

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  }

  function handleSelectFile(file) {
    if (!file) return;
    const ext = file.name.toLowerCase();
    const validExt = ext.endsWith('.jpg') || ext.endsWith('.jpeg') || ext.endsWith('.png');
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

  function validate() {
    const nextErrors = {};
    const titleLen = form.title.trim().length;
    const descLen = form.description.trim().length;

    if (!form.categoryId) {
      nextErrors.categoryId = 'Category is required';
    }
    if (titleLen < 5 || titleLen > 120) {
      nextErrors.title = 'Title must be between 5 and 120 characters';
    }
    if (descLen < 20 || descLen > 2000) {
      nextErrors.description = 'Description must be between 20 and 2000 characters';
    }
    if (!form.address.trim()) {
      nextErrors.address = 'Address is required';
    } else if (form.address.trim().length > 300) {
      nextErrors.address = 'Address must not exceed 300 characters';
    }
    if (form.latitude === null || form.longitude === null) {
      nextErrors.coordinates = 'Please select the complaint location on the map';
    }
    return nextErrors;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const clientErrors = validate();
    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      const created = await complaintApi.createComplaint({
        categoryId: Number(form.categoryId),
        title: form.title.trim(),
        description: form.description.trim(),
        priority: form.priority,
        address: form.address.trim(),
        latitude: form.latitude,
        longitude: form.longitude,
      });

      if (photoFile) {
        try {
          await complaintApi.uploadImage(created.id, photoFile);
        } catch (imgErr) {
          toast.error(
            extractApiErrorMessage(imgErr, 'Complaint created, but image upload failed.')
          );
        }
      }

      queryClient.invalidateQueries({ queryKey: ['citizen-summary'] });
      queryClient.invalidateQueries({ queryKey: ['citizen-complaints-live'] });
      queryClient.invalidateQueries({ queryKey: ['citizen-complaints-table'] });
      queryClient.invalidateQueries({ queryKey: ['my-complaints'] });

      toast.success('Complaint registered');
      setCreatedComplaint(created);
    } catch (error) {
      const fieldErrors = extractFieldErrors(error);
      if (Object.keys(fieldErrors).length > 0) {
        setErrors(fieldErrors);
      }
      toast.error(extractApiErrorMessage(error, 'Unable to submit complaint'));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCopyTrackingId() {
    if (!createdComplaint?.trackingId) return;
    try {
      await navigator.clipboard.writeText(createdComplaint.trackingId);
      setCopied(true);
      toast.success('Tracking ID copied');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Unable to copy to clipboard');
    }
  }

  function handleRegisterAnother() {
    handleRemovePhoto();
    setForm(INITIAL_FORM);
    setErrors({});
    setCreatedComplaint(null);
    setCopied(false);
  }

  if (createdComplaint) {
    return (
      <div className="mx-auto max-w-xl space-y-6">
        <PageHeader title="Complaint registered" />
        <Card>
          <div className="space-y-6 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-emerald-200 bg-emerald-50 text-emerald-700">
              <CheckCircle2 className="h-6 w-6" strokeWidth={1.75} />
            </div>

            <div className="space-y-1.5">
              <h2 className="text-lg font-semibold text-slate-900">
                Your complaint has been submitted
              </h2>
              <p className="text-sm text-slate-600">
                Save your tracking ID below to follow status updates and resolution progress.
              </p>
            </div>

            <div className="rounded-lg border border-bordergray bg-canvas px-5 py-4">
              <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                Tracking ID
              </p>
              <p className="mt-1 font-mono text-2xl font-semibold tracking-tight text-navy">
                {createdComplaint.trackingId}
              </p>
              <div className="mt-3">
                <Button type="button" variant="secondary" size="sm" onClick={handleCopyTrackingId}>
                  {copied ? (
                    <Check className="h-4 w-4 text-emerald-600" strokeWidth={1.75} />
                  ) : (
                    <Copy className="h-4 w-4" strokeWidth={1.75} />
                  )}
                  <span>{copied ? 'Copied' : 'Copy tracking ID'}</span>
                </Button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 border-t border-bordergray pt-4">
              <Button
                type="button"
                variant="accent"
                onClick={() => navigate(`/track/${encodeURIComponent(createdComplaint.trackingId)}`)}
              >
                Track this complaint
              </Button>
              <Button type="button" variant="secondary" onClick={handleRegisterAnother}>
                Register another
              </Button>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Register a complaint"
        subtitle="Provide issue details and pin the exact location on the map."
        actions={
          <Link
            to="/citizen"
            className="inline-flex items-center gap-2 rounded-md border border-bordergray bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors duration-150 hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
            <span>Back to overview</span>
          </Link>
        }
      />

      <form onSubmit={handleSubmit} noValidate>
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <Card title="Complaint details">
              <div className="space-y-5">
                <div>
                  <Select
                    label="Category"
                    value={form.categoryId}
                    onChange={(e) => updateField('categoryId', e.target.value)}
                    options={categoryOptions}
                    placeholder={
                      categoriesQuery.isLoading ? 'Loading categories...' : 'Select a category'
                    }
                    disabled={categoriesQuery.isLoading}
                    error={
                      errors.categoryId ||
                      (categoriesQuery.isError ? 'Failed to load categories' : '')
                    }
                  />
                  {selectedCategory && (
                    <p className="mt-1.5 text-[13px] text-slate-600">
                      Handled by{' '}
                      <strong className="font-medium text-slate-900">
                        {selectedCategory.departmentName} Department
                      </strong>
                      , resolved within{' '}
                      <strong className="font-medium text-slate-900">
                        {selectedCategory.slaHours} hours
                      </strong>
                      .
                    </p>
                  )}
                </div>

                <Input
                  label="Title"
                  type="text"
                  maxLength={120}
                  value={form.title}
                  onChange={(e) => updateField('title', e.target.value)}
                  placeholder="Short summary of the issue"
                  error={errors.title}
                />

                <div>
                  <Textarea
                    label="Description"
                    rows={5}
                    maxLength={2000}
                    value={form.description}
                    onChange={(e) => updateField('description', e.target.value)}
                    placeholder="Describe the problem, visible impact, and nearby landmarks"
                    error={errors.description}
                  />
                  <div className="mt-1 flex items-center justify-between text-xs text-slate-500">
                    <span>Minimum 20 characters</span>
                    <span>{form.description.trim().length} / 2000</span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="block text-sm font-medium text-slate-700">Priority</span>
                  <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Priority">
                    {PRIORITY_OPTIONS.map((option) => {
                      const active = form.priority === option.value;
                      return (
                        <button
                          key={option.value}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => updateField('priority', option.value)}
                          className={`rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition-colors duration-150 ${
                            active
                              ? option.activeClass
                              : 'border-bordergray bg-white text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          {option.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <Input
                  label="Address"
                  type="text"
                  maxLength={300}
                  value={form.address}
                  onChange={(e) => updateField('address', e.target.value)}
                  placeholder="Street, ward, sector, or nearest landmark"
                  error={errors.address}
                />

                <div className="space-y-2">
                  <span className="block text-sm font-medium text-slate-700">
                    Photo attachment (optional)
                  </span>

                  {!photoFile ? (
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => fileInputRef.current?.click()}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          fileInputRef.current?.click();
                        }
                      }}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setIsDragging(true);
                      }}
                      onDragLeave={() => setIsDragging(false)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setIsDragging(false);
                        const dropped = e.dataTransfer.files?.[0];
                        handleSelectFile(dropped);
                      }}
                      className={`cursor-pointer rounded-lg border border-dashed px-4 py-6 text-center transition-colors duration-150 ${
                        isDragging
                          ? 'border-navy bg-slate-50'
                          : 'border-bordergray bg-canvas/50 hover:border-slate-400'
                      }`}
                    >
                      <ImagePlus
                        className="mx-auto h-6 w-6 text-slate-400"
                        strokeWidth={1.75}
                      />
                      <p className="mt-2 text-sm font-medium text-slate-700">
                        Drag and drop an image here, or click to browse
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">JPG or PNG only, max 2 MB</p>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-4 rounded-lg border border-bordergray bg-canvas p-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <img
                          src={photoPreviewUrl}
                          alt="Complaint preview"
                          className="h-14 w-14 shrink-0 rounded border border-bordergray object-cover"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-slate-900">
                            {photoFile.name}
                          </p>
                          <p className="text-xs text-slate-500">
                            {(photoFile.size / 1024).toFixed(1)} KB
                          </p>
                        </div>
                      </div>
                      <Button type="button" variant="secondary" size="sm" onClick={handleRemovePhoto}>
                        <X className="h-4 w-4" strokeWidth={1.75} />
                        <span>Remove</span>
                      </Button>
                    </div>
                  )}

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                    className="hidden"
                    onChange={(e) => handleSelectFile(e.target.files?.[0])}
                  />
                  {photoError && <p className="text-[13px] text-red-600">{photoError}</p>}
                </div>

                <div className="border-t border-bordergray pt-4">
                  <Button type="submit" variant="accent" size="lg" loading={submitting} className="w-full sm:w-auto">
                    Submit complaint
                  </Button>
                </div>
              </div>
            </Card>
          </div>

          <div className="space-y-6 lg:col-span-5">
            <Card title="Location on map" subtitle="Drag the pin or click anywhere on the map">
              <LocationPickerMap
                stateName={user?.stateName}
                latitude={form.latitude}
                longitude={form.longitude}
                onChange={(lat, lng) => {
                  setForm((prev) => ({ ...prev, latitude: lat, longitude: lng }));
                  if (errors.coordinates) {
                    setErrors((prev) => ({ ...prev, coordinates: '' }));
                  }
                }}
                error={errors.coordinates}
              />
            </Card>

            <Card title="Submission guidelines">
              <ul className="space-y-2.5 text-[13px] text-slate-600">
                <li className="flex items-start gap-2.5">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-navy" strokeWidth={1.75} />
                  <span>Pin the exact spot on the map so field teams can locate the issue quickly.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-navy" strokeWidth={1.75} />
                  <span>Higher priority reduces the SLA window (High: 0.75x, Critical: 0.50x).</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-navy" strokeWidth={1.75} />
                  <span>Attach a clear JPG or PNG photo up to 2 MB when possible.</span>
                </li>
              </ul>
            </Card>
          </div>
        </div>
      </form>
    </div>
  );
}
