package com.smartcity.complaint.repository;

import com.smartcity.complaint.entity.AccountStatus;
import com.smartcity.complaint.entity.Role;
import com.smartcity.complaint.entity.User;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.util.StringUtils;

import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Locale;

public final class UserSpecification {

    private UserSpecification() {
    }

    public static Specification<User> withFilters(Role role, Long stateId, String keyword) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            if (role != null) {
                predicates.add(cb.equal(root.get("role"), role));
            }
            if (stateId != null) {
                predicates.add(cb.equal(root.get("state").get("id"), stateId));
            }
            if (StringUtils.hasText(keyword)) {
                String pattern = "%" + keyword.trim().toLowerCase(Locale.ROOT) + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("name")), pattern),
                        cb.like(cb.lower(root.get("email")), pattern)
                ));
            }

            return cb.and(predicates.toArray(Predicate[]::new));
        };
    }

    public static Specification<User> pendingApprovals(Collection<Role> roles, Long stateId) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.equal(root.get("accountStatus"), AccountStatus.PENDING));
            predicates.add(root.get("role").in(roles));
            if (stateId != null) {
                predicates.add(cb.equal(root.get("state").get("id"), stateId));
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };
    }
}
