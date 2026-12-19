package com.smartcity.complaint.repository;

import com.smartcity.complaint.entity.User;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {

    @EntityGraph(attributePaths = {"state", "department"})
    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);
}
