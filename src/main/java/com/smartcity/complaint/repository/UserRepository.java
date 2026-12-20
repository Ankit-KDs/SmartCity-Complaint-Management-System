package com.smartcity.complaint.repository;

import com.smartcity.complaint.entity.AccountStatus;
import com.smartcity.complaint.entity.Role;
import com.smartcity.complaint.entity.User;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long>, JpaSpecificationExecutor<User> {

    @Override
    @EntityGraph(attributePaths = {"state", "department"})
    Page<User> findAll(Specification<User> spec, Pageable pageable);

    @EntityGraph(attributePaths = {"state", "department"})
    Optional<User> findByEmail(String email);

    @EntityGraph(attributePaths = {"state", "department"})
    Optional<User> findWithDetailsById(Long id);

    boolean existsByEmail(String email);

    boolean existsByRole(Role role);

    boolean existsByDepartmentId(Long departmentId);

    @EntityGraph(attributePaths = {"state", "department"})
    @Query("SELECT u FROM User u WHERE u.role = :role AND u.enabled = true " +
           "AND u.accountStatus = com.smartcity.complaint.entity.AccountStatus.ACTIVE " +
           "AND (:stateId IS NULL OR u.state.id = :stateId) " +
           "AND (:departmentId IS NULL OR u.department.id = :departmentId) " +
           "ORDER BY u.name ASC")
    List<User> findOfficers(@Param("role") Role role,
                            @Param("stateId") Long stateId,
                            @Param("departmentId") Long departmentId);

    @Query("SELECT COUNT(u) FROM User u WHERE u.accountStatus = :status " +
           "AND u.role IN :roles " +
           "AND (:stateId IS NULL OR u.state.id = :stateId)")
    long countPendingApprovals(@Param("status") AccountStatus status,
                               @Param("roles") Collection<Role> roles,
                               @Param("stateId") Long stateId);
}
