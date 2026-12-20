package com.smartcity.complaint.service;

import com.smartcity.complaint.dto.AssignComplaintRequest;
import com.smartcity.complaint.dto.ComplaintDetailResponse;
import com.smartcity.complaint.dto.ComplaintResponse;
import com.smartcity.complaint.dto.CreateComplaintRequest;
import com.smartcity.complaint.dto.FeedbackRequest;
import com.smartcity.complaint.dto.FeedbackResponse;
import com.smartcity.complaint.dto.PageResponse;
import com.smartcity.complaint.dto.PublicComplaintTrackResponse;
import com.smartcity.complaint.dto.ReopenComplaintRequest;
import com.smartcity.complaint.dto.StatusHistoryResponse;
import com.smartcity.complaint.dto.UpdateStatusRequest;
import com.smartcity.complaint.entity.Category;
import com.smartcity.complaint.entity.Complaint;
import com.smartcity.complaint.entity.ComplaintStatus;
import com.smartcity.complaint.entity.ComplaintStatusHistory;
import com.smartcity.complaint.entity.Feedback;
import com.smartcity.complaint.entity.Priority;
import com.smartcity.complaint.entity.Role;
import com.smartcity.complaint.entity.State;
import com.smartcity.complaint.entity.User;
import com.smartcity.complaint.exception.BadRequestException;
import com.smartcity.complaint.exception.DuplicateResourceException;
import com.smartcity.complaint.exception.ResourceNotFoundException;
import com.smartcity.complaint.repository.CategoryRepository;
import com.smartcity.complaint.repository.ComplaintRepository;
import com.smartcity.complaint.repository.ComplaintSpecification;
import com.smartcity.complaint.repository.ComplaintStatusHistoryRepository;
import com.smartcity.complaint.repository.FeedbackRepository;
import com.smartcity.complaint.repository.UserRepository;
import com.smartcity.complaint.security.AccessGuard;
import com.smartcity.complaint.util.CurrentUserUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class ComplaintService {

    private static final Map<ComplaintStatus, Set<ComplaintStatus>> ALLOWED_TRANSITIONS = Map.of(
            ComplaintStatus.SUBMITTED, Set.of(ComplaintStatus.ASSIGNED),
            ComplaintStatus.ASSIGNED, Set.of(ComplaintStatus.IN_PROGRESS, ComplaintStatus.ASSIGNED),
            ComplaintStatus.IN_PROGRESS, Set.of(ComplaintStatus.RESOLVED),
            ComplaintStatus.ESCALATED, Set.of(ComplaintStatus.IN_PROGRESS, ComplaintStatus.RESOLVED),
            ComplaintStatus.RESOLVED, Set.of(ComplaintStatus.REOPENED),
            ComplaintStatus.REOPENED, Set.of(ComplaintStatus.ASSIGNED)
    );

    private static final Set<String> ALLOWED_SORT_FIELDS = Set.of(
            "createdAt", "slaDeadline", "priority", "status", "escalationLevel"
    );

    private final ComplaintRepository complaintRepository;
    private final CategoryRepository categoryRepository;
    private final UserRepository userRepository;
    private final ComplaintStatusHistoryRepository historyRepository;
    private final FeedbackRepository feedbackRepository;
    private final FileStorageService fileStorageService;
    private final CurrentUserUtil currentUserUtil;
    private final AccessGuard accessGuard;
    private final RealtimeEventService realtimeEventService;

    @Transactional
    public ComplaintResponse createComplaint(CreateComplaintRequest request) {
        User citizen = currentUserUtil.getCurrentUser();
        State state = citizen.getState();
        if (state == null) {
            throw new BadRequestException("Citizen account must belong to a state");
        }

        Category category = categoryRepository.findWithDepartmentById(request.getCategoryId())
                .orElseThrow(() -> new ResourceNotFoundException("Category not found with id: " + request.getCategoryId()));

        Priority priority = request.getPriority() != null ? request.getPriority() : Priority.MEDIUM;
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime slaDeadline = calculateSlaDeadline(now, category.getSlaHours(), priority);

        // Flush first with a unique placeholder (<= 30 chars) so the DB-generated id can build a race-free trackingId.
        Complaint complaint = Complaint.builder()
                .trackingId(generateTempTrackingId())
                .title(request.getTitle().trim())
                .description(request.getDescription().trim())
                .category(category)
                .state(state)
                .citizen(citizen)
                .status(ComplaintStatus.SUBMITTED)
                .priority(priority)
                .address(request.getAddress().trim())
                .latitude(request.getLatitude())
                .longitude(request.getLongitude())
                .slaDeadline(slaDeadline)
                .escalated(false)
                .escalationLevel(0)
                .createdAt(now)
                .updatedAt(now)
                .build();

        complaint = complaintRepository.saveAndFlush(complaint);
        complaint.setTrackingId(formatTrackingId(complaint.getCreatedAt().getYear(), complaint.getId()));

        recordHistory(complaint, null, ComplaintStatus.SUBMITTED, citizen, "Complaint registered");
        publishEvent(complaint, "COMPLAINT_CREATED", complaint.getTrackingId() + " submitted");

        return toComplaintResponse(complaint);
    }

    @Transactional
    public ComplaintResponse uploadImage(Long complaintId, MultipartFile file) {
        User citizen = currentUserUtil.getCurrentUser();
        Complaint complaint = findDetailedComplaint(complaintId);
        accessGuard.checkCitizenOwner(complaint, citizen);

        complaint.setImageUrl(fileStorageService.storeImage(file));
        return toComplaintResponse(complaint);
    }

    @Transactional
    public ComplaintResponse uploadResolutionImage(Long complaintId, MultipartFile file) {
        User officer = currentUserUtil.getCurrentUser();
        Complaint complaint = findDetailedComplaint(complaintId);
        verifyAssignedOfficer(complaint, officer, "You can only upload resolution proof for complaints assigned to you");

        if (complaint.getStatus() != ComplaintStatus.IN_PROGRESS
                && complaint.getStatus() != ComplaintStatus.ESCALATED) {
            throw new BadRequestException("Resolution image can only be uploaded when status is IN_PROGRESS or ESCALATED");
        }

        complaint.setResolutionImageUrl(fileStorageService.storeImage(file));
        return toComplaintResponse(complaint);
    }

    @Transactional
    public ComplaintResponse assignComplaint(Long complaintId, AssignComplaintRequest request) {
        User admin = currentUserUtil.getCurrentUser();
        Complaint complaint = findDetailedComplaint(complaintId);
        accessGuard.checkAdminComplaintAccess(complaint, admin);

        ComplaintStatus oldStatus = complaint.getStatus();
        validateTransition(oldStatus, ComplaintStatus.ASSIGNED);

        User officer = userRepository.findWithDetailsById(request.getOfficerId())
                .orElseThrow(() -> new ResourceNotFoundException("Officer not found with id: " + request.getOfficerId()));

        if (officer.getRole() != Role.OFFICER || !officer.isEnabled()) {
            throw new BadRequestException("Selected user is not an active officer");
        }
        if (officer.getDepartment() == null
                || !officer.getDepartment().getId().equals(complaint.getCategory().getDepartment().getId())) {
            throw new BadRequestException("Officer must belong to the same department as the complaint category");
        }
        if (officer.getState() == null
                || !officer.getState().getId().equals(complaint.getState().getId())) {
            throw new BadRequestException("Officer must belong to the same state as the complaint");
        }

        complaint.setAssignedOfficer(officer);
        complaint.setStatus(ComplaintStatus.ASSIGNED);

        String remarks = StringUtils.hasText(request.getRemarks())
                ? request.getRemarks().trim()
                : "Assigned to " + officer.getName();
        recordHistory(complaint, oldStatus, ComplaintStatus.ASSIGNED, admin, remarks);
        publishEvent(complaint, "COMPLAINT_ASSIGNED", complaint.getTrackingId() + " assigned to " + officer.getName());

        return toComplaintResponse(complaint);
    }

    @Transactional
    public ComplaintResponse updateStatus(Long complaintId, UpdateStatusRequest request) {
        User officer = currentUserUtil.getCurrentUser();
        ComplaintStatus newStatus = request.getNewStatus();
        if (newStatus != ComplaintStatus.IN_PROGRESS && newStatus != ComplaintStatus.RESOLVED) {
            throw new BadRequestException("Officers can only set status to IN_PROGRESS or RESOLVED");
        }

        Complaint complaint = findDetailedComplaint(complaintId);
        verifyAssignedOfficer(complaint, officer, "You can only update complaints assigned to you");

        ComplaintStatus oldStatus = complaint.getStatus();
        validateTransition(oldStatus, newStatus);

        if (newStatus == ComplaintStatus.RESOLVED && !StringUtils.hasText(complaint.getResolutionImageUrl())) {
            throw new BadRequestException("Resolution proof photo is required when resolving a complaint");
        }

        complaint.setStatus(newStatus);
        if (newStatus == ComplaintStatus.RESOLVED) {
            complaint.setResolvedAt(LocalDateTime.now());
        }

        String trimmedRemarks = request.getRemarks() != null ? request.getRemarks().trim() : "";
        String defaultRemarks = newStatus == ComplaintStatus.RESOLVED
                ? "Complaint resolved with photo proof"
                : "Work started on complaint";
        String remarks = StringUtils.hasText(trimmedRemarks) ? trimmedRemarks : defaultRemarks;
        recordHistory(complaint, oldStatus, newStatus, officer, remarks);
        String label = newStatus == ComplaintStatus.RESOLVED ? "Resolved" : "In progress";
        publishEvent(complaint, "STATUS_UPDATED", complaint.getTrackingId() + " is now " + label);

        return toComplaintResponse(complaint);
    }

    @Transactional
    public ComplaintResponse reopenComplaint(Long complaintId, ReopenComplaintRequest request) {
        User citizen = currentUserUtil.getCurrentUser();
        Complaint complaint = findDetailedComplaint(complaintId);
        accessGuard.checkCitizenOwner(complaint, citizen);

        ComplaintStatus oldStatus = complaint.getStatus();
        validateTransition(oldStatus, ComplaintStatus.REOPENED);

        if (complaint.getResolvedAt() == null
                || complaint.getResolvedAt().isBefore(LocalDateTime.now().minusDays(7))) {
            throw new BadRequestException("Complaints can only be reopened within 7 days of resolution");
        }

        complaint.setStatus(ComplaintStatus.REOPENED);
        complaint.setSlaDeadline(LocalDateTime.now().plusHours(complaint.getCategory().getSlaHours()));
        complaint.setEscalationLevel(0);
        complaint.setEscalated(false);
        complaint.setResolvedAt(null);

        recordHistory(complaint, oldStatus, ComplaintStatus.REOPENED, citizen, request.getReason().trim());
        publishEvent(complaint, "COMPLAINT_REOPENED", complaint.getTrackingId() + " was reopened");

        return toComplaintResponse(complaint);
    }

    @Transactional
    public FeedbackResponse submitFeedback(Long complaintId, FeedbackRequest request) {
        User citizen = currentUserUtil.getCurrentUser();
        Complaint complaint = findDetailedComplaint(complaintId);
        accessGuard.checkCitizenOwner(complaint, citizen);

        if (complaint.getStatus() != ComplaintStatus.RESOLVED) {
            throw new BadRequestException("Feedback can only be submitted for resolved complaints");
        }
        if (feedbackRepository.existsByComplaintId(complaint.getId())) {
            throw new DuplicateResourceException("Feedback already exists for this complaint");
        }

        Feedback feedback = Feedback.builder()
                .complaint(complaint)
                .rating(request.getRating())
                .comment(StringUtils.hasText(request.getComment()) ? request.getComment().trim() : null)
                .build();

        Feedback saved = feedbackRepository.save(feedback);
        return FeedbackResponse.builder()
                .id(saved.getId())
                .complaintId(complaint.getId())
                .trackingId(complaint.getTrackingId())
                .rating(saved.getRating())
                .comment(saved.getComment())
                .createdAt(saved.getCreatedAt())
                .build();
    }

    @Transactional(readOnly = true)
    public PageResponse<ComplaintResponse> getAdminComplaints(
            int page,
            int size,
            String sortBy,
            String sortDir,
            ComplaintStatus status,
            Priority priority,
            Long categoryId,
            Long departmentId,
            Long officerId,
            Long stateId,
            Boolean escalated,
            Boolean overdue,
            LocalDate fromDate,
            LocalDate toDate,
            String keyword) {
        User admin = currentUserUtil.getCurrentUser();
        Long scopedStateId = accessGuard.resolveAdminStateScope(admin, stateId);

        String safeSortField = ALLOWED_SORT_FIELDS.contains(sortBy) ? sortBy : "createdAt";
        Sort.Direction direction = "asc".equalsIgnoreCase(sortDir) ? Sort.Direction.ASC : Sort.Direction.DESC;
        Pageable pageable = PageRequest.of(
                Math.max(page, 0),
                Math.min(Math.max(size, 1), 50),
                Sort.by(direction, safeSortField)
        );

        Specification<Complaint> spec = ComplaintSpecification.withFilters(
                scopedStateId, status, priority, categoryId, departmentId,
                officerId, escalated, overdue, fromDate, toDate, keyword
        );
        return toPageResponse(complaintRepository.findAll(spec, pageable));
    }

    @Transactional(readOnly = true)
    public PageResponse<ComplaintResponse> getEscalatedComplaints(int page, int size, Long stateId) {
        User admin = currentUserUtil.getCurrentUser();
        Long scopedStateId = accessGuard.resolveAdminStateScope(admin, stateId);

        Pageable pageable = PageRequest.of(
                Math.max(page, 0),
                Math.min(Math.max(size, 1), 50),
                Sort.by(Sort.Order.desc("escalationLevel"), Sort.Order.asc("slaDeadline"))
        );

        Specification<Complaint> spec = ComplaintSpecification.activeEscalated(scopedStateId);
        return toPageResponse(complaintRepository.findAll(spec, pageable));
    }

    @Transactional(readOnly = true)
    public PageResponse<ComplaintResponse> getMyComplaints(int page, int size, ComplaintStatus status) {
        User citizen = currentUserUtil.getCurrentUser();
        Pageable pageable = PageRequest.of(
                Math.max(page, 0),
                Math.min(Math.max(size, 1), 50),
                Sort.by(Sort.Direction.DESC, "createdAt")
        );

        Page<Complaint> complaintPage = status != null
                ? complaintRepository.findByCitizenIdAndStatus(citizen.getId(), status, pageable)
                : complaintRepository.findByCitizenId(citizen.getId(), pageable);

        return toPageResponse(complaintPage);
    }

    @Transactional(readOnly = true)
    public PageResponse<ComplaintResponse> getOfficerComplaints(int page, int size, ComplaintStatus status) {
        User officer = currentUserUtil.getCurrentUser();
        Pageable pageable = PageRequest.of(
                Math.max(page, 0),
                Math.min(Math.max(size, 1), 50),
                Sort.by(Sort.Direction.ASC, "slaDeadline")
        );

        Page<Complaint> complaintPage = status != null
                ? complaintRepository.findByAssignedOfficerIdAndStatus(officer.getId(), status, pageable)
                : complaintRepository.findByAssignedOfficerId(officer.getId(), pageable);

        return toPageResponse(complaintPage);
    }

    @Transactional(readOnly = true)
    public ComplaintDetailResponse getComplaintById(Long id) {
        User currentUser = currentUserUtil.getCurrentUser();
        Complaint complaint = findDetailedComplaint(id);
        accessGuard.checkComplaintReadAccess(complaint, currentUser);

        List<StatusHistoryResponse> history = historyRepository
                .findByComplaintIdOrderByChangedAtAsc(complaint.getId())
                .stream()
                .map(entry -> StatusHistoryResponse.builder()
                        .oldStatus(entry.getOldStatus())
                        .newStatus(entry.getNewStatus())
                        .changedBy(entry.getChangedBy() != null ? entry.getChangedBy().getName() : "System")
                        .remarks(entry.getRemarks())
                        .changedAt(entry.getChangedAt())
                        .build())
                .toList();

        return ComplaintDetailResponse.builder()
                .id(complaint.getId())
                .trackingId(complaint.getTrackingId())
                .title(complaint.getTitle())
                .description(complaint.getDescription())
                .category(complaint.getCategory().getName())
                .department(complaint.getCategory().getDepartment().getName())
                .state(complaint.getState().getName())
                .status(complaint.getStatus())
                .priority(complaint.getPriority())
                .address(complaint.getAddress())
                .latitude(complaint.getLatitude())
                .longitude(complaint.getLongitude())
                .imageUrl(complaint.getImageUrl())
                .resolutionImageUrl(complaint.getResolutionImageUrl())
                .assignedOfficerName(complaint.getAssignedOfficer() != null
                        ? complaint.getAssignedOfficer().getName() : null)
                .escalated(complaint.isEscalated())
                .escalationLevel(complaint.getEscalationLevel())
                .slaDeadline(complaint.getSlaDeadline())
                .createdAt(complaint.getCreatedAt())
                .resolvedAt(complaint.getResolvedAt())
                .history(history)
                .build();
    }

    @Transactional(readOnly = true)
    public PublicComplaintTrackResponse trackByTrackingId(String trackingId) {
        String normalized = trackingId.trim().toUpperCase();
        Complaint complaint = complaintRepository.findByTrackingId(normalized)
                .orElseThrow(() -> new ResourceNotFoundException("Complaint not found with trackingId: " + normalized));

        List<StatusHistoryResponse> history = historyRepository
                .findByComplaintIdOrderByChangedAtAsc(complaint.getId())
                .stream()
                .map(entry -> StatusHistoryResponse.builder()
                        .oldStatus(entry.getOldStatus())
                        .newStatus(entry.getNewStatus())
                        .remarks(entry.getRemarks())
                        .changedAt(entry.getChangedAt())
                        .build())
                .toList();

        return PublicComplaintTrackResponse.builder()
                .trackingId(complaint.getTrackingId())
                .title(complaint.getTitle())
                .category(complaint.getCategory().getName())
                .department(complaint.getCategory().getDepartment().getName())
                .status(complaint.getStatus())
                .priority(complaint.getPriority())
                .createdAt(complaint.getCreatedAt())
                .slaDeadline(complaint.getSlaDeadline())
                .history(history)
                .build();
    }

    public static LocalDateTime calculateSlaDeadline(LocalDateTime baseTime, int slaHours, Priority priority) {
        double multiplier = switch (priority) {
            case HIGH -> 0.75;
            case CRITICAL -> 0.50;
            case LOW, MEDIUM -> 1.0;
        };
        long minutes = Math.round(slaHours * 60.0 * multiplier);
        return baseTime.plus(Duration.ofMinutes(minutes));
    }

    public static String generateTempTrackingId() {
        return "TMP-" + UUID.randomUUID().toString().replace("-", "").substring(0, 24);
    }

    public static String formatTrackingId(int year, long id) {
        return String.format("SC-%d-%06d", year, id);
    }

    private void publishEvent(Complaint complaint, String eventType, String message) {
        if (realtimeEventService != null) {
            realtimeEventService.publishComplaintEvent(complaint, eventType, message);
        }
    }

    private Complaint findDetailedComplaint(Long id) {
        return complaintRepository.findDetailedById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Complaint not found with id: " + id));
    }

    private void validateTransition(ComplaintStatus from, ComplaintStatus to) {
        Set<ComplaintStatus> allowed = ALLOWED_TRANSITIONS.getOrDefault(from, Set.of());
        if (!allowed.contains(to)) {
            throw new BadRequestException("Cannot move from " + from + " to " + to);
        }
    }

    private void recordHistory(Complaint complaint,
                               ComplaintStatus oldStatus,
                               ComplaintStatus newStatus,
                               User changedBy,
                               String remarks) {
        historyRepository.save(ComplaintStatusHistory.builder()
                .complaint(complaint)
                .oldStatus(oldStatus)
                .newStatus(newStatus)
                .changedBy(changedBy)
                .remarks(remarks)
                .build());
    }

    private PageResponse<ComplaintResponse> toPageResponse(Page<Complaint> complaintPage) {
        return PageResponse.<ComplaintResponse>builder()
                .content(complaintPage.getContent().stream().map(this::toComplaintResponse).toList())
                .page(complaintPage.getNumber())
                .size(complaintPage.getSize())
                .totalElements(complaintPage.getTotalElements())
                .totalPages(complaintPage.getTotalPages())
                .last(complaintPage.isLast())
                .build();
    }

    private ComplaintResponse toComplaintResponse(Complaint complaint) {
        return ComplaintResponse.builder()
                .id(complaint.getId())
                .trackingId(complaint.getTrackingId())
                .title(complaint.getTitle())
                .description(complaint.getDescription())
                .category(complaint.getCategory().getName())
                .department(complaint.getCategory().getDepartment().getName())
                .state(complaint.getState().getName())
                .status(complaint.getStatus())
                .priority(complaint.getPriority())
                .address(complaint.getAddress())
                .latitude(complaint.getLatitude())
                .longitude(complaint.getLongitude())
                .imageUrl(complaint.getImageUrl())
                .resolutionImageUrl(complaint.getResolutionImageUrl())
                .assignedOfficerName(complaint.getAssignedOfficer() != null
                        ? complaint.getAssignedOfficer().getName() : null)
                .escalated(complaint.isEscalated())
                .escalationLevel(complaint.getEscalationLevel())
                .slaDeadline(complaint.getSlaDeadline())
                .createdAt(complaint.getCreatedAt())
                .resolvedAt(complaint.getResolvedAt())
                .build();
    }

    private void verifyAssignedOfficer(Complaint complaint, User officer, String message) {
        if (complaint.getAssignedOfficer() == null
                || !complaint.getAssignedOfficer().getId().equals(officer.getId())) {
            throw new AccessDeniedException(message);
        }
    }
}
