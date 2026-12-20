package com.smartcity.complaint.repository;

import com.smartcity.complaint.entity.Complaint;
import com.smartcity.complaint.entity.ComplaintStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface ComplaintRepository extends JpaRepository<Complaint, Long>, JpaSpecificationExecutor<Complaint> {

    @Override
    @EntityGraph(attributePaths = {"category", "category.department", "state", "assignedOfficer"})
    Page<Complaint> findAll(Specification<Complaint> spec, Pageable pageable);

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

    boolean existsByCategoryId(Long categoryId);

    boolean existsByCategoryDepartmentId(Long departmentId);

    @Query("SELECT c.assignedOfficer.id, COUNT(c) FROM Complaint c " +
           "WHERE c.assignedOfficer IS NOT NULL AND c.status <> :resolvedStatus " +
           "GROUP BY c.assignedOfficer.id")
    List<Object[]> countOpenComplaintsByOfficer(@Param("resolvedStatus") ComplaintStatus resolvedStatus);

    @Query("SELECT c.status, COUNT(c) FROM Complaint c " +
           "WHERE (:stateId IS NULL OR c.state.id = :stateId) GROUP BY c.status")
    List<Object[]> countByStatusForScope(@Param("stateId") Long stateId);

    @Query("SELECT c.priority, COUNT(c) FROM Complaint c " +
           "WHERE (:stateId IS NULL OR c.state.id = :stateId) GROUP BY c.priority")
    List<Object[]> countByPriorityForScope(@Param("stateId") Long stateId);

    @Query("SELECT COUNT(c) FROM Complaint c " +
           "WHERE (:stateId IS NULL OR c.state.id = :stateId) " +
           "AND c.slaDeadline < :now AND c.status <> :resolvedStatus")
    long countOverdueForScope(@Param("stateId") Long stateId,
                              @Param("now") LocalDateTime now,
                              @Param("resolvedStatus") ComplaintStatus resolvedStatus);

    @Query("SELECT COUNT(c) FROM Complaint c " +
           "WHERE (:stateId IS NULL OR c.state.id = :stateId) " +
           "AND c.escalated = true AND c.status <> :resolvedStatus")
    long countActiveEscalatedForScope(@Param("stateId") Long stateId,
                                      @Param("resolvedStatus") ComplaintStatus resolvedStatus);

    @Query("SELECT COUNT(c) FROM Complaint c " +
           "WHERE (:stateId IS NULL OR c.state.id = :stateId) " +
           "AND c.status = :resolvedStatus AND c.resolvedAt >= :fromDate")
    long countResolvedSinceForScope(@Param("stateId") Long stateId,
                                    @Param("resolvedStatus") ComplaintStatus resolvedStatus,
                                    @Param("fromDate") LocalDateTime fromDate);

    @Query(value = """
            SELECT COALESCE(AVG(TIMESTAMPDIFF(SECOND, c.created_at, c.resolved_at)) / 3600.0, 0.0)
            FROM complaints c
            WHERE (:stateId IS NULL OR c.state_id = :stateId)
              AND c.status = 'RESOLVED'
              AND c.resolved_at IS NOT NULL
            """, nativeQuery = true)
    Double getAvgResolutionHoursForScope(@Param("stateId") Long stateId);

    @Query(value = """
            SELECT d.name,
                   COUNT(c.id),
                   COALESCE(SUM(CASE WHEN c.status = 'RESOLVED' THEN 1 ELSE 0 END), 0)
            FROM departments d
            LEFT JOIN categories cat ON cat.department_id = d.id
            LEFT JOIN complaints c ON c.category_id = cat.id AND (:stateId IS NULL OR c.state_id = :stateId)
            GROUP BY d.id, d.name
            ORDER BY d.name ASC
            """, nativeQuery = true)
    List<Object[]> getDepartmentStatsForScope(@Param("stateId") Long stateId);

    @Query(value = """
            SELECT DATE(c.created_at) AS day, COUNT(*) AS cnt
            FROM complaints c
            WHERE (:stateId IS NULL OR c.state_id = :stateId)
              AND c.created_at >= :fromDate
            GROUP BY DATE(c.created_at)
            ORDER BY day ASC
            """, nativeQuery = true)
    List<Object[]> getCreatedTrendForScope(@Param("stateId") Long stateId,
                                           @Param("fromDate") LocalDateTime fromDate);

    @Query(value = """
            SELECT DATE(c.resolved_at) AS day, COUNT(*) AS cnt
            FROM complaints c
            WHERE (:stateId IS NULL OR c.state_id = :stateId)
              AND c.status = 'RESOLVED'
              AND c.resolved_at IS NOT NULL
              AND c.resolved_at >= :fromDate
            GROUP BY DATE(c.resolved_at)
            ORDER BY day ASC
            """, nativeQuery = true)
    List<Object[]> getResolvedTrendForScope(@Param("stateId") Long stateId,
                                            @Param("fromDate") LocalDateTime fromDate);

    @Query(value = """
            SELECT c.assigned_officer_id,
                   COUNT(*) AS assigned_count,
                   SUM(CASE WHEN c.status = 'RESOLVED' THEN 1 ELSE 0 END) AS resolved_count,
                   COALESCE(AVG(CASE WHEN c.status = 'RESOLVED' AND c.resolved_at IS NOT NULL
                                     THEN TIMESTAMPDIFF(SECOND, c.created_at, c.resolved_at) / 3600.0
                                     END), 0.0) AS avg_hours,
                   SUM(CASE WHEN c.status <> 'RESOLVED' THEN 1 ELSE 0 END) AS open_count,
                   SUM(CASE WHEN c.status <> 'RESOLVED' AND c.sla_deadline < :now THEN 1 ELSE 0 END) AS overdue_count
            FROM complaints c
            WHERE c.assigned_officer_id IS NOT NULL
              AND (:stateId IS NULL OR c.state_id = :stateId)
            GROUP BY c.assigned_officer_id
            """, nativeQuery = true)
    List<Object[]> getOfficerPerformanceMetrics(@Param("stateId") Long stateId,
                                                @Param("now") LocalDateTime now);

    @Query("SELECT c.status, COUNT(c) FROM Complaint c WHERE c.citizen.id = :citizenId GROUP BY c.status")
    List<Object[]> countByStatusForCitizen(@Param("citizenId") Long citizenId);

    @Query("SELECT c.status, COUNT(c) FROM Complaint c WHERE c.assignedOfficer.id = :officerId GROUP BY c.status")
    List<Object[]> countByStatusForOfficer(@Param("officerId") Long officerId);

    @Query("SELECT COUNT(c) FROM Complaint c WHERE c.assignedOfficer.id = :officerId " +
           "AND c.status <> :resolvedStatus AND c.slaDeadline < :now")
    long countOverdueForOfficer(@Param("officerId") Long officerId,
                                @Param("now") LocalDateTime now,
                                @Param("resolvedStatus") ComplaintStatus resolvedStatus);

    @EntityGraph(attributePaths = {"category", "category.department", "state", "citizen", "assignedOfficer"})
    @Query("SELECT c FROM Complaint c WHERE c.slaDeadline < :now AND c.status <> :resolvedStatus ORDER BY c.id ASC")
    List<Complaint> findOverdueCandidates(@Param("now") LocalDateTime now,
                                          @Param("resolvedStatus") ComplaintStatus resolvedStatus);
}
