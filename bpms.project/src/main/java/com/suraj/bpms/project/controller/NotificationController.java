package com.suraj.bpms.project.controller;

import com.suraj.bpms.project.dto.notification.NotificationResponseDTO;
import com.suraj.bpms.project.response.ApiResponse;
import com.suraj.bpms.project.service.NotificationService;
import lombok.AllArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@AllArgsConstructor
@RestController
@RequestMapping("/api/notification")
public class NotificationController {

    private final NotificationService notificationService;


    @GetMapping()
    public List<NotificationResponseDTO> getAllNotification(Authentication authentication){
        return notificationService.getAllNotification(authentication.getName());
    }

    @GetMapping("/{id}")
    public NotificationResponseDTO getNotificationById(@PathVariable Long id, Authentication authentication){
        return notificationService.getNotificationById(id, authentication.getName());
    }

    @PatchMapping("/{id}/read")
    public ResponseEntity<ApiResponse> updateNotificationRead(@PathVariable Long id,
                                                              Authentication authentication){
        notificationService.updateNotificationRead(id,authentication.getName());

        return new ResponseEntity<>(new ApiResponse("Notification marked as read successfully"), HttpStatus.OK);
    }

    @GetMapping("/unread")
    public List<NotificationResponseDTO> getUnreadNotifications(Authentication authentication){

        return notificationService.getUnreadNotifications(authentication.getName());
    }

    @GetMapping("/unread/count")
    public Long getCountOfUnreadNotification(Authentication authentication){
        return notificationService.countUnreadNotification(authentication.getName());
    }
}
