package com.smartcity.complaint.repository;

import com.smartcity.complaint.entity.State;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface StateRepository extends JpaRepository<State, Long> {

    Optional<State> findByName(String name);

    boolean existsByName(String name);

    List<State> findAllByOrderByIdAsc();

    List<State> findAllByOrderByNameAsc();
}
