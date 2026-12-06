package com.suraj.bpms.project.service;

import com.suraj.bpms.project.dto.notification.NotificationResponseDTO;
import com.suraj.bpms.project.entity.Notification;
import com.suraj.bpms.project.entity.ProcessInstance;
import com.suraj.bpms.project.entity.Task;
import com.suraj.bpms.project.entity.User;
import com.suraj.bpms.project.enums.NotificationType;
import com.suraj.bpms.project.exception.NotificationNotFoundException;
import com.suraj.bpms.project.exception.UserNotFoundException;
import com.suraj.bpms.project.mapper.NotificationMapper;
import com.suraj.bpms.project.repository.NotificationRepository;
import com.suraj.bpms.project.repository.UserRepository;
import lombok.AllArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;


import java.util.List;

@AllArgsConstructor
@Service
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;
    private final NotificationMapper notificationMapper;


    public List<NotificationResponseDTO> getAllNotification(String authenticatedEmail){

        User user = userRepository.findByEmailAndIsDeletedFalse(authenticatedEmail)
                .orElseThrow(()->new UserNotFoundException("User not found with this email : " + authenticatedEmail));


        return notificationRepository.findByUserIdOrderByCreatedAtDesc(user.getId())
                .stream()
                .map(notificationMapper::toNotificationResponseDTO)
                .toList();
    }


    public NotificationResponseDTO getNotificationById(Long id, String authenticatedEmail){

        User user = userRepository.findByEmailAndIsDeletedFalse(authenticatedEmail)
                .orElseThrow(()->new UserNotFoundException("User not found with this email : " + authenticatedEmail));

        Notification notification =  notificationRepository.findByIdAndUserId(id, user.getId())
                .orElseThrow(()-> new NotificationNotFoundException
                        ("Notification is not found with this id : "+ id));

        return notificationMapper.toNotificationResponseDTO(notification);

    }

    public void updateNotificationRead(Long id, String authenticatedEmail){

        User user = userRepository.findByEmailAndIsDeletedFalse(authenticatedEmail)
                .orElseThrow(()->new UserNotFoundException("User not found with this email : " + authenticatedEmail));

        Notification notification = notificationRepository.findByIdAndUserId(id, user.getId())
                .orElseThrow(()-> new NotificationNotFoundException
                        ("Notification is not found with this id : "+ id));

        notification.setIsRead(true);

        notificationRepository.save(notification);
    }

    public List<NotificationResponseDTO> getUnreadNotifications(String authenticatedEmail){

        User user = userRepository.findByEmailAndIsDeletedFalse(authenticatedEmail)
                .orElseThrow(()->new UserNotFoundException("User not found with this email : " + authenticatedEmail));

        return notificationRepository.findByUserIdAndIsReadFalseOrderByCreatedAtDesc(user.getId())
                .stream()
                .map(notificationMapper::toNotificationResponseDTO)
                .toList();
    }

    public Long countUnreadNotification(String authenticatedEmail){

        User user = userRepository.findByEmailAndIsDeletedFalse(authenticatedEmail)
                .orElseThrow(()->new UserNotFoundException("User not found with this email : " + authenticatedEmail));

        return notificationRepository.countByUserIdAndIsReadFalse(user.getId());
    }


    @Transactional
    public void createNotification(
            User userRecipient,
            ProcessInstance processInstance,
            Task task,
            NotificationType notificationType,
            String message
    ){
        Notification notification = new Notification();

        notification.setUser(userRecipient);
        notification.setProcessInstance(processInstance);
        notification.setTask(task);
        notification.setNotificationType(notificationType);
        notification.setMessage(message);
        notification.setIsRead(false);

        notificationRepository.save(notification);
    }
}
