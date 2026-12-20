package com.smartcity.complaint.service;

import com.smartcity.complaint.dto.CategoryRequest;
import com.smartcity.complaint.dto.CategoryResponse;
import com.smartcity.complaint.dto.CreateAdminUserRequest;
import com.smartcity.complaint.dto.DepartmentRequest;
import com.smartcity.complaint.dto.DepartmentResponse;
import com.smartcity.complaint.dto.PageResponse;
import com.smartcity.complaint.dto.UserProfileResponse;
import com.smartcity.complaint.entity.AccountStatus;
import com.smartcity.complaint.entity.Category;
import com.smartcity.complaint.entity.Department;
import com.smartcity.complaint.entity.Role;
import com.smartcity.complaint.entity.State;
import com.smartcity.complaint.entity.User;
import com.smartcity.complaint.exception.BadRequestException;
import com.smartcity.complaint.exception.DuplicateResourceException;
import com.smartcity.complaint.exception.ResourceNotFoundException;
import com.smartcity.complaint.repository.CategoryRepository;
import com.smartcity.complaint.repository.ComplaintRepository;
import com.smartcity.complaint.repository.DepartmentRepository;
import com.smartcity.complaint.repository.StateRepository;
import com.smartcity.complaint.repository.UserRepository;
import com.smartcity.complaint.repository.UserSpecification;
import com.smartcity.complaint.security.AccessGuard;
import com.smartcity.complaint.util.CurrentUserUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class AdminService {

    private final DepartmentRepository departmentRepository;
    private final CategoryRepository categoryRepository;
    private final ComplaintRepository complaintRepository;
    private final StateRepository stateRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final CurrentUserUtil currentUserUtil;
    private final AccessGuard accessGuard;

    @Transactional
    public DepartmentResponse createDepartment(DepartmentRequest request) {
        String name = request.getName().trim();
        if (departmentRepository.existsByNameIgnoreCase(name)) {
            throw new DuplicateResourceException("Department already exists: " + name);
        }
        Department saved = departmentRepository.save(Department.builder().name(name).build());
        return new DepartmentResponse(saved.getId(), saved.getName());
    }

    @Transactional
    public DepartmentResponse updateDepartment(Long id, DepartmentRequest request) {
        Department department = departmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Department not found with id: " + id));
        String name = request.getName().trim();
        if (departmentRepository.existsByNameIgnoreCaseAndIdNot(name, id)) {
            throw new DuplicateResourceException("Department already exists: " + name);
        }
        department.setName(name);
        return new DepartmentResponse(department.getId(), department.getName());
    }

    @Transactional
    public void deleteDepartment(Long id) {
        Department department = departmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Department not found with id: " + id));
        if (complaintRepository.existsByCategoryDepartmentId(id)) {
            throw new DuplicateResourceException("Cannot delete department because complaints exist under it");
        }
        if (categoryRepository.existsByDepartmentId(id) || userRepository.existsByDepartmentId(id)) {
            throw new DuplicateResourceException("Cannot delete department while categories or officers are assigned to it");
        }
        departmentRepository.delete(department);
    }

    @Transactional
    public CategoryResponse createCategory(CategoryRequest request) {
        String name = request.getName().trim();
        if (categoryRepository.existsByNameIgnoreCase(name)) {
            throw new DuplicateResourceException("Category already exists: " + name);
        }
        Department department = departmentRepository.findById(request.getDepartmentId())
                .orElseThrow(() -> new ResourceNotFoundException("Department not found with id: " + request.getDepartmentId()));

        Category saved = categoryRepository.save(Category.builder()
                .name(name)
                .department(department)
                .slaHours(request.getSlaHours())
                .build());
        return new CategoryResponse(saved.getId(), saved.getName(), department.getName(), saved.getSlaHours());
    }

    @Transactional
    public CategoryResponse updateCategory(Long id, CategoryRequest request) {
        Category category = categoryRepository.findWithDepartmentById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Category not found with id: " + id));
        String name = request.getName().trim();
        if (categoryRepository.existsByNameIgnoreCaseAndIdNot(name, id)) {
            throw new DuplicateResourceException("Category already exists: " + name);
        }
        Department department = departmentRepository.findById(request.getDepartmentId())
                .orElseThrow(() -> new ResourceNotFoundException("Department not found with id: " + request.getDepartmentId()));

        category.setName(name);
        category.setDepartment(department);
        category.setSlaHours(request.getSlaHours());
        return new CategoryResponse(category.getId(), category.getName(), department.getName(), category.getSlaHours());
    }

    @Transactional
    public void deleteCategory(Long id) {
        Category category = categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Category not found with id: " + id));
        if (complaintRepository.existsByCategoryId(id)) {
            throw new DuplicateResourceException("Cannot delete category because complaints exist under it");
        }
        categoryRepository.delete(category);
    }

    @Transactional
    public UserProfileResponse createUser(CreateAdminUserRequest request) {
        if (request.getRole() != Role.OFFICER && request.getRole() != Role.STATE_ADMIN) {
            throw new BadRequestException("Only OFFICER or STATE_ADMIN users can be created via this endpoint");
        }

        String email = request.getEmail().trim().toLowerCase();
        if (userRepository.existsByEmail(email)) {
            throw new DuplicateResourceException("Email is already registered: " + email);
        }

        if (request.getStateId() == null) {
            throw new BadRequestException("State is required for " + request.getRole());
        }
        State state = stateRepository.findById(request.getStateId())
                .orElseThrow(() -> new ResourceNotFoundException("State not found with id: " + request.getStateId()));

        Department department = null;
        if (request.getRole() == Role.OFFICER) {
            if (request.getDepartmentId() == null) {
                throw new BadRequestException("Department is required for OFFICER");
            }
            department = departmentRepository.findById(request.getDepartmentId())
                    .orElseThrow(() -> new ResourceNotFoundException("Department not found with id: " + request.getDepartmentId()));
        }

        User user = User.builder()
                .name(request.getName().trim())
                .email(email)
                .phone(request.getPhone().trim())
                .password(passwordEncoder.encode(request.getPassword()))
                .role(request.getRole())
                .state(state)
                .department(department)
                .enabled(true)
                .accountStatus(AccountStatus.ACTIVE)
                .build();

        return AuthService.toUserProfileResponse(userRepository.save(user));
    }

    @Transactional(readOnly = true)
    public PageResponse<UserProfileResponse> getUsers(int page, int size, Role role, Long stateId, String keyword) {
        Pageable pageable = PageRequest.of(
                Math.max(page, 0),
                Math.min(Math.max(size, 1), 50),
                Sort.by(Sort.Direction.DESC, "createdAt")
        );
        Page<User> userPage = userRepository.findAll(UserSpecification.withFilters(role, stateId, keyword), pageable);

        return PageResponse.<UserProfileResponse>builder()
                .content(userPage.getContent().stream().map(AuthService::toUserProfileResponse).toList())
                .page(userPage.getNumber())
                .size(userPage.getSize())
                .totalElements(userPage.getTotalElements())
                .totalPages(userPage.getTotalPages())
                .last(userPage.isLast())
                .build();
    }

    @Transactional
    public UserProfileResponse updateUserEnabled(Long userId, boolean enabled) {
        User currentUser = currentUserUtil.getCurrentUser();
        if (currentUser.getId().equals(userId) && !enabled) {
            throw new BadRequestException("You cannot disable your own account");
        }
        User target = userRepository.findWithDetailsById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + userId));
        target.setEnabled(enabled);
        return AuthService.toUserProfileResponse(target);
    }

    @Transactional(readOnly = true)
    public PageResponse<UserProfileResponse> getPendingApprovals(int page, int size) {
        User actor = currentUserUtil.getCurrentUser();
        Long scopedStateId = accessGuard.resolveAdminStateScope(actor, null);
        List<Role> targetRoles = actor.getRole() == Role.SUPER_ADMIN
                ? List.of(Role.STATE_ADMIN)
                : List.of(Role.OFFICER);

        Pageable pageable = PageRequest.of(
                Math.max(page, 0),
                Math.min(Math.max(size, 1), 50),
                Sort.by(Sort.Direction.ASC, "createdAt")
        );
        Page<User> pendingPage = userRepository.findAll(
                UserSpecification.pendingApprovals(targetRoles, scopedStateId), pageable);

        return PageResponse.<UserProfileResponse>builder()
                .content(pendingPage.getContent().stream().map(AuthService::toUserProfileResponse).toList())
                .page(pendingPage.getNumber())
                .size(pendingPage.getSize())
                .totalElements(pendingPage.getTotalElements())
                .totalPages(pendingPage.getTotalPages())
                .last(pendingPage.isLast())
                .build();
    }

    @Transactional
    public UserProfileResponse approveUser(Long userId) {
        User actor = currentUserUtil.getCurrentUser();
        User target = loadAndAuthorizePendingTarget(actor, userId);

        target.setAccountStatus(AccountStatus.ACTIVE);
        target.setEnabled(true);
        target.setRejectionReason(null);
        target.setApprovedBy(actor);
        target.setApprovedAt(LocalDateTime.now());
        return AuthService.toUserProfileResponse(target);
    }

    @Transactional
    public UserProfileResponse rejectUser(Long userId, String reason) {
        String trimmedReason = reason != null ? reason.trim() : "";
        if (trimmedReason.length() < 10 || trimmedReason.length() > 500) {
            throw new BadRequestException("Rejection reason must be between 10 and 500 characters");
        }

        User actor = currentUserUtil.getCurrentUser();
        User target = loadAndAuthorizePendingTarget(actor, userId);

        target.setAccountStatus(AccountStatus.REJECTED);
        target.setRejectionReason(trimmedReason);
        target.setApprovedBy(actor);
        target.setApprovedAt(LocalDateTime.now());
        return AuthService.toUserProfileResponse(target);
    }

    private User loadAndAuthorizePendingTarget(User actor, Long userId) {
        if (actor.getId().equals(userId)) {
            throw new BadRequestException("You cannot process your own registration request");
        }

        User target = userRepository.findWithDetailsById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + userId));

        if (target.getRole() == Role.STATE_ADMIN && actor.getRole() != Role.SUPER_ADMIN) {
            throw new AccessDeniedException("Only super admin can approve or reject state admin requests");
        }
        if (target.getRole() == Role.OFFICER && actor.getRole() != Role.STATE_ADMIN) {
            throw new AccessDeniedException("Only state admin of the same state can approve or reject officer requests");
        }
        if (target.getRole() != Role.OFFICER && target.getRole() != Role.STATE_ADMIN) {
            throw new BadRequestException("Only officer or state admin accounts require approval");
        }
        if (actor.getRole() == Role.STATE_ADMIN) {
            if (actor.getState() == null || target.getState() == null
                    || !actor.getState().getId().equals(target.getState().getId())) {
                throw new AccessDeniedException("State admins can only manage officer requests in their own state");
            }
        } else if (actor.getRole() != Role.SUPER_ADMIN) {
            throw new AccessDeniedException("Admin access required");
        }

        if (target.getAccountStatus() != AccountStatus.PENDING) {
            throw new BadRequestException("Only pending accounts can be approved or rejected");
        }
        if (StringUtils.hasText(target.getRejectionReason())) {
            target.setRejectionReason(null);
        }

        return target;
    }
}
