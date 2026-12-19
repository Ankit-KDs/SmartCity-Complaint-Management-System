package com.smartcity.complaint.service;

import com.smartcity.complaint.dto.OfficerResponse;
import com.smartcity.complaint.entity.ComplaintStatus;
import com.smartcity.complaint.entity.Role;
import com.smartcity.complaint.entity.User;
import com.smartcity.complaint.repository.ComplaintRepository;
import com.smartcity.complaint.repository.UserRepository;
import com.smartcity.complaint.security.AccessGuard;
import com.smartcity.complaint.util.CurrentUserUtil;
import lombok.RequiredArgsConstructor;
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
    private final AccessGuard accessGuard;

    public List<OfficerResponse> getOfficers(Long departmentId, Long stateId) {
        User currentUser = currentUserUtil.getCurrentUser();
        Long scopedStateId = accessGuard.resolveAdminStateScope(currentUser, stateId);

        List<User> officers = userRepository.findOfficers(Role.OFFICER, scopedStateId, departmentId);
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
