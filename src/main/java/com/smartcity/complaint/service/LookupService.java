package com.smartcity.complaint.service;

import com.smartcity.complaint.dto.CategoryResponse;
import com.smartcity.complaint.dto.DepartmentResponse;
import com.smartcity.complaint.dto.StateResponse;
import com.smartcity.complaint.repository.CategoryRepository;
import com.smartcity.complaint.repository.DepartmentRepository;
import com.smartcity.complaint.repository.StateRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class LookupService {

    private final StateRepository stateRepository;
    private final DepartmentRepository departmentRepository;
    private final CategoryRepository categoryRepository;

    public List<StateResponse> getStates() {
        return stateRepository.findAllByOrderByNameAsc().stream()
                .map(s -> new StateResponse(s.getId(), s.getName()))
                .toList();
    }

    public List<DepartmentResponse> getDepartments() {
        return departmentRepository.findAllByOrderByIdAsc().stream()
                .map(d -> new DepartmentResponse(d.getId(), d.getName()))
                .toList();
    }

    public List<CategoryResponse> getCategories() {
        return categoryRepository.findAllByOrderByIdAsc().stream()
                .map(c -> new CategoryResponse(
                        c.getId(),
                        c.getName(),
                        c.getDepartment().getName(),
                        c.getSlaHours()
                ))
                .toList();
    }
}
