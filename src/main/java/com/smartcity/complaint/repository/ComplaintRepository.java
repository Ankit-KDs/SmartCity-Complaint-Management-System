package com.smartcity.complaint.repository;

import com.smartcity.complaint.entity.Complaint;
import com.smartcity.complaint.entity.ComplaintStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface ComplaintRepository extends JpaRepository<Complaint, Long> {

    @EntityGraph(attributePaths = {"category", "category.department", "state"})
    Page<Complaint> findByCitizenId(Long citizenId, Pageable pageable);

    @EntityGraph(attributePaths = {"category", "category.department", "state"})
    Page<Complaint> findByCitizenIdAndStatus(Long citizenId, ComplaintStatus status, Pageable pageable);

    @EntityGraph(attributePaths = {"category", "category.department", "state", "citizen"})
    Optional<Complaint> findDetailedById(Long id);

    @EntityGraph(attributePaths = {"category", "category.department", "state"})
    Optional<Complaint> findByTrackingId(String trackingId);
}
