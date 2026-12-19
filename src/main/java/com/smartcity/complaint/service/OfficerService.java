package com.smartcity.complaint.service;

import com.smartcity.complaint.dto.OfficerResponse;
import com.smartcity.complaint.entity.ComplaintStatus;
import com.smartcity.complaint.entity.Role;
import com.smartcity.complaint.entity.User;
import com.smartcity.complaint.repository.ComplaintRepository;
import com.smartcity.complaint.repository.UserRepository;
import com.smartcity.complaint.util.CurrentUserUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class OfficerService {

    private final UserRepository userRepository;
    private final ComplaintRepository complaintRepository;
    private final CurrentUserUtil currentUserUtil;

    public List<OfficerResponse> getOfficers(Long departmentId, Long stateId) {
        User currentUser = currentUserUtil.getCurrentUser();
        Long effectiveStateId = stateId;

        if (currentUser.getRole() == Role.STATE_ADMIN) {
            if (currentUser.getState() == null) {
                throw new AccessDeniedException("State admin account has no assigned state");
            }
            if (stateId != null && !stateId.equals(currentUser.getState().getId())) {
                throw new AccessDeniedException("State admins can only view officers in their own state");
            }
            effectiveStateId = currentUser.getState().getId();
        }

        List<User> officers = userRepository.findOfficers(Role.OFFICER, effectiveStateId, departmentId);
        Map<Long, Long> openCounts = complaintRepository.countOpenComplaintsByOfficer(ComplaintStatus.RESOLVED)
                .stream()
                .collect(Collectors.toMap(
                        row -> (Long) row[0],
                        row -> (Long) row[1]
                ));

        return officers.stream()
                .map(officer -> OfficerResponse.builder()
                        .id(officer.getId())
                        .name(officer.getName())
                        .departmentName(officer.getDepartment() != null ? officer.getDepartment().getName() : null)
                        .stateName(officer.getState() != null ? officer.getState().getName() : null)
                        .openComplaintCount(openCounts.getOrDefault(officer.getId(), 0L))
                        .build())
                .toList();
    }
}
