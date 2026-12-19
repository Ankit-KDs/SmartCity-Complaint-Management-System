package com.smartcity.complaint.security;

import com.smartcity.complaint.entity.Complaint;
import com.smartcity.complaint.entity.Role;
import com.smartcity.complaint.entity.User;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Component;

@Component
public class AccessGuard {

    // STATE_ADMIN is always forced to their own state regardless of what stateId the client passes.
    public Long resolveAdminStateScope(User user, Long requestedStateId) {
        if (user.getRole() == Role.SUPER_ADMIN) {
            return requestedStateId;
        }
        if (user.getRole() == Role.STATE_ADMIN) {
            if (user.getState() == null) {
                throw new AccessDeniedException("State admin account has no assigned state");
            }
            return user.getState().getId();
        }
        throw new AccessDeniedException("Admin access required");
    }

    public void checkComplaintReadAccess(Complaint complaint, User user) {
        boolean allowed = switch (user.getRole()) {
            case SUPER_ADMIN -> true;
            case STATE_ADMIN -> user.getState() != null
                    && complaint.getState().getId().equals(user.getState().getId());
            case OFFICER -> complaint.getAssignedOfficer() != null
                    && complaint.getAssignedOfficer().getId().equals(user.getId());
            case CITIZEN -> complaint.getCitizen().getId().equals(user.getId());
        };
        if (!allowed) {
            throw new AccessDeniedException("You do not have permission to access this complaint");
        }
    }

    public void checkAdminComplaintAccess(Complaint complaint, User admin) {
        if (admin.getRole() == Role.SUPER_ADMIN) {
            return;
        }
        if (admin.getRole() == Role.STATE_ADMIN
                && admin.getState() != null
                && complaint.getState().getId().equals(admin.getState().getId())) {
            return;
        }
        throw new AccessDeniedException("State admins can only manage complaints in their own state");
    }

    public void checkCitizenOwner(Complaint complaint, User user) {
        if (user.getRole() != Role.CITIZEN || !complaint.getCitizen().getId().equals(user.getId())) {
            throw new AccessDeniedException("Only the complaint owner can perform this action");
        }
    }
}
