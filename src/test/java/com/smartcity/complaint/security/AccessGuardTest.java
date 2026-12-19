package com.smartcity.complaint.security;

import com.smartcity.complaint.entity.Complaint;
import com.smartcity.complaint.entity.Role;
import com.smartcity.complaint.entity.State;
import com.smartcity.complaint.entity.User;
import org.junit.jupiter.api.Test;
import org.springframework.security.access.AccessDeniedException;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class AccessGuardTest {

    private final AccessGuard accessGuard = new AccessGuard();

    @Test
    void stateAdminCannotAccessComplaintFromAnotherState() {
        State maharashtra = State.builder().id(1L).name("Maharashtra").build();
        State karnataka = State.builder().id(2L).name("Karnataka").build();

        User stateAdmin = User.builder().id(1L).role(Role.STATE_ADMIN).state(maharashtra).build();
        Complaint complaint = Complaint.builder().id(100L).state(karnataka).build();

        assertThrows(AccessDeniedException.class, () -> accessGuard.checkComplaintReadAccess(complaint, stateAdmin));
        assertThrows(AccessDeniedException.class, () -> accessGuard.checkAdminComplaintAccess(complaint, stateAdmin));
    }

    @Test
    void superAdminCanAccessComplaintFromAnyState() {
        State karnataka = State.builder().id(2L).name("Karnataka").build();

        User superAdmin = User.builder().id(2L).role(Role.SUPER_ADMIN).state(null).build();
        Complaint complaint = Complaint.builder().id(100L).state(karnataka).build();

        assertDoesNotThrow(() -> accessGuard.checkComplaintReadAccess(complaint, superAdmin));
        assertDoesNotThrow(() -> accessGuard.checkAdminComplaintAccess(complaint, superAdmin));
        assertEquals(2L, accessGuard.resolveAdminStateScope(superAdmin, 2L));
    }
}
