package com.smartcity.complaint.service;

import com.smartcity.complaint.dto.ComplaintResponse;
import com.smartcity.complaint.dto.CreateComplaintRequest;
import com.smartcity.complaint.dto.PageResponse;
import com.smartcity.complaint.dto.PublicComplaintTrackResponse;
import com.smartcity.complaint.dto.StatusHistoryResponse;
import com.smartcity.complaint.entity.Category;
import com.smartcity.complaint.entity.Complaint;
import com.smartcity.complaint.entity.ComplaintStatus;
import com.smartcity.complaint.entity.ComplaintStatusHistory;
import com.smartcity.complaint.entity.Priority;
import com.smartcity.complaint.entity.State;
import com.smartcity.complaint.entity.User;
import com.smartcity.complaint.exception.BadRequestException;
import com.smartcity.complaint.exception.ResourceNotFoundException;
import com.smartcity.complaint.repository.CategoryRepository;
import com.smartcity.complaint.repository.ComplaintRepository;
import com.smartcity.complaint.repository.ComplaintStatusHistoryRepository;
import com.smartcity.complaint.util.CurrentUserUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class ComplaintService {

    private final ComplaintRepository complaintRepository;
    private final CategoryRepository categoryRepository;
    private final ComplaintStatusHistoryRepository historyRepository;
    private final FileStorageService fileStorageService;
    private final CurrentUserUtil currentUserUtil;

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

        // Flush first with a unique placeholder so the DB-generated id can build a race-free trackingId.
        Complaint complaint = Complaint.builder()
                .trackingId("TMP-" + UUID.randomUUID())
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

        ComplaintStatusHistory history = ComplaintStatusHistory.builder()
                .complaint(complaint)
                .oldStatus(null)
                .newStatus(ComplaintStatus.SUBMITTED)
                .changedBy(citizen)
                .remarks("Complaint registered")
                .changedAt(now)
                .build();
        historyRepository.save(history);

        return toComplaintResponse(complaint);
    }

    @Transactional
    public ComplaintResponse uploadImage(Long complaintId, MultipartFile file) {
        User citizen = currentUserUtil.getCurrentUser();
        Complaint complaint = complaintRepository.findDetailedById(complaintId)
                .orElseThrow(() -> new ResourceNotFoundException("Complaint not found with id: " + complaintId));

        if (!complaint.getCitizen().getId().equals(citizen.getId())) {
            throw new AccessDeniedException("Only the complaint owner can upload an image");
        }

        String imageUrl = fileStorageService.storeImage(file);
        complaint.setImageUrl(imageUrl);

        return toComplaintResponse(complaint);
    }

    @Transactional(readOnly = true)
    public PageResponse<ComplaintResponse> getMyComplaints(int page, int size, ComplaintStatus status) {
        User citizen = currentUserUtil.getCurrentUser();
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), 50);
        Pageable pageable = PageRequest.of(safePage, safeSize, Sort.by(Sort.Direction.DESC, "createdAt"));

        Page<Complaint> complaintPage = status != null
                ? complaintRepository.findByCitizenIdAndStatus(citizen.getId(), status, pageable)
                : complaintRepository.findByCitizenId(citizen.getId(), pageable);

        return PageResponse.<ComplaintResponse>builder()
                .content(complaintPage.getContent().stream().map(this::toComplaintResponse).toList())
                .page(complaintPage.getNumber())
                .size(complaintPage.getSize())
                .totalElements(complaintPage.getTotalElements())
                .totalPages(complaintPage.getTotalPages())
                .last(complaintPage.isLast())
                .build();
    }

    @Transactional(readOnly = true)
    public ComplaintResponse getComplaintById(Long id) {
        User currentUser = currentUserUtil.getCurrentUser();
        Complaint complaint = complaintRepository.findDetailedById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Complaint not found with id: " + id));

        validateReadAccess(complaint, currentUser);
        return toComplaintResponse(complaint);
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

    public static String formatTrackingId(int year, long id) {
        return String.format("SC-%d-%06d", year, id);
    }

    // Officer, STATE_ADMIN, and SUPER_ADMIN read rules will be expanded here in Step 5.
    private void validateReadAccess(Complaint complaint, User user) {
        if (!complaint.getCitizen().getId().equals(user.getId())) {
            throw new AccessDeniedException("You do not have permission to view this complaint");
        }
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
                .slaDeadline(complaint.getSlaDeadline())
                .createdAt(complaint.getCreatedAt())
                .build();
    }
}
