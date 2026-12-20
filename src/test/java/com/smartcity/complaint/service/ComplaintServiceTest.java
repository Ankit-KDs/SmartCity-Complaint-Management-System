package com.smartcity.complaint.service;

import com.smartcity.complaint.dto.UpdateStatusRequest;
import com.smartcity.complaint.entity.Complaint;
import com.smartcity.complaint.entity.ComplaintStatus;
import com.smartcity.complaint.entity.Priority;
import com.smartcity.complaint.entity.Role;
import com.smartcity.complaint.entity.User;
import com.smartcity.complaint.exception.BadRequestException;
import com.smartcity.complaint.repository.CategoryRepository;
import com.smartcity.complaint.repository.ComplaintRepository;
import com.smartcity.complaint.repository.ComplaintStatusHistoryRepository;
import com.smartcity.complaint.repository.FeedbackRepository;
import com.smartcity.complaint.repository.UserRepository;
import com.smartcity.complaint.security.AccessGuard;
import com.smartcity.complaint.util.CurrentUserUtil;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;

import java.time.LocalDateTime;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ComplaintServiceTest {

    @Mock
    private ComplaintRepository complaintRepository;

    @Mock
    private CategoryRepository categoryRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private ComplaintStatusHistoryRepository historyRepository;

    @Mock
    private FeedbackRepository feedbackRepository;

    @Mock
    private FileStorageService fileStorageService;

    @Mock
    private CurrentUserUtil currentUserUtil;

    @Mock
    private AccessGuard accessGuard;

    @Mock
    private RealtimeEventService realtimeEventService;

    @InjectMocks
    private ComplaintService complaintService;

    @Test
    void calculateSlaDeadlineAppliesPriorityMultipliers() {
        LocalDateTime base = LocalDateTime.of(2026, 1, 1, 10, 0);

        assertEquals(base.plusHours(24), ComplaintService.calculateSlaDeadline(base, 24, Priority.MEDIUM));
        assertEquals(base.plusHours(18), ComplaintService.calculateSlaDeadline(base, 24, Priority.HIGH));
        assertEquals(base.plusHours(12), ComplaintService.calculateSlaDeadline(base, 24, Priority.CRITICAL));
    }

    @Test
    void invalidStatusTransitionThrowsBadRequest() {
        User officer = User.builder().id(10L).role(Role.OFFICER).build();
        Complaint complaint = Complaint.builder()
                .id(1L)
                .status(ComplaintStatus.SUBMITTED)
                .assignedOfficer(officer)
                .build();

        UpdateStatusRequest request = new UpdateStatusRequest();
        request.setNewStatus(ComplaintStatus.RESOLVED);
        request.setRemarks("Resolved directly without starting work");

        when(currentUserUtil.getCurrentUser()).thenReturn(officer);
        when(complaintRepository.findDetailedById(1L)).thenReturn(Optional.of(complaint));

        assertThrows(BadRequestException.class, () -> complaintService.updateStatus(1L, request));
        verify(historyRepository, never()).save(any());
    }

    @Test
    void officerCannotUpdateSomeoneElsesComplaint() {
        User assignedOfficer = User.builder().id(10L).role(Role.OFFICER).build();
        User otherOfficer = User.builder().id(20L).role(Role.OFFICER).build();
        Complaint complaint = Complaint.builder()
                .id(1L)
                .status(ComplaintStatus.ASSIGNED)
                .assignedOfficer(assignedOfficer)
                .build();

        UpdateStatusRequest request = new UpdateStatusRequest();
        request.setNewStatus(ComplaintStatus.IN_PROGRESS);
        request.setRemarks("Starting inspection");

        when(currentUserUtil.getCurrentUser()).thenReturn(otherOfficer);
        when(complaintRepository.findDetailedById(1L)).thenReturn(Optional.of(complaint));

        assertThrows(AccessDeniedException.class, () -> complaintService.updateStatus(1L, request));
        verify(historyRepository, never()).save(any());
    }
}
