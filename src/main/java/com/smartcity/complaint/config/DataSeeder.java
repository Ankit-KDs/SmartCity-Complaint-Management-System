package com.smartcity.complaint.config;

import com.smartcity.complaint.entity.Category;
import com.smartcity.complaint.entity.Complaint;
import com.smartcity.complaint.entity.ComplaintStatus;
import com.smartcity.complaint.entity.ComplaintStatusHistory;
import com.smartcity.complaint.entity.Department;
import com.smartcity.complaint.entity.Priority;
import com.smartcity.complaint.entity.Role;
import com.smartcity.complaint.entity.State;
import com.smartcity.complaint.entity.User;
import com.smartcity.complaint.repository.CategoryRepository;
import com.smartcity.complaint.repository.ComplaintRepository;
import com.smartcity.complaint.repository.ComplaintStatusHistoryRepository;
import com.smartcity.complaint.repository.DepartmentRepository;
import com.smartcity.complaint.repository.StateRepository;
import com.smartcity.complaint.repository.UserRepository;
import com.smartcity.complaint.service.ComplaintService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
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
    private final ComplaintRepository complaintRepository;
    private final ComplaintStatusHistoryRepository historyRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.seed.demo-complaints:true}")
    private boolean seedDemoComplaints;

    @Override
    @Transactional
    public void run(String... args) {
        seedStates();
        seedDepartments();
        seedCategories();
        seedUsers();
        seedComplaints();
    }

    private void seedStates() {
        if (stateRepository.count() > 0) {
            return;
        }
        stateRepository.saveAll(List.of(
                State.builder().name("Maharashtra").build(),
                State.builder().name("Karnataka").build(),
                State.builder().name("Delhi").build()
        ));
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

    private void seedUsers() {
        Map<String, State> states = stateRepository.findAll().stream()
                .collect(Collectors.toMap(State::getName, Function.identity()));
        Department waterDept = departmentRepository.findByName("Water").orElseThrow();
        String encodedPassword = passwordEncoder.encode("Password@123");

        createUserIfMissing("Demo Citizen", "citizen@demo.com", "9876543210",
                encodedPassword, Role.CITIZEN, states.get("Maharashtra"), null);
        createUserIfMissing("Demo Water Officer", "officer@demo.com", "9876543211",
                encodedPassword, Role.OFFICER, states.get("Maharashtra"), waterDept);
        createUserIfMissing("Demo State Admin", "stateadmin@demo.com", "9876543212",
                encodedPassword, Role.STATE_ADMIN, states.get("Maharashtra"), null);
        createUserIfMissing("Demo Super Admin", "superadmin@demo.com", "9876543213",
                encodedPassword, Role.SUPER_ADMIN, null, null);

        createUserIfMissing("Rohan Patil", "rohan.patil@demo.com", "9820112233",
                encodedPassword, Role.CITIZEN, states.get("Maharashtra"), null);
        createUserIfMissing("Priya Nair", "priya.nair@demo.com", "9845112234",
                encodedPassword, Role.CITIZEN, states.get("Karnataka"), null);
        createUserIfMissing("Amit Verma", "amit.verma@demo.com", "9811112235",
                encodedPassword, Role.CITIZEN, states.get("Delhi"), null);
    }

    private void createUserIfMissing(String name, String email, String phone,
                                     String encodedPassword, Role role,
                                     State state, Department department) {
        if (userRepository.existsByEmail(email)) {
            return;
        }
        userRepository.save(User.builder()
                .name(name)
                .email(email)
                .phone(phone)
                .password(encodedPassword)
                .role(role)
                .state(state)
                .department(department)
                .enabled(true)
                .build());
    }

    private void seedComplaints() {
        if (!seedDemoComplaints || complaintRepository.count() > 0) {
            return;
        }

        Map<String, Category> categories = categoryRepository.findAllByOrderByIdAsc().stream()
                .collect(Collectors.toMap(Category::getName, Function.identity()));
        Map<String, User> users = userRepository.findAll().stream()
                .collect(Collectors.toMap(User::getEmail, Function.identity()));

        User demoCitizen = users.get("citizen@demo.com");
        User rohan = users.get("rohan.patil@demo.com");
        User priya = users.get("priya.nair@demo.com");
        User amit = users.get("amit.verma@demo.com");
        User waterOfficer = users.get("officer@demo.com");
        User stateAdmin = users.get("stateadmin@demo.com");

        LocalDateTime now = LocalDateTime.now();

        List<SeedComplaintSpec> specs = List.of(
                new SeedComplaintSpec("Water supply disrupted in Sector 14 for 3 days",
                        "Residential blocks in Sector 14 Vashi have received no municipal water supply since Tuesday morning.",
                        "Water Leakage", demoCitizen, ComplaintStatus.SUBMITTED, Priority.HIGH,
                        "Sector 14, Vashi, Navi Mumbai", 19.0745, 72.9978, 5, false),
                new SeedComplaintSpec("Main pipeline burst near Kothrud depot",
                        "Heavy clean water leakage from underground main line flooding the approach road near Kothrud bus depot.",
                        "Water Leakage", rohan, ComplaintStatus.ASSIGNED, Priority.CRITICAL,
                        "Paud Road, Kothrud, Pune", 18.5074, 73.8077, 12, false),
                new SeedComplaintSpec("Muddy tap water in Indiranagar 2nd Stage",
                        "Foul-smelling brownish water coming from overhead tank supply lines for the past 36 hours.",
                        "Contaminated Water Supply", priya, ComplaintStatus.IN_PROGRESS, Priority.CRITICAL,
                        "12th Main, Indiranagar, Bengaluru", 12.9716, 77.6412, 2, false),
                new SeedComplaintSpec("Deep pothole near bus stand causing accidents",
                        "Two-wheelers are skidding daily due to a 3-foot wide crater right before the main bus stand entry.",
                        "Potholes & Road Damage", demoCitizen, ComplaintStatus.IN_PROGRESS, Priority.HIGH,
                        "Station Road, Thane West", 19.1860, 72.9754, 18, false),
                new SeedComplaintSpec("Broken footpath slabs outside government school",
                        "Pedestrians and school children are forced onto the carriageway because concrete footpath tiles have collapsed.",
                        "Broken Footpath", rohan, ComplaintStatus.SUBMITTED, Priority.MEDIUM,
                        "FC Road, Shivajinagar, Pune", 18.5284, 73.8415, 25, false),
                new SeedComplaintSpec("Streetlights not working on MG Road stretch",
                        "Eight consecutive LED streetlights have been completely dark for a week creating safety concerns at night.",
                        "Streetlight Outage", priya, ComplaintStatus.RESOLVED, Priority.MEDIUM,
                        "MG Road near Trinity Circle, Bengaluru", 12.9756, 77.6066, 42, false),
                new SeedComplaintSpec("Sparking overhead power cable near transformer",
                        "Low-hanging electric wire near the corner pole sparks whenever there is wind, risking electrocution.",
                        "Power Line Hazard", amit, ComplaintStatus.ESCALATED, Priority.CRITICAL,
                        "Lajpat Nagar Part 2, New Delhi", 28.5677, 77.2433, 3, true),
                new SeedComplaintSpec("Garbage not collected from Block C for 5 days",
                        "Door-to-door collection vehicle has skipped Block C lanes this week and bins are overflowing onto the street.",
                        "Garbage Collection Delay", amit, ComplaintStatus.SUBMITTED, Priority.HIGH,
                        "Block C, Rohini Sector 7, Delhi", 28.7161, 77.1170, 4, false),
                new SeedComplaintSpec("Stormwater drain choked near railway crossing",
                        "Stagnant sewage and plastic waste have blocked the roadside drain causing waterlogging even without rain.",
                        "Blocked Drainage", demoCitizen, ComplaintStatus.ASSIGNED, Priority.HIGH,
                        "Near Dadar TT Circle, Mumbai", 19.0178, 72.8478, 8, false),
                new SeedComplaintSpec("Slow water pressure in Koramangala 4th Block",
                        "Morning supply pressure has dropped drastically over the last week, leaving upper floors dry.",
                        "Water Leakage", priya, ComplaintStatus.RESOLVED, Priority.LOW,
                        "4th Block, Koramangala, Bengaluru", 12.9352, 77.6245, 55, false),
                new SeedComplaintSpec("Sewage mixing with drinking water line",
                        "Residents in three lanes reported foul smell and contamination in morning municipal water supply.",
                        "Contaminated Water Supply", rohan, ComplaintStatus.RESOLVED, Priority.CRITICAL,
                        "Panchvati Colony, Nashik", 20.0063, 73.7910, 48, false),
                new SeedComplaintSpec("Road cave-in after pipeline digging",
                        "Trench dug last month was poorly backfilled and the asphalt has sunk near the junction.",
                        "Potholes & Road Damage", amit, ComplaintStatus.ASSIGNED, Priority.MEDIUM,
                        "Vikas Marg, Laxmi Nagar, Delhi", 28.6304, 77.2773, 14, false),
                new SeedComplaintSpec("Damaged pedestrian railing and uneven pavement",
                        "Broken kerb stones and open utility pit cover on the market footpath pose a hazard to senior citizens.",
                        "Broken Footpath", priya, ComplaintStatus.IN_PROGRESS, Priority.MEDIUM,
                        "Jayanagar 3rd Block, Bengaluru", 12.9299, 77.5826, 20, false),
                new SeedComplaintSpec("Flickering streetlights at Bandra West lane",
                        "Five street poles keep tripping every evening around 7 PM leaving the residential lane dimly lit.",
                        "Streetlight Outage", demoCitizen, ComplaintStatus.SUBMITTED, Priority.LOW,
                        "Pali Hill Road, Bandra West, Mumbai", 19.0607, 72.8266, 0, false),
                new SeedComplaintSpec("Open junction box with exposed wiring",
                        "Feeder pillar door near the park gate is missing and live terminals are accessible at child height.",
                        "Power Line Hazard", demoCitizen, ComplaintStatus.ASSIGNED, Priority.CRITICAL,
                        "Model Colony, Shivajinagar, Pune", 18.5322, 73.8336, 1, false),
                new SeedComplaintSpec("Overflowing community bin behind sabzi mandi",
                        "Organic waste has piled up outside the market gate attracting stray cattle and foul odour.",
                        "Garbage Collection Delay", rohan, ComplaintStatus.RESOLVED, Priority.HIGH,
                        "Deccan Gymkhana Market, Pune", 18.5167, 73.8412, 36, false),
                new SeedComplaintSpec("Blocked manhole overflowing onto main road",
                        "Greywater is spilling out of a silted manhole opposite the primary health centre since yesterday.",
                        "Blocked Drainage", amit, ComplaintStatus.IN_PROGRESS, Priority.HIGH,
                        "Mayur Vihar Phase 1, Delhi", 28.6091, 77.2943, 6, false),
                new SeedComplaintSpec("Leaking street valve wasting water overnight",
                        "Brass sluice valve near the corner shop leaks continuously during supply hours flooding the gutter.",
                        "Water Leakage", amit, ComplaintStatus.RESOLVED, Priority.MEDIUM,
                        "Janakpuri C Block, New Delhi", 28.6219, 77.0878, 50, false),
                new SeedComplaintSpec("Contaminated borewell and supply tank water",
                        "Water samples look cloudy with sediment after yesterday's maintenance shutdown in Whitefield.",
                        "Contaminated Water Supply", priya, ComplaintStatus.ESCALATED, Priority.HIGH,
                        "ITPL Main Road, Whitefield, Bengaluru", 12.9850, 77.7365, 9, true),
                new SeedComplaintSpec("Multiple potholes on outer ring service lane",
                        "Heavy trucks have damaged the service road asphalt causing severe traffic bottlenecks during peak hours.",
                        "Potholes & Road Damage", priya, ComplaintStatus.SUBMITTED, Priority.HIGH,
                        "Marathahalli Service Road, Bengaluru", 12.9591, 77.6974, 15, false),
                new SeedComplaintSpec("Broken pavement tiles near metro exit",
                        "Loose interlocking tiles around Metro Gate 2 make walking difficult for daily commuters.",
                        "Broken Footpath", amit, ComplaintStatus.RESOLVED, Priority.LOW,
                        "Rajouri Garden Metro Gate 2, Delhi", 28.6492, 77.1228, 58, false),
                new SeedComplaintSpec("Dark stretch near hospital gate needs lamp repair",
                        "Three sodium lamps opposite the civil hospital emergency gate have been dead for ten days.",
                        "Streetlight Outage", rohan, ComplaintStatus.ESCALATED, Priority.HIGH,
                        "Civil Hospital Road, Nagpur", 21.1498, 79.0806, 22, true),
                new SeedComplaintSpec("Tree branch resting on 11kV distribution line",
                        "Overgrown neem branch is touching the overhead conductor and needs urgent trimming before rain.",
                        "Power Line Hazard", priya, ComplaintStatus.RESOLVED, Priority.CRITICAL,
                        "Malleshwaram 8th Cross, Bengaluru", 13.0031, 77.5643, 33, false),
                new SeedComplaintSpec("Delayed waste pickup in residential society",
                        "Segregated wet waste bins have not been cleared for three consecutive days in our lane.",
                        "Garbage Collection Delay", demoCitizen, ComplaintStatus.SUBMITTED, Priority.MEDIUM,
                        "Hiranandani Estate, Thane West", 19.2547, 72.9821, 10, false),
                new SeedComplaintSpec("Choked roadside culvert near bus stop",
                        "Construction debris dumped near the culvert has completely blocked drainage flow.",
                        "Blocked Drainage", rohan, ComplaintStatus.RESOLVED, Priority.MEDIUM,
                        "Swargate Chowk, Pune", 18.5018, 73.8636, 45, false),
                new SeedComplaintSpec("Burst feeder pipe at Andheri East lane",
                        "Continuous water gushing out from the footpath joint near the metro pillar since early morning.",
                        "Water Leakage", demoCitizen, ComplaintStatus.SUBMITTED, Priority.HIGH,
                        "Andheri Kurla Road, Mumbai", 19.1136, 72.8697, 0, false),
                new SeedComplaintSpec("Chlorine smell and turbidity in morning water",
                        "Water supplied to Sector 19 flats has heavy white sediment and strong chemical odour.",
                        "Contaminated Water Supply", amit, ComplaintStatus.ASSIGNED, Priority.HIGH,
                        "Dwarka Sector 19, New Delhi", 28.5794, 77.0494, 7, false),
                new SeedComplaintSpec("Crumbled speed breaker and crater at junction",
                        "Unmarked damaged speed breaker with sharp rebar exposed is puncturing tyres at the crossing.",
                        "Potholes & Road Damage", rohan, ComplaintStatus.RESOLVED, Priority.HIGH,
                        "Baner High Street, Pune", 18.5590, 73.7868, 52, false),
                new SeedComplaintSpec("Missing slab over roadside utility duct",
                        "Open rectangular duct on the walkway poses serious risk for pedestrians after sunset.",
                        "Broken Footpath", demoCitizen, ComplaintStatus.ASSIGNED, Priority.HIGH,
                        "Chembur Naka, Mumbai", 19.0622, 72.9005, 11, false),
                new SeedComplaintSpec("Timer fault keeps streetlights off until midnight",
                        "Streetlight feeder timer in Ward 12 switches on five hours late every evening.",
                        "Streetlight Outage", amit, ComplaintStatus.IN_PROGRESS, Priority.MEDIUM,
                        "Pitampura KU Block, Delhi", 28.7033, 77.1323, 28, false),
                new SeedComplaintSpec("Tilted electric pole near school bus bay",
                        "Concrete pole base has cracked and the pole is leaning dangerously toward the street.",
                        "Power Line Hazard", rohan, ComplaintStatus.IN_PROGRESS, Priority.CRITICAL,
                        "Viman Nagar Lane 4, Pune", 18.5679, 73.9143, 16, false),
                new SeedComplaintSpec("No sanitation sweepers assigned for market road",
                        "Dry leaves and litter have accumulated along both sides of the market road for over a week.",
                        "Garbage Collection Delay", priya, ComplaintStatus.ASSIGNED, Priority.LOW,
                        "HSR Layout Sector 2, Bengaluru", 12.9121, 77.6446, 30, false),
                new SeedComplaintSpec("Clogged drain causing stagnant water outside clinic",
                        "Foul water is pooling outside the dental clinic entrance because the drain grating is jammed.",
                        "Blocked Drainage", priya, ComplaintStatus.SUBMITTED, Priority.HIGH,
                        "JP Nagar 6th Phase, Bengaluru", 12.9063, 77.5857, 19, false),
                new SeedComplaintSpec("Water meter chamber leaking into basement",
                        "Municipal inlet valve before the society meter is leaking continuously into the parking ramp.",
                        "Water Leakage", demoCitizen, ComplaintStatus.IN_PROGRESS, Priority.MEDIUM,
                        "Powai Lake View Road, Mumbai", 19.1197, 72.9051, 1, false),
                new SeedComplaintSpec("Unrepaired road cut after telecom cable work",
                        "Narrow trench across the entire road width has remained unpaved for three weeks.",
                        "Potholes & Road Damage", amit, ComplaintStatus.ESCALATED, Priority.HIGH,
                        "Karol Bagh Ajmal Khan Road, Delhi", 28.6519, 77.1909, 40, true)
        );

        List<ComplaintStatusHistory> histories = new ArrayList<>();
        for (SeedComplaintSpec spec : specs) {
            Category category = categories.get(spec.categoryName());
            LocalDateTime createdAt = now.minusDays(spec.daysAgo());
            LocalDateTime slaDeadline = ComplaintService.calculateSlaDeadline(
                    createdAt, category.getSlaHours(), spec.priority());

            Complaint complaint = Complaint.builder()
                    .trackingId("TMP-" + UUID.randomUUID())
                    .title(spec.title())
                    .description(spec.description())
                    .category(category)
                    .state(spec.citizen().getState())
                    .citizen(spec.citizen())
                    .assignedOfficer(shouldAssignOfficer(spec.status(), spec.citizen().getState(), category)
                            ? waterOfficer : null)
                    .status(spec.status())
                    .priority(spec.priority())
                    .address(spec.address())
                    .latitude(spec.latitude())
                    .longitude(spec.longitude())
                    .slaDeadline(slaDeadline)
                    .escalated(spec.escalated())
                    .escalationLevel(spec.escalated() ? 1 : 0)
                    .createdAt(createdAt)
                    .updatedAt(createdAt.plusHours(2))
                    .build();

            complaint = complaintRepository.saveAndFlush(complaint);
            complaint.setTrackingId(ComplaintService.formatTrackingId(createdAt.getYear(), complaint.getId()));

            histories.addAll(buildHistoryTrail(complaint, spec, createdAt, waterOfficer, stateAdmin));
        }

        historyRepository.saveAll(histories);
        log.info("Seeded {} demo complaints and {} status history entries", specs.size(), histories.size());
    }

    private boolean shouldAssignOfficer(ComplaintStatus status, State state, Category category) {
        return status != ComplaintStatus.SUBMITTED
                && "Maharashtra".equals(state.getName())
                && "Water".equals(category.getDepartment().getName());
    }

    private List<ComplaintStatusHistory> buildHistoryTrail(Complaint complaint,
                                                           SeedComplaintSpec spec,
                                                           LocalDateTime createdAt,
                                                           User officer,
                                                           User stateAdmin) {
        List<ComplaintStatusHistory> trail = new ArrayList<>();
        trail.add(ComplaintStatusHistory.builder()
                .complaint(complaint)
                .oldStatus(null)
                .newStatus(ComplaintStatus.SUBMITTED)
                .changedBy(spec.citizen())
                .remarks("Complaint registered")
                .changedAt(createdAt)
                .build());

        if (spec.status() == ComplaintStatus.SUBMITTED) {
            return trail;
        }

        trail.add(ComplaintStatusHistory.builder()
                .complaint(complaint)
                .oldStatus(ComplaintStatus.SUBMITTED)
                .newStatus(ComplaintStatus.ASSIGNED)
                .changedBy(stateAdmin)
                .remarks("Assigned to department officer")
                .changedAt(createdAt.plusHours(1))
                .build());

        if (spec.status() == ComplaintStatus.ASSIGNED) {
            return trail;
        }

        if (spec.status() == ComplaintStatus.ESCALATED) {
            trail.add(ComplaintStatusHistory.builder()
                    .complaint(complaint)
                    .oldStatus(ComplaintStatus.ASSIGNED)
                    .newStatus(ComplaintStatus.ESCALATED)
                    .changedBy(null)
                    .remarks("SLA breached; escalated to level 1")
                    .changedAt(complaint.getSlaDeadline().plusMinutes(15))
                    .build());
            return trail;
        }

        trail.add(ComplaintStatusHistory.builder()
                .complaint(complaint)
                .oldStatus(ComplaintStatus.ASSIGNED)
                .newStatus(ComplaintStatus.IN_PROGRESS)
                .changedBy(officer)
                .remarks("Field inspection started")
                .changedAt(createdAt.plusHours(3))
                .build());

        if (spec.status() == ComplaintStatus.RESOLVED) {
            trail.add(ComplaintStatusHistory.builder()
                    .complaint(complaint)
                    .oldStatus(ComplaintStatus.IN_PROGRESS)
                    .newStatus(ComplaintStatus.RESOLVED)
                    .changedBy(officer)
                    .remarks("Issue resolved and verified on site")
                    .changedAt(createdAt.plusHours(8))
                    .build());
        }

        return trail;
    }

    private record SeedComplaintSpec(
            String title,
            String description,
            String categoryName,
            User citizen,
            ComplaintStatus status,
            Priority priority,
            String address,
            double latitude,
            double longitude,
            int daysAgo,
            boolean escalated
    ) {
    }
}
