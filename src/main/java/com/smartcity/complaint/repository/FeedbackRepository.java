package com.smartcity.complaint.repository;

import com.smartcity.complaint.entity.Feedback;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FeedbackRepository extends JpaRepository<Feedback, Long> {

    boolean existsByComplaintId(Long complaintId);
}
