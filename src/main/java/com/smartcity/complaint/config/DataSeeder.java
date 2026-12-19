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

    private final StateRepository stateRepository;
    private final DepartmentRepository departmentRepository;
    private final CategoryRepository categoryRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    @Transactional
    public void run(String... args) {
        seedStates();
        seedDepartments();
        seedCategories();
        seedDemoUsers();
    }

    private void seedStates() {
        if (stateRepository.count() > 0) {
            return;
        }
        List<State> states = List.of(
                State.builder().name("Maharashtra").build(),
                State.builder().name("Karnataka").build(),
                State.builder().name("Delhi").build()
        );
        stateRepository.saveAll(states);
        log.info("Seeded {} states", states.size());
    }

    private void seedDepartments() {
        if (departmentRepository.count() > 0) {
            return;
        }
        List<Department> departments = List.of(
                Department.builder().name("Water").build(),
                Department.builder().name("Roads").build(),
                Department.builder().name("Electricity").build(),
                Department.builder().name("Sanitation").build()
        );
        departmentRepository.saveAll(departments);
        log.info("Seeded {} departments", departments.size());
    }

    private void seedCategories() {
        if (categoryRepository.count() > 0) {
            return;
        }
        Map<String, Department> departmentsByName = departmentRepository.findAll().stream()
                .collect(Collectors.toMap(Department::getName, Function.identity()));

        List<Category> categories = List.of(
                Category.builder().name("Water Leakage").department(departmentsByName.get("Water")).slaHours(24).build(),
                Category.builder().name("Contaminated Water Supply").department(departmentsByName.get("Water")).slaHours(12).build(),
                Category.builder().name("Potholes & Road Damage").department(departmentsByName.get("Roads")).slaHours(48).build(),
                Category.builder().name("Broken Footpath").department(departmentsByName.get("Roads")).slaHours(72).build(),
                Category.builder().name("Streetlight Outage").department(departmentsByName.get("Electricity")).slaHours(24).build(),
                Category.builder().name("Power Line Hazard").department(departmentsByName.get("Electricity")).slaHours(6).build(),
                Category.builder().name("Garbage Collection Delay").department(departmentsByName.get("Sanitation")).slaHours(24).build(),
                Category.builder().name("Blocked Drainage").department(departmentsByName.get("Sanitation")).slaHours(18).build()
        );
        categoryRepository.saveAll(categories);
        log.info("Seeded {} categories", categories.size());
    }

    private void seedDemoUsers() {
        State defaultState = stateRepository.findById(1L)
                .orElseGet(() -> stateRepository.findByName("Maharashtra").orElseThrow());
        Department waterDepartment = departmentRepository.findByName("Water").orElseThrow();
        String encodedPassword = passwordEncoder.encode("Password@123");

        createUserIfMissing("Demo Citizen", "citizen@demo.com", "9876543210",
                encodedPassword, Role.CITIZEN, defaultState, null);
        createUserIfMissing("Demo Water Officer", "officer@demo.com", "9876543211",
                encodedPassword, Role.OFFICER, defaultState, waterDepartment);
        createUserIfMissing("Demo State Admin", "stateadmin@demo.com", "9876543212",
                encodedPassword, Role.STATE_ADMIN, defaultState, null);
        createUserIfMissing("Demo Super Admin", "superadmin@demo.com", "9876543213",
                encodedPassword, Role.SUPER_ADMIN, null, null);
    }

    private void createUserIfMissing(String name, String email, String phone,
                                     String encodedPassword, Role role,
                                     State state, Department department) {
        if (userRepository.existsByEmail(email)) {
            return;
        }
        User user = User.builder()
                .name(name)
                .email(email)
                .phone(phone)
                .password(encodedPassword)
                .role(role)
                .state(state)
                .department(department)
                .enabled(true)
                .build();
        userRepository.save(user);
        log.info("Seeded demo user: {}", email);
    }
}
