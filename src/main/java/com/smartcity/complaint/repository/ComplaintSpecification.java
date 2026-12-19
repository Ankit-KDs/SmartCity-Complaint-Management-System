package com.smartcity.complaint.repository;

import com.smartcity.complaint.entity.Complaint;
import com.smartcity.complaint.entity.ComplaintStatus;
import com.smartcity.complaint.entity.Priority;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.util.StringUtils;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

public final class ComplaintSpecification {

    private ComplaintSpecification() {
    }

    public static Specification<Complaint> withFilters(
            Long stateId,
            ComplaintStatus status,
            Priority priority,
            Long categoryId,
            Long departmentId,
            Long officerId,
            Boolean escalated,
            Boolean overdue,
            LocalDate fromDate,
            LocalDate toDate,
            String keyword) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            LocalDateTime now = LocalDateTime.now();

            if (stateId != null) {
                predicates.add(cb.equal(root.get("state").get("id"), stateId));
            }
            if (status != null) {
                predicates.add(cb.equal(root.get("status"), status));
            }
            if (priority != null) {
                predicates.add(cb.equal(root.get("priority"), priority));
            }
            if (categoryId != null) {
                predicates.add(cb.equal(root.get("category").get("id"), categoryId));
            }
            if (departmentId != null) {
                predicates.add(cb.equal(root.get("category").get("department").get("id"), departmentId));
            }
            if (officerId != null) {
                predicates.add(cb.equal(root.get("assignedOfficer").get("id"), officerId));
            }
            if (escalated != null) {
                predicates.add(cb.equal(root.get("escalated"), escalated));
            }
            if (Boolean.TRUE.equals(overdue)) {
                predicates.add(cb.lessThan(root.get("slaDeadline"), now));
                predicates.add(cb.notEqual(root.get("status"), ComplaintStatus.RESOLVED));
            } else if (Boolean.FALSE.equals(overdue)) {
                predicates.add(cb.or(
                        cb.greaterThanOrEqualTo(root.get("slaDeadline"), now),
                        cb.equal(root.get("status"), ComplaintStatus.RESOLVED)
                ));
            }
            if (fromDate != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("createdAt"), fromDate.atStartOfDay()));
            }
            if (toDate != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("createdAt"), toDate.atTime(LocalTime.MAX)));
            }
            if (StringUtils.hasText(keyword)) {
                String pattern = "%" + keyword.trim().toLowerCase(Locale.ROOT) + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("title")), pattern),
                        cb.like(cb.lower(root.get("trackingId")), pattern)
                ));
            }

            return cb.and(predicates.toArray(Predicate[]::new));
        };
    }

    public static Specification<Complaint> activeEscalated(Long stateId) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.isTrue(root.get("escalated")));
            predicates.add(cb.notEqual(root.get("status"), ComplaintStatus.RESOLVED));
            if (stateId != null) {
                predicates.add(cb.equal(root.get("state").get("id"), stateId));
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };
    }
}
