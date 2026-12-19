package com.smartcity.complaint.repository;

import com.smartcity.complaint.entity.Category;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface CategoryRepository extends JpaRepository<Category, Long> {

    @EntityGraph(attributePaths = "department")
    Optional<Category> findWithDepartmentById(Long id);

    @EntityGraph(attributePaths = "department")
    List<Category> findAllByOrderByIdAsc();

    boolean existsByNameIgnoreCase(String name);

    boolean existsByNameIgnoreCaseAndIdNot(String name, Long id);

    boolean existsByDepartmentId(Long departmentId);
}
