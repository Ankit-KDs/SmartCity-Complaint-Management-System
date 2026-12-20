package com.smartcity.complaint.service;

import com.smartcity.complaint.dto.EscalationRunResponse;
import com.smartcity.complaint.entity.Complaint;
import com.smartcity.complaint.entity.ComplaintStatus;
import com.smartcity.complaint.entity.ComplaintStatusHistory;
import com.smartcity.complaint.repository.ComplaintRepository;
import com.smartcity.complaint.repository.ComplaintStatusHistoryRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Captor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class SlaEscalationServiceTest {

    @Mock
    private ComplaintRepository complaintRepository;

    @Mock
    private ComplaintStatusHistoryRepository historyRepository;

    @Mock
    private RealtimeEventService realtimeEventService;

    @InjectMocks
    private SlaEscalationService slaEscalationService;

    @Captor
    private ArgumentCaptor<List<ComplaintStatusHistory>> historyListCaptor;

    @Test
    void overdueBy30HoursAtLevel0BecomesLevel2WithOneHistoryRow() {
        Complaint complaint = Complaint.builder()
                .id(1L)
                .status(ComplaintStatus.ASSIGNED)
                .slaDeadline(LocalDateTime.now().minusHours(30))
                .escalated(false)
                .escalationLevel(0)
                .build();

        when(complaintRepository.findOverdueCandidates(any(LocalDateTime.class), eq(ComplaintStatus.RESOLVED)))
                .thenReturn(List.of(complaint));

        EscalationRunResponse result = slaEscalationService.escalateOverdueComplaints();

        assertEquals(1, result.getChecked());
        assertEquals(1, result.getEscalated());
        assertTrue(complaint.isEscalated());
        assertEquals(2, complaint.getEscalationLevel());
        assertEquals(ComplaintStatus.ASSIGNED, complaint.getStatus());

        verify(complaintRepository).saveAll(List.of(complaint));
        verify(historyRepository).saveAll(historyListCaptor.capture());

        List<ComplaintStatusHistory> savedHistories = historyListCaptor.getValue();
        assertEquals(1, savedHistories.size());
        ComplaintStatusHistory history = savedHistories.get(0);
        assertSame(complaint, history.getComplaint());
        assertEquals(ComplaintStatus.ASSIGNED, history.getOldStatus());
        assertEquals(ComplaintStatus.ASSIGNED, history.getNewStatus());
        assertNull(history.getChangedBy());
        assertTrue(history.getRemarks().contains("level 2"));
        assertTrue(history.getRemarks().contains("30 hours"));
    }

    @Test
    void complaintAlreadyAtCorrectLevelIsSkippedWithNoHistoryRow() {
        Complaint complaint = Complaint.builder()
                .id(2L)
                .status(ComplaintStatus.IN_PROGRESS)
                .slaDeadline(LocalDateTime.now().minusHours(30))
                .escalated(true)
                .escalationLevel(2)
                .build();

        when(complaintRepository.findOverdueCandidates(any(LocalDateTime.class), eq(ComplaintStatus.RESOLVED)))
                .thenReturn(List.of(complaint));

        EscalationRunResponse result = slaEscalationService.escalateOverdueComplaints();

        assertEquals(1, result.getChecked());
        assertEquals(0, result.getEscalated());
        assertTrue(complaint.isEscalated());
        assertEquals(2, complaint.getEscalationLevel());

        verify(complaintRepository, never()).saveAll(any());
        verify(historyRepository, never()).saveAll(any());
    }
}
