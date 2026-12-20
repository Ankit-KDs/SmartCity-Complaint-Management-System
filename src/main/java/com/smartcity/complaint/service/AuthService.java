package com.smartcity.complaint.service;

import com.smartcity.complaint.dto.AuthResponse;
import com.smartcity.complaint.dto.LoginRequest;
import com.smartcity.complaint.dto.RegisterRequest;
import com.smartcity.complaint.dto.RegisterResponse;
import com.smartcity.complaint.dto.UserProfileResponse;
import com.smartcity.complaint.dto.UserSummary;
import com.smartcity.complaint.entity.AccountStatus;
import com.smartcity.complaint.entity.Department;
import com.smartcity.complaint.entity.Role;
import com.smartcity.complaint.entity.State;
import com.smartcity.complaint.entity.User;
import com.smartcity.complaint.exception.BadRequestException;
import com.smartcity.complaint.exception.DuplicateResourceException;
import com.smartcity.complaint.exception.ResourceNotFoundException;
import com.smartcity.complaint.repository.DepartmentRepository;
import com.smartcity.complaint.repository.StateRepository;
import com.smartcity.complaint.repository.UserRepository;
import com.smartcity.complaint.security.JwtUtil;
import com.smartcity.complaint.util.CurrentUserUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final StateRepository stateRepository;
    private final DepartmentRepository departmentRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtUtil jwtUtil;
    private final CurrentUserUtil currentUserUtil;

    @Transactional
    public RegisterResponse register(RegisterRequest request) {
        Role requestedRole = request.getRole() != null ? request.getRole() : Role.CITIZEN;
        if (requestedRole == Role.SUPER_ADMIN) {
            throw new BadRequestException("Self-registration is not allowed for SUPER_ADMIN");
        }

        String email = request.getEmail().trim().toLowerCase();
        if (userRepository.existsByEmail(email)) {
            throw new DuplicateResourceException("Email is already registered: " + email);
        }

        State state = stateRepository.findById(request.getStateId())
                .orElseThrow(() -> new ResourceNotFoundException("State not found with id: " + request.getStateId()));

        Department department = null;
        if (requestedRole == Role.OFFICER) {
            if (request.getDepartmentId() == null) {
                throw new BadRequestException("Department is required for OFFICER");
            }
            department = departmentRepository.findById(request.getDepartmentId())
                    .orElseThrow(() -> new ResourceNotFoundException("Department not found with id: " + request.getDepartmentId()));
        }

        AccountStatus initialStatus = requestedRole == Role.CITIZEN
                ? AccountStatus.ACTIVE
                : AccountStatus.PENDING;

        User user = User.builder()
                .name(request.getName().trim())
                .email(email)
                .phone(request.getPhone().trim())
                .password(passwordEncoder.encode(request.getPassword()))
                .role(requestedRole)
                .state(state)
                .department(department)
                .enabled(true)
                .accountStatus(initialStatus)
                .build();

        User saved = userRepository.save(user);
        String message = initialStatus == AccountStatus.PENDING
                ? "Request submitted. You can log in after approval."
                : "Registration successful";

        return RegisterResponse.builder()
                .accountStatus(saved.getAccountStatus())
                .message(message)
                .user(toUserProfileResponse(saved))
                .build();
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        String email = request.getEmail().trim().toLowerCase();

        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(email, request.getPassword())
        );

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with email: " + email));

        if (user.getAccountStatus() == AccountStatus.PENDING) {
            throw new AccessDeniedException("Your account is awaiting approval");
        }
        if (user.getAccountStatus() == AccountStatus.REJECTED) {
            String reason = StringUtils.hasText(user.getRejectionReason())
                    ? user.getRejectionReason()
                    : "Your registration request was rejected";
            throw new AccessDeniedException(reason);
        }

        String token = jwtUtil.generateToken(user);

        UserSummary summary = UserSummary.builder()
                .id(user.getId())
                .name(user.getName())
                .email(user.getEmail())
                .role(user.getRole())
                .stateId(user.getState() != null ? user.getState().getId() : null)
                .stateName(user.getState() != null ? user.getState().getName() : null)
                .build();

        return AuthResponse.builder()
                .token(token)
                .tokenType("Bearer")
                .expiresIn(jwtUtil.getExpirationMs())
                .user(summary)
                .build();
    }

    @Transactional(readOnly = true)
    public UserProfileResponse getCurrentUserProfile() {
        return toUserProfileResponse(currentUserUtil.getCurrentUser());
    }

    public static UserProfileResponse toUserProfileResponse(User user) {
        return UserProfileResponse.builder()
                .id(user.getId())
                .name(user.getName())
                .email(user.getEmail())
                .phone(user.getPhone())
                .role(user.getRole())
                .enabled(user.isEnabled())
                .accountStatus(user.getAccountStatus())
                .rejectionReason(user.getRejectionReason())
                .stateId(user.getState() != null ? user.getState().getId() : null)
                .stateName(user.getState() != null ? user.getState().getName() : null)
                .departmentId(user.getDepartment() != null ? user.getDepartment().getId() : null)
                .departmentName(user.getDepartment() != null ? user.getDepartment().getName() : null)
                .createdAt(user.getCreatedAt())
                .build();
    }
}
