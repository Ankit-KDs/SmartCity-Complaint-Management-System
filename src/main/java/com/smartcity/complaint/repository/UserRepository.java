package com.smartcity.complaint.repository;

import com.smartcity.complaint.entity.Role;
import com.smartcity.complaint.entity.User;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {

    @EntityGraph(attributePaths = {"state", "department"})
    Optional<User> findByEmail(String email);

    @EntityGraph(attributePaths = {"state", "department"})
    Optional<User> findWithDetailsById(Long id);

    boolean existsByEmail(String email);

    @EntityGraph(attributePaths = {"state", "department"})
    @Query("SELECT u FROM User u WHERE u.role = :role AND u.enabled = true " +
           "AND (:stateId IS NULL OR u.state.id = :stateId) " +
           "AND (:departmentId IS NULL OR u.department.id = :departmentId) " +
           "ORDER BY u.name ASC")
    List<User> findOfficers(@Param("role") Role role,
                            @Param("stateId") Long stateId,
                            @Param("departmentId") Long departmentId);
}
