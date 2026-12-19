package com.smartcity.complaint.repository;

import com.smartcity.complaint.entity.Complaint;
import com.smartcity.complaint.entity.ComplaintStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ComplaintRepository extends JpaRepository<Complaint, Long> {

    @EntityGraph(attributePaths = {"category", "category.department", "state", "assignedOfficer"})
    Page<Complaint> findByCitizenId(Long citizenId, Pageable pageable);

    @EntityGraph(attributePaths = {"category", "category.department", "state", "assignedOfficer"})
    Page<Complaint> findByCitizenIdAndStatus(Long citizenId, ComplaintStatus status, Pageable pageable);

    @EntityGraph(attributePaths = {"category", "category.department", "state", "assignedOfficer"})
    Page<Complaint> findByAssignedOfficerId(Long officerId, Pageable pageable);

    @EntityGraph(attributePaths = {"category", "category.department", "state", "assignedOfficer"})
    Page<Complaint> findByAssignedOfficerIdAndStatus(Long officerId, ComplaintStatus status, Pageable pageable);

    @EntityGraph(attributePaths = {"category", "category.department", "state", "citizen", "assignedOfficer"})
    Optional<Complaint> findDetailedById(Long id);

    @EntityGraph(attributePaths = {"category", "category.department", "state"})
    Optional<Complaint> findByTrackingId(String trackingId);

    @Query("SELECT c.assignedOfficer.id, COUNT(c) FROM Complaint c " +
           "WHERE c.assignedOfficer IS NOT NULL AND c.status <> :resolvedStatus " +
           "GROUP BY c.assignedOfficer.id")
    List<Object[]> countOpenComplaintsByOfficer(@Param("resolvedStatus") ComplaintStatus resolvedStatus);
}
