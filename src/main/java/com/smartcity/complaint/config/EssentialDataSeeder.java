package com.smartcity.complaint.config;

import com.smartcity.complaint.entity.AccountStatus;
import com.smartcity.complaint.entity.Category;
import com.smartcity.complaint.entity.Department;
import com.smartcity.complaint.entity.Role;
import com.smartcity.complaint.entity.State;
import com.smartcity.complaint.entity.User;
import com.smartcity.complaint.repository.CategoryRepository;
import com.smartcity.complaint.repository.DepartmentRepository;
import com.smartcity.complaint.repository.StateRepository;
import com.smartcity.complaint.repository.UserRepository;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
@Order(1)
@RequiredArgsConstructor
public class EssentialDataSeeder implements CommandLineRunner {

    private static final List<String> INDIA_STATES_AND_UTS = List.of(
            "Maharashtra",
            "Karnataka",
            "Delhi",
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
            "Kerala",
            "Madhya Pradesh",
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
            "Jammu and Kashmir",
            "Ladakh",
            "Lakshadweep",
            "Puducherry"
    );

    private static final List<String> DEPARTMENT_NAMES = List.of(
            "Water",
            "Roads",
            "Electricity",
            "Sanitation"
    );

    private final StateRepository stateRepository;
    private final DepartmentRepository departmentRepository;
    private final CategoryRepository categoryRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.admin.email}")
    private String adminEmail;

    @Value("${app.admin.password}")
    private String adminPassword;

    @Override
    @Transactional
    public void run(String... args) {
        seedStates();
        seedDepartments();
        seedCategories();
        seedSuperAdmin();
    }

    private void seedStates() {
        List<State> missingStates = new ArrayList<>();
        for (String name : INDIA_STATES_AND_UTS) {
            if (!stateRepository.existsByName(name)) {
                missingStates.add(State.builder().name(name).build());
            }
        }
        if (!missingStates.isEmpty()) {
            stateRepository.saveAll(missingStates);
        }
    }

    private void seedDepartments() {
        Set<String> existingNames = departmentRepository.findAll().stream()
                .map(Department::getName)
                .collect(Collectors.toSet());

        List<Department> missing = DEPARTMENT_NAMES.stream()
                .filter(name -> !existingNames.contains(name))
                .map(name -> Department.builder().name(name).build())
                .toList();

        if (!missing.isEmpty()) {
            departmentRepository.saveAll(missing);
        }
    }

    private void seedCategories() {
        Map<String, Department> departments = departmentRepository.findAll().stream()
                .collect(Collectors.toMap(Department::getName, Function.identity()));

        Set<String> existingNames = categoryRepository.findAllByOrderByIdAsc().stream()
                .map(Category::getName)
                .collect(Collectors.toSet());

        List<Category> desired = List.of(
                Category.builder().name("Water Leakage").department(departments.get("Water")).slaHours(48).build(),
                Category.builder().name("Contaminated Water Supply").department(departments.get("Water")).slaHours(24).build(),
                Category.builder().name("Potholes & Road Damage").department(departments.get("Roads")).slaHours(72).build(),
                Category.builder().name("Broken Footpath").department(departments.get("Roads")).slaHours(96).build(),
                Category.builder().name("Streetlight Outage").department(departments.get("Electricity")).slaHours(48).build(),
                Category.builder().name("Power Line Hazard").department(departments.get("Electricity")).slaHours(12).build(),
                Category.builder().name("Garbage Collection Delay").department(departments.get("Sanitation")).slaHours(24).build(),
                Category.builder().name("Blocked Drainage").department(departments.get("Sanitation")).slaHours(36).build()
        );

        List<Category> missing = desired.stream()
                .filter(c -> c.getDepartment() != null && !existingNames.contains(c.getName()))
                .toList();

        if (!missing.isEmpty()) {
            categoryRepository.saveAll(missing);
        }
    }

    private void seedSuperAdmin() {
        if (userRepository.existsByRole(Role.SUPER_ADMIN) || userRepository.existsByEmail(adminEmail)) {
            return;
        }

        userRepository.save(User.builder()
                .name("System Super Admin")
                .email(adminEmail)
                .phone("9999999999")
                .password(passwordEncoder.encode(adminPassword))
                .role(Role.SUPER_ADMIN)
                .enabled(true)
                .accountStatus(AccountStatus.ACTIVE)
                .build());
    }
}
