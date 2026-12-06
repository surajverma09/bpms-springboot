package com.suraj.bpms.project.service;

import java.sql.Timestamp;
import com.suraj.bpms.project.dto.task.TaskResponseDTO;
import com.suraj.bpms.project.entity.*;
import com.suraj.bpms.project.enums.TaskActionType;
import com.suraj.bpms.project.exception.*;
import com.suraj.bpms.project.mapper.TaskMapper;
import com.suraj.bpms.project.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.*;
import org.springframework.transaction.annotation.Transactional;
import com.suraj.bpms.project.entity.TaskAction;
import com.suraj.bpms.project.repository.TaskActionRepository;
import com.suraj.bpms.project.dto.auditlog.AuditLogCreateDTO;
import com.suraj.bpms.project.enums.NotificationType;

import java.util.List;
import java.util.Optional;

@RequiredArgsConstructor
@Service
public class TaskService {

    private final TaskRepository taskRepository;
    private final TaskMapper taskMapper;
    private final UserRepository userRepository;
    private final ProcessStepRepository processStepRepository;
    private final TaskActionRepository taskActionRepository;
    private final AuditLogService auditLogService;
    private final NotificationService notificationService;
    private static final String TASK_REJECTED = "TASK_REJECTED";
    private static final String TASK_APPROVED = "TASK_APPROVED";
    private static final String PROCESS_REJECTED = "PROCESS_INSTANCE_REJECTED";
    private static final String PROCESS_COMPLETED = "PROCESS_INSTANCE_COMPLETED"  ;

    @Transactional
    public List<TaskResponseDTO> getAllTask(String authenticatedEmail){

        User user = userRepository.findByEmailAndIsDeletedFalse(authenticatedEmail)
                .orElseThrow(()-> new UserNotFoundException("User not found by this email : " + authenticatedEmail));

        if("ADMIN".equals(user.getRole().getName())){
            return taskRepository.findAll()
                    .stream()
                    .map(taskMapper::toTaskResponseDTO)
                    .toList();
        }
        else{
            return taskRepository.findAllByAssignedToUserId(user.getId()).stream()
                    .map(taskMapper::toTaskResponseDTO).toList();
        }
    }


    @Transactional
    public TaskResponseDTO getTaskById(Long id, String authenticatedEmail){

        User user = userRepository.findByEmailAndIsDeletedFalse(authenticatedEmail)
                .orElseThrow(()-> new UserNotFoundException("User not found by this email : " + authenticatedEmail));

        if("ADMIN".equals(user.getRole().getName())){

            Task task = taskRepository.findById(id)
                    .orElseThrow(() -> new TaskNotFoundException("Task is not found with this id : " + id));

            return taskMapper.toTaskResponseDTO(task);

        } else {
            Task task = taskRepository.findByIdAndAssignedToUserId(id, user.getId())
                    .orElseThrow(()->new TaskNotFoundException("Task is not found with this id : " + id));

            return taskMapper.toTaskResponseDTO(task);
        }
    }
    
    private void recordTaskAction(Task task, Long userId, TaskActionType actionType, String comment){

        User user = userRepository.findByIdAndIsDeletedFalse(userId)
                .orElseThrow(()-> new UserNotFoundException("User is not found with this id : " + userId));

        TaskAction taskAction = new TaskAction();
        taskAction.setActionBy(user);
        taskAction.setAction(actionType.name());
        taskAction.setTask(task);
        taskAction.setComment(comment);

        taskActionRepository.save(taskAction);
    }


    private void recordAuditLog(
            Long userId,
            String action,
            String entityType,
            Long entityId,
            String details){

        AuditLogCreateDTO createDto = new AuditLogCreateDTO();
        createDto.setUserId(userId);
        createDto.setAction(action);
        createDto.setEntityType(entityType);
        createDto.setEntityId(entityId);
        createDto.setDetails(details);

        auditLogService.createAuditLog(createDto);

    }

    @Transactional
    public TaskResponseDTO approveOrReject(Long taskId, String authenticatedEmail   ,
                                TaskActionType typeAction, String comment){

        if(typeAction == null){
            throw new InvalidTaskActionException("Task action can't be null");
        }

        if (comment == null || comment.isBlank()) {
            throw new IllegalArgumentException("Comment is required");
        }

        Task task = taskRepository.findByIdForUpdate(taskId)
                .orElseThrow(() -> new TaskNotFoundException("Task is not found with this id : " + taskId));

        User user = userRepository.findByEmailAndIsDeletedFalse(authenticatedEmail)
                .orElseThrow(()-> new UserNotFoundException("User is not found with this email : " + authenticatedEmail));

        Long userId = user.getId();

        Role role = user.getRole();

        String roleName = role.getName();

        String processName = task.getProcessInstance().getProcessDefinition().getName();

        String actionVerb = (typeAction == TaskActionType.APPROVE) ? "Approved" : "Rejected";

        String taskDetails = roleName + " " +  actionVerb.toLowerCase() + " task " + " #" + task.getId() + " for " + processName;

        if(!"PENDING".equals(task.getStatus())){
            throw new InvalidTaskStatusException("Task has already been processed. Current status: " + task.getStatus());
        }


        if(!task.getAssignedToUser().getId().equals(userId)){
            throw new UnauthorizedUserFoundException("User is not authorized to perform this task action");
        }

        if (typeAction == TaskActionType.REJECT) {

            String processDetails =
                    processName + " process instance " + "#" +
                            task.getProcessInstance().getId() + " was rejected";

            task.setStatus("REJECTED");
            task.setCompletedAt(Timestamp.from(
                    java.time.Instant.now()));
            task.getProcessInstance().setStatus("REJECTED");

            taskRepository.save(task);

            recordTaskAction(task, userId, typeAction,comment);

            recordAuditLog(userId, TASK_REJECTED,"TASK",
                    task.getId(), taskDetails);

            recordAuditLog(userId, PROCESS_REJECTED,"PROCESS_INSTANCE",
                    task.getProcessInstance().getId(), processDetails);

            User processInitiator = task.getProcessInstance().getStartedBy();

            notificationService.createNotification(
                    processInitiator, task.getProcessInstance(), task,
                    NotificationType.PROCESS_REJECTED, "Your process request '" + processName
                    + "' has been rejected"
            );
            
            return taskMapper.toTaskResponseDTO(task);
        }

        Integer currentStepOrder = task.getProcessStep().getStepOrder();
        Long processDefinitionId = task.getProcessStep().getProcessDefinition().getId();

        Optional<ProcessStep> nextProcessStep = processStepRepository
                .findFirstByProcessDefinitionIdAndStepOrderGreaterThanOrderByStepOrderAsc
                        (processDefinitionId,currentStepOrder);

        if (nextProcessStep.isEmpty()) {

            String processDetails =
                    processName + " process instance " + "#" +
                            task.getProcessInstance().getId() + " completed successfully";

            task.setStatus("APPROVED");

            task.setCompletedAt(Timestamp.from(
                    java.time.Instant.now()));
            task.getProcessInstance().setStatus("COMPLETED");

            taskRepository.save(task);

            recordTaskAction(task, userId, typeAction,comment);

            recordAuditLog(userId, TASK_APPROVED,"TASK",
                    task.getId(),taskDetails);
            recordAuditLog(userId, PROCESS_COMPLETED, "PROCESS_INSTANCE",
                    task.getProcessInstance().getId(),processDetails);

            User processInitiator = task.getProcessInstance().getStartedBy();

            notificationService.createNotification(
                    processInitiator, task.getProcessInstance(), task, NotificationType.PROCESS_COMPLETED,
                    "Your process request '" + processName + "' has been completed successfully."
            );

            return taskMapper.toTaskResponseDTO(task);
        }
        ProcessStep processStep = nextProcessStep.get();

        List<User> eligibleUsers = userRepository
                .findAllByRoleAndIsDeletedIsFalse(processStep.getAssignedRole());


        if(eligibleUsers.isEmpty()){
            throw new NoEligibleUserIsFoundException("No active eligible user is found for the next step");
        }

        User selectedUser = eligibleUsers.get(0);
        Long currentSmallestCount = taskRepository
                     .countByAssignedToUserIdAndStatus(selectedUser.getId(), "PENDING");

        for (int i = 1; i < eligibleUsers.size(); i++) {

            User currentUser = eligibleUsers.get(i);

            Long currentCount = taskRepository
                    .countByAssignedToUserIdAndStatus(currentUser.getId(), "PENDING");

            if(currentCount < currentSmallestCount || currentCount.equals(currentSmallestCount)
                        && currentUser.getId() < selectedUser.getId()){

                currentSmallestCount = currentCount;
                selectedUser = currentUser;
            }
        }

        Task newTask = new Task();

        newTask.setProcessInstance(task.getProcessInstance());
        newTask.setProcessStep(processStep);
        newTask.setAssignedToUser(selectedUser);
        newTask.setStatus("PENDING");
        task.setStatus("APPROVED");
        task.setCompletedAt(Timestamp.from(
                java.time.Instant.now()));

        recordTaskAction(task, userId, typeAction, comment);


        taskRepository.save(task);
        taskRepository.save(newTask);

        recordAuditLog(userId, TASK_APPROVED,"TASK",
                task.getId(),taskDetails);

        notificationService.createNotification(
                selectedUser,
                task.getProcessInstance(),
                newTask,
                NotificationType.TASK_ASSIGNED,
                "You have received a new task for process: " + processName
        );

        return taskMapper.toTaskResponseDTO(task);
    }
}
