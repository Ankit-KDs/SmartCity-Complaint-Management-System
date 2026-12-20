package com.smartcity.complaint.config;

import com.smartcity.complaint.entity.Category;
import com.smartcity.complaint.entity.Department;
import com.smartcity.complaint.entity.Role;
import com.smartcity.complaint.entity.State;
import com.smartcity.complaint.entity.User;
import com.smartcity.complaint.repository.CategoryRepository;
import com.smartcity.complaint.repository.DepartmentRepository;
import com.smartcity.complaint.repository.StateRepository;
import com.smartcity.complaint.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@Component
@RequiredArgsConstructor
@Slf4j
public class DataSeeder implements CommandLineRunner {

    private static final List<String> INDIA_STATES_AND_UTS = List.of(
            "Andhra Pradesh",
            "Arunachal Pradesh",
            "Assam",
            "Bihar",
            "Chhattisgarh",
            "Goa",
            "Gujarat",
            "Haryana",
            "Himachal Pradesh",
            "Jharkhand",
            "Karnataka",
            "Kerala",
            "Madhya Pradesh",
            "Maharashtra",
            "Manipur",
            "Meghalaya",
            "Mizoram",
            "Nagaland",
            "Odisha",
            "Punjab",
            "Rajasthan",
            "Sikkim",
            "Tamil Nadu",
            "Telangana",
            "Tripura",
            "Uttar Pradesh",
            "Uttarakhand",
            "West Bengal",
            "Andaman and Nicobar Islands",
            "Chandigarh",
            "Dadra and Nagar Haveli and Daman and Diu",
            "Delhi",
            "Jammu and Kashmir",
            "Ladakh",
            "Lakshadweep",
            "Puducherry"
    );

    private final StateRepository stateRepository;
    private final DepartmentRepository departmentRepository;
    private final CategoryRepository categoryRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.super-admin.name:System Super Admin}")
    private String superAdminName;

    @Value("${app.super-admin.email:superadmin@smartcity.gov.in}")
    private String superAdminEmail;

    @Value("${app.super-admin.phone:9999999999}")
    private String superAdminPhone;

    @Value("${app.super-admin.password:Password@123}")
    private String superAdminPassword;

    @Override
    @Transactional
    public void run(String... args) {
        seedStates();
        seedDepartments();
        seedCategories();
        seedSuperAdmin();
    }

    private void seedStates() {
        List<State> missingStates = INDIA_STATES_AND_UTS.stream()
                .filter(name -> !stateRepository.existsByName(name))
                .map(name -> State.builder().name(name).build())
                .toList();

        if (!missingStates.isEmpty()) {
            stateRepository.saveAll(missingStates);
            log.info("Seeded {} states/UTs", missingStates.size());
        }
    }

    private void seedDepartments() {
        if (departmentRepository.count() > 0) {
            return;
        }
        departmentRepository.saveAll(List.of(
                Department.builder().name("Water").build(),
                Department.builder().name("Roads").build(),
                Department.builder().name("Electricity").build(),
                Department.builder().name("Sanitation").build()
        ));
    }

    private void seedCategories() {
        if (categoryRepository.count() > 0) {
            return;
        }
        Map<String, Department> departments = departmentRepository.findAll().stream()
                .collect(Collectors.toMap(Department::getName, Function.identity()));

        categoryRepository.saveAll(List.of(
                Category.builder().name("Water Leakage").department(departments.get("Water")).slaHours(24).build(),
                Category.builder().name("Contaminated Water Supply").department(departments.get("Water")).slaHours(12).build(),
                Category.builder().name("Potholes & Road Damage").department(departments.get("Roads")).slaHours(48).build(),
                Category.builder().name("Broken Footpath").department(departments.get("Roads")).slaHours(72).build(),
                Category.builder().name("Streetlight Outage").department(departments.get("Electricity")).slaHours(24).build(),
                Category.builder().name("Power Line Hazard").department(departments.get("Electricity")).slaHours(6).build(),
                Category.builder().name("Garbage Collection Delay").department(departments.get("Sanitation")).slaHours(24).build(),
                Category.builder().name("Blocked Drainage").department(departments.get("Sanitation")).slaHours(18).build()
        ));
    }

    private void seedSuperAdmin() {
        if (userRepository.existsByRole(Role.SUPER_ADMIN)) {
            return;
        }
        String normalizedEmail = superAdminEmail.trim().toLowerCase();
        if (userRepository.existsByEmail(normalizedEmail)) {
            return;
        }
        userRepository.save(User.builder()
                .name(superAdminName.trim())
                .email(normalizedEmail)
                .phone(superAdminPhone.trim())
                .password(passwordEncoder.encode(superAdminPassword))
                .role(Role.SUPER_ADMIN)
                .state(null)
                .department(null)
                .enabled(true)
                .build());
        log.info("Bootstrapped SUPER_ADMIN account ({})", normalizedEmail);
    }
}
