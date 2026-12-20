import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  FileSearch,
  MapPin,
  RotateCcw,
  Star,
  UserCheck,
  ZoomIn,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { complaintApi } from '../api/complaintApi';
import { AssignOfficerModal } from '../components/AssignOfficerModal';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { EmptyState } from '../components/EmptyState';
import { LocationPreviewMap } from '../components/LocationPreviewMap';
import { Modal } from '../components/Modal';
import { PageHeader } from '../components/PageHeader';
import { PriorityBadge } from '../components/PriorityBadge';
import { RelativeTime } from '../components/RelativeTime';
import { ResolveComplaintModal } from '../components/ResolveComplaintModal';
import { SkeletonCard } from '../components/Skeleton';
import { SlaChip } from '../components/SlaChip';
import { StatusBadge } from '../components/StatusBadge';
import { StatusStepper } from '../components/StatusStepper';
import { Textarea } from '../components/Textarea';
import { Timeline } from '../components/Timeline';
import { useLive } from '../context/LiveContext';
import { useAuth } from '../hooks/useAuth';
import {
  formatFullDate,
  formatRelativeTime,
  formatStatusLabel,
} from '../utils/dateUtils';
import { extractApiErrorMessage, extractFieldErrors } from '../utils/validators';

const POLL_INTERVAL_MS = 15000;

function getImageSrc(imageUrl) {
  if (!imageUrl) return '';
  if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
    return imageUrl;
  }
  const apiBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api';
  const origin = apiBase.replace(/\/api\/?$/, '');
  return `${origin}${imageUrl.startsWith('/') ? '' : '/'}${imageUrl}`;
}

function readFeedbackFlag(complaintId) {
  try {
    return localStorage.getItem(`sc_feedback_${complaintId}`) === '1';
  } catch {
    return false;
  }
}

export function ComplaintDetailPage() {
  const { id } = useParams();
  const { isCitizen, isOfficer, isAdmin } = useAuth();
  const queryClient = useQueryClient();
  const { setLiveStatus } = useLive();

  const backPath = isOfficer
    ? '/officer/tasks'
    : isAdmin
    ? '/admin/complaints'
    : '/citizen/complaints';

  const prevStatusRef = useRef(null);
  const [nowTick, setNowTick] = useState(() => Date.now());
  const [activePhoto, setActivePhoto] = useState(null);

  const [startingWork, setStartingWork] = useState(false);
  const [resolveOpen, setResolveOpen] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);

  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [feedbackError, setFeedbackError] = useState('');
  const [submittingFeedback, setSubmittingFeedback] = useState(false);
  const [feedbackGiven, setFeedbackGiven] = useState(() => readFeedbackFlag(id));

  const [reopenOpen, setReopenOpen] = useState(false);
  const [reopenReason, setReopenReason] = useState('');
  const [reopenError, setReopenError] = useState('');
  const [submittingReopen, setSubmittingReopen] = useState(false);

  useEffect(() => {
    setFeedbackGiven(readFeedbackFlag(id));
    prevStatusRef.current = null;
  }, [id]);

  const detailQuery = useQuery({
    queryKey: ['complaint-detail', id],
    queryFn: () => complaintApi.getComplaintById(id),
    enabled: Boolean(id),
    refetchInterval: POLL_INTERVAL_MS,
    refetchIntervalInBackground: false,
    placeholderData: keepPreviousData,
    retry: (failureCount, error) => {
      const status = error?.response?.status;
      if (status === 403 || status === 404) return false;
      return failureCount < 1;
    },
  });

  const handleRefresh = useCallback(() => {
    detailQuery.refetch();
  }, [detailQuery]);

  useEffect(() => {
    setLiveStatus({
      active: Boolean(detailQuery.data),
      updatedAt: detailQuery.dataUpdatedAt || null,
      isFetching: detailQuery.isFetching,
      onRefresh: handleRefresh,
    });
  }, [detailQuery.data, detailQuery.dataUpdatedAt, detailQuery.isFetching, handleRefresh, setLiveStatus]);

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

  useEffect(() => {
    const timer = window.setInterval(() => setNowTick(Date.now()), 5000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const current = detailQuery.data;
    if (!current) return;
    if (prevStatusRef.current && prevStatusRef.current !== current.status) {
      toast.success(`${current.trackingId} is now ${formatStatusLabel(current.status)}`);
    }
    prevStatusRef.current = current.status;
  }, [detailQuery.data]);

  async function handleSubmitFeedback(e) {
    e.preventDefault();
    if (rating < 1 || rating > 5) {
      setFeedbackError('Select a rating from 1 to 5 stars.');
      return;
    }

    setFeedbackError('');
    setSubmittingFeedback(true);
    try {
      await complaintApi.submitFeedback(id, {
        rating,
        comment: comment.trim() || null,
      });
      try {
        localStorage.setItem(`sc_feedback_${id}`, '1');
      } catch {
        // Ignore storage errors.
      }
      setFeedbackGiven(true);
      toast.success('Thank you for your feedback');
    } catch (error) {
      if (error?.response?.status === 409) {
        try {
          localStorage.setItem(`sc_feedback_${id}`, '1');
        } catch {
          // Ignore storage errors.
        }
        setFeedbackGiven(true);
        toast('Feedback was already submitted for this complaint');
        return;
      }
      const fieldErrors = extractFieldErrors(error);
      setFeedbackError(
        fieldErrors.rating ||
          fieldErrors.comment ||
          extractApiErrorMessage(error, 'Unable to submit feedback')
      );
    } finally {
      setSubmittingFeedback(false);
    }
  }

  async function handleStartWork(complaint) {
    setStartingWork(true);
    try {
      await complaintApi.updateStatus(complaint.id, {
        newStatus: 'IN_PROGRESS',
        remarks: 'Field inspection started',
      });
      toast.success(`${complaint.trackingId} moved to In progress`);
      queryClient.invalidateQueries({ queryKey: ['complaint-detail', id] });
      queryClient.invalidateQueries({ queryKey: ['officer-summary'] });
      queryClient.invalidateQueries({ queryKey: ['officer-complaints'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
      queryClient.invalidateQueries({ queryKey: ['admin-complaints'] });
    } catch (error) {
      toast.error(extractApiErrorMessage(error, 'Unable to update status'));
    } finally {
      setStartingWork(false);
    }
  }

  async function handleReopenSubmit(e) {
    e.preventDefault();
    const trimmed = reopenReason.trim();
    if (trimmed.length < 10 || trimmed.length > 500) {
      setReopenError('Reason must be between 10 and 500 characters.');
      return;
    }

    setReopenError('');
    setSubmittingReopen(true);
    try {
      await complaintApi.reopenComplaint(id, { reason: trimmed });
      setReopenOpen(false);
      setReopenReason('');
      try {
        localStorage.removeItem(`sc_feedback_${id}`);
      } catch {
        // Ignore storage errors.
      }
      setFeedbackGiven(false);
      toast.success('Complaint reopened');
      await queryClient.invalidateQueries({ queryKey: ['complaint-detail', id] });
      queryClient.invalidateQueries({ queryKey: ['citizen-summary'] });
      queryClient.invalidateQueries({ queryKey: ['citizen-complaints-live'] });
      queryClient.invalidateQueries({ queryKey: ['citizen-complaints-table'] });
      queryClient.invalidateQueries({ queryKey: ['my-complaints'] });
    } catch (error) {
      const fieldErrors = extractFieldErrors(error);
      setReopenError(
        fieldErrors.reason ||
          extractApiErrorMessage(error, 'Unable to reopen complaint')
      );
    } finally {
      setSubmittingReopen(false);
    }
  }

  if (detailQuery.isLoading) {
    return (
      <div className="space-y-6">
        <SkeletonCard />
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <SkeletonCard />
            <SkeletonCard />
          </div>
          <SkeletonCard />
        </div>
      </div>
    );
  }

  const errStatus = detailQuery.error?.response?.status;
  if (detailQuery.isError || !detailQuery.data) {
    const isNotFoundOrForbidden = errStatus === 403 || errStatus === 404;
    return (
      <EmptyState
        icon={FileSearch}
        title="Complaint not found"
        text={
          isNotFoundOrForbidden
            ? 'The requested complaint does not exist or you do not have access to view it.'
            : extractApiErrorMessage(detailQuery.error, 'Complaint details could not be loaded.')
        }
        action={
          <Link
            to={backPath}
            className="inline-block rounded-md bg-navy px-4 py-2 text-sm font-medium text-white hover:bg-navy-dark"
          >
            Back to list
          </Link>
        }
      />
    );
  }

  const c = detailQuery.data;
  const fullImageUrl = getImageSrc(c.imageUrl);
  const fullResolutionImageUrl = getImageSrc(c.resolutionImageUrl);
  const hasBothPhotos = Boolean(fullImageUrl && fullResolutionImageUrl);

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${c.trackingId} — ${c.title}`}
        subtitle={
          detailQuery.dataUpdatedAt
            ? `Updated ${formatRelativeTime(detailQuery.dataUpdatedAt, nowTick)}`
            : undefined
        }
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            <PriorityBadge priority={c.priority} />
            <StatusBadge status={c.status} />
            <Link
              to={backPath}
              className="inline-flex items-center gap-2 rounded-md border border-bordergray bg-white px-3.5 py-1.5 text-sm font-medium text-slate-700 transition-colors duration-150 hover:bg-slate-50"
            >
              <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
              <span>Back</span>
            </Link>
          </div>
        }
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <Card title="Complaint details" subtitle={`${c.department} Department · ${c.category}`}>
            <div className="space-y-5">
              <StatusStepper status={c.status} />

              <div className="border-t border-bordergray pt-4">
                <p className="whitespace-pre-line text-sm text-slate-700">{c.description}</p>
              </div>

              <dl className="grid gap-4 rounded-lg border border-bordergray bg-canvas p-4 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-[13px] text-slate-500">Department & Category</dt>
                  <dd className="mt-0.5 font-medium text-slate-900">
                    {c.department} · {c.category}
                  </dd>
                </div>
                <div>
                  <dt className="text-[13px] text-slate-500">Assigned officer</dt>
                  <dd className="mt-0.5 flex items-center gap-1.5 font-medium text-slate-900">
                    <UserCheck className="h-4 w-4 text-slate-400" strokeWidth={1.75} />
                    <span>{c.assignedOfficerName || 'Not assigned yet'}</span>
                  </dd>
                </div>
                <div>
                  <dt className="text-[13px] text-slate-500">Created</dt>
                  <dd className="mt-0.5 text-slate-900">
                    <RelativeTime date={c.createdAt} />{' '}
                    <span className="text-xs text-slate-500">({formatFullDate(c.createdAt)})</span>
                  </dd>
                </div>
                <div>
                  <dt className="text-[13px] text-slate-500">SLA due</dt>
                  <dd className="mt-1 flex flex-wrap items-center gap-2">
                    <SlaChip slaDeadline={c.slaDeadline} status={c.status} />
                    <span className="text-xs text-slate-500">{formatFullDate(c.slaDeadline)}</span>
                  </dd>
                </div>
              </dl>

              <div className="space-y-3">
                <div className="flex items-start gap-2 text-sm text-slate-700">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" strokeWidth={1.75} />
                  <span>
                    {c.address} ({c.state})
                  </span>
                </div>
                <LocationPreviewMap latitude={c.latitude} longitude={c.longitude} />
              </div>

              {(fullImageUrl || fullResolutionImageUrl) && (
                <div className="space-y-3 border-t border-bordergray pt-4">
                  <p className="text-sm font-medium text-slate-700">
                    {hasBothPhotos ? 'Complaint & resolution photos' : fullResolutionImageUrl ? 'Resolution photo' : 'Attached photo'}
                  </p>
                  <div className={hasBothPhotos ? 'grid gap-4 sm:grid-cols-2' : ''}>
                    {fullImageUrl && (
                      <div className="space-y-1.5">
                        {hasBothPhotos && (
                          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                            Before
                          </p>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setActivePhoto({
                              url: fullImageUrl,
                              title: hasBothPhotos
                                ? `Before — ${c.trackingId}`
                                : `Photo — ${c.trackingId}`,
                            })
                          }
                          className="group relative inline-block w-full overflow-hidden rounded-lg border border-bordergray bg-canvas text-left sm:w-auto"
                        >
                          <img
                            src={fullImageUrl}
                            alt={`Citizen attachment for ${c.trackingId}`}
                            className="h-44 w-full max-w-full object-cover sm:w-auto"
                          />
                          <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-md border border-bordergray bg-white px-2 py-1 text-xs font-medium text-slate-800 shadow-sm">
                            <ZoomIn className="h-3.5 w-3.5" strokeWidth={1.75} />
                            <span>Enlarge</span>
                          </span>
                        </button>
                      </div>
                    )}

                    {fullResolutionImageUrl && (
                      <div className="space-y-1.5">
                        {hasBothPhotos && (
                          <p className="text-xs font-medium uppercase tracking-wider text-emerald-700">
                            After
                          </p>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setActivePhoto({
                              url: fullResolutionImageUrl,
                              title: hasBothPhotos
                                ? `After — ${c.trackingId}`
                                : `Resolution photo — ${c.trackingId}`,
                            })
                          }
                          className="group relative inline-block w-full overflow-hidden rounded-lg border border-bordergray bg-canvas text-left sm:w-auto"
                        >
                          <img
                            src={fullResolutionImageUrl}
                            alt={`Resolution proof for ${c.trackingId}`}
                            className="h-44 w-full max-w-full object-cover sm:w-auto"
                          />
                          <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-md border border-bordergray bg-white px-2 py-1 text-xs font-medium text-slate-800 shadow-sm">
                            <ZoomIn className="h-3.5 w-3.5" strokeWidth={1.75} />
                            <span>Enlarge</span>
                          </span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </Card>

          {isOfficer && (c.status === 'ASSIGNED' || c.status === 'IN_PROGRESS' || c.status === 'ESCALATED') && (
            <Card title="Update status" subtitle="Advance the complaint to the next valid status">
              <div className="flex flex-wrap items-center gap-3">
                {c.status === 'ASSIGNED' && (
                  <Button
                    type="button"
                    variant="primary"
                    loading={startingWork}
                    onClick={() => handleStartWork(c)}
                  >
                    Start work
                  </Button>
                )}
                {(c.status === 'IN_PROGRESS' || c.status === 'ESCALATED') && (
                  <Button type="button" variant="accent" onClick={() => setResolveOpen(true)}>
                    Mark as resolved
                  </Button>
                )}
              </div>
            </Card>
          )}

          {isAdmin && (c.status === 'SUBMITTED' || c.status === 'REOPENED' || c.status === 'ASSIGNED') && (
            <Card
              title="Assign officer"
              subtitle="Assign or reassign this complaint to an active officer in the same department and state."
              action={
                <Button type="button" variant="accent" onClick={() => setAssignOpen(true)}>
                  {c.assignedOfficerName ? 'Reassign officer' : 'Assign officer'}
                </Button>
              }
            >
              <p className="text-sm text-slate-600">
                Current officer:{' '}
                <strong className="font-medium text-slate-900">
                  {c.assignedOfficerName || 'Not assigned yet'}
                </strong>
              </p>
            </Card>
          )}

          {isCitizen && c.status === 'RESOLVED' && (
            <div className="space-y-6">
              {!feedbackGiven && (
                <Card
                  title="Rate this resolution"
                  subtitle="Share your experience with how this complaint was resolved."
                >
                  <form onSubmit={handleSubmitFeedback} className="space-y-4">
                    <div className="space-y-1.5">
                      <span className="block text-sm font-medium text-slate-700">Rating</span>
                      <div className="flex items-center gap-1.5" role="radiogroup" aria-label="Rating">
                        {[1, 2, 3, 4, 5].map((starValue) => {
                          const selected = starValue <= rating;
                          return (
                            <button
                              key={starValue}
                              type="button"
                              role="radio"
                              aria-checked={rating === starValue}
                              aria-label={`${starValue} ${starValue === 1 ? 'star' : 'stars'}`}
                              onClick={() => {
                                setRating(starValue);
                                if (feedbackError) setFeedbackError('');
                              }}
                              className="rounded-md p-1.5 transition-colors duration-150 hover:bg-amber-50"
                            >
                              <Star
                                className={`h-6 w-6 ${
                                  selected
                                    ? 'fill-accent text-accent'
                                    : 'text-slate-300'
                                }`}
                                strokeWidth={1.75}
                              />
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <Textarea
                      label="Comment (optional)"
                      rows={3}
                      maxLength={500}
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      placeholder="Optional remarks about the resolution quality"
                    />

                    {feedbackError && <p className="text-[13px] text-red-600">{feedbackError}</p>}

                    <Button type="submit" variant="accent" loading={submittingFeedback}>
                      Submit feedback
                    </Button>
                  </form>
                </Card>
              )}

              <Card
                title="Issue not resolved?"
                subtitle="You can reopen a resolved complaint within 7 days of resolution."
                action={
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => {
                      setReopenError('');
                      setReopenOpen(true);
                    }}
                  >
                    <RotateCcw className="h-4 w-4" strokeWidth={1.75} />
                    <span>Reopen complaint</span>
                  </Button>
                }
              >
                <p className="text-sm text-slate-600">
                  Reopening resets the SLA window and returns the complaint to the administration
                  queue for reassignment.
                </p>
              </Card>
            </div>
          )}
        </div>

        <div className="lg:col-span-5">
          <Card title="Status timeline" subtitle="Most recent updates shown first">
            <Timeline history={c.history} showChangedBy />
          </Card>
        </div>
      </div>

      <Modal
        open={Boolean(activePhoto)}
        onClose={() => setActivePhoto(null)}
        title={activePhoto?.title || `Photo — ${c.trackingId}`}
        maxWidth="max-w-3xl"
      >
        {activePhoto?.url && (
          <img
            src={activePhoto.url}
            alt={activePhoto.title || `Attachment for ${c.trackingId}`}
            className="max-h-[75vh] w-full rounded-md object-contain"
          />
        )}
      </Modal>

      <Modal
        open={reopenOpen}
        onClose={() => setReopenOpen(false)}
        title="Reopen complaint"
        footer={
          <>
            <Button type="button" variant="secondary" onClick={() => setReopenOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="reopen-complaint-form"
              variant="danger"
              loading={submittingReopen}
            >
              Confirm reopen
            </Button>
          </>
        }
      >
        <form id="reopen-complaint-form" onSubmit={handleReopenSubmit} className="space-y-3">
          <p className="text-sm text-slate-600">
            Explain why the issue needs further attention. Complaints can only be reopened within 7
            days of resolution.
          </p>
          <Textarea
            label="Reason for reopening"
            rows={4}
            maxLength={500}
            value={reopenReason}
            onChange={(e) => {
              setReopenReason(e.target.value);
              if (reopenError) setReopenError('');
            }}
            placeholder="Describe what remains unresolved (minimum 10 characters)"
            error={reopenError}
          />
        </form>
      </Modal>

      <ResolveComplaintModal
        complaint={c}
        open={resolveOpen}
        onClose={() => setResolveOpen(false)}
      />

      <AssignOfficerModal
        complaint={c}
        open={assignOpen}
        onClose={() => setAssignOpen(false)}
      />
    </div>
  );
}
