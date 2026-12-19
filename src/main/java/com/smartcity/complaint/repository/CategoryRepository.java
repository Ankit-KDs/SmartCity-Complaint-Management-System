package com.smartcity.complaint.repository;

import com.smartcity.complaint.entity.Category;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CategoryRepository extends JpaRepository<Category, Long> {
}
