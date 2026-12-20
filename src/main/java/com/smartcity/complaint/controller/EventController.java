package com.smartcity.complaint.controller;

import com.smartcity.complaint.entity.User;
import com.smartcity.complaint.service.RealtimeEventService;
import com.smartcity.complaint.util.CurrentUserUtil;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

@RestController
@RequestMapping("/api/events")
@RequiredArgsConstructor
@Tag(name = "Events", description = "Real-time Server-Sent Events stream for live updates")
public class EventController {

    private final RealtimeEventService realtimeEventService;
    private final CurrentUserUtil currentUserUtil;

    @GetMapping(value = "/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    @Operation(summary = "Subscribe to live complaint update events")
    public SseEmitter stream() {
        User currentUser = currentUserUtil.getCurrentUser();
        return realtimeEventService.subscribe(currentUser);
    }
}
