package com.smartcity.complaint.service;

import com.smartcity.complaint.entity.AccountStatus;
import com.smartcity.complaint.entity.Role;
import com.smartcity.complaint.entity.State;
import com.smartcity.complaint.entity.User;
import com.smartcity.complaint.repository.CategoryRepository;
import com.smartcity.complaint.repository.ComplaintRepository;
import com.smartcity.complaint.repository.DepartmentRepository;
import com.smartcity.complaint.repository.StateRepository;
import com.smartcity.complaint.repository.UserRepository;
import com.smartcity.complaint.security.AccessGuard;
import com.smartcity.complaint.util.CurrentUserUtil;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AdminServiceTest {

    @Mock
    private DepartmentRepository departmentRepository;

    @Mock
    private CategoryRepository categoryRepository;

    @Mock
    private ComplaintRepository complaintRepository;

    @Mock
    private StateRepository stateRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private CurrentUserUtil currentUserUtil;

    @Mock
    private AccessGuard accessGuard;

    @InjectMocks
    private AdminService adminService;

    @Test
    void stateAdminCannotApproveStateAdminRequest() {
        State maharashtra = State.builder().id(1L).name("Maharashtra").build();
        User actor = User.builder().id(10L).role(Role.STATE_ADMIN).state(maharashtra).build();
        User target = User.builder()
                .id(20L)
                .role(Role.STATE_ADMIN)
                .state(maharashtra)
                .accountStatus(AccountStatus.PENDING)
                .build();

        when(currentUserUtil.getCurrentUser()).thenReturn(actor);
        when(userRepository.findWithDetailsById(20L)).thenReturn(Optional.of(target));

        assertThrows(AccessDeniedException.class, () -> adminService.approveUser(20L));
        assertEquals(AccountStatus.PENDING, target.getAccountStatus());
    }

    @Test
    void stateAdminCannotApproveOfficerOfAnotherState() {
        State maharashtra = State.builder().id(1L).name("Maharashtra").build();
        State karnataka = State.builder().id(2L).name("Karnataka").build();
        User actor = User.builder().id(10L).role(Role.STATE_ADMIN).state(maharashtra).build();
        User target = User.builder()
                .id(30L)
                .role(Role.OFFICER)
                .state(karnataka)
                .accountStatus(AccountStatus.PENDING)
                .build();

        when(currentUserUtil.getCurrentUser()).thenReturn(actor);
        when(userRepository.findWithDetailsById(30L)).thenReturn(Optional.of(target));

        assertThrows(AccessDeniedException.class, () -> adminService.approveUser(30L));
        assertEquals(AccountStatus.PENDING, target.getAccountStatus());
    }

    @Test
    void superAdminCannotApproveOfficerRequest() {
        State maharashtra = State.builder().id(1L).name("Maharashtra").build();
        User actor = User.builder().id(1L).role(Role.SUPER_ADMIN).build();
        User target = User.builder()
                .id(40L)
                .role(Role.OFFICER)
                .state(maharashtra)
                .accountStatus(AccountStatus.PENDING)
                .build();

        when(currentUserUtil.getCurrentUser()).thenReturn(actor);
        when(userRepository.findWithDetailsById(40L)).thenReturn(Optional.of(target));

        assertThrows(AccessDeniedException.class, () -> adminService.approveUser(40L));
        assertEquals(AccountStatus.PENDING, target.getAccountStatus());
    }
}
