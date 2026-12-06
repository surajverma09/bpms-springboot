    package com.suraj.bpms.project.service;

    import com.suraj.bpms.project.dto.auditlog.AuditLogCreateDTO;
    import com.suraj.bpms.project.dto.processinstance.ProcessInstanceCreateDTO;
    import com.suraj.bpms.project.dto.processinstance.ProcessInstanceResponseDTO;
    import com.suraj.bpms.project.entity.*;
    import com.suraj.bpms.project.enums.NotificationType;
    import com.suraj.bpms.project.exception.*;
    import com.suraj.bpms.project.mapper.ProcessInstanceMapper;
    import com.suraj.bpms.project.repository.*;
    import lombok.RequiredArgsConstructor;
    import org.springframework.stereotype.Service;
    import org.springframework.transaction.annotation.Transactional;

    import java.util.List;

    @RequiredArgsConstructor
    @Service
    public class ProcessInstanceService {

        private final ProcessInstanceRepository processInstanceRepository;
        private final ProcessDefinitionRepository processDefinitionRepository;
        private final UserRepository userRepository;
        private final ProcessStepRepository processStepRepository;
        private final ProcessInstanceMapper processInstanceMapper;
        private final TaskRepository taskRepository;
        private final AuditLogService auditLogService;
        private final NotificationService notificationService;

        @Transactional(readOnly = true)
        public List<ProcessInstanceResponseDTO> getAllProcessInstances(String authenticatedEmail) {

            User user = userRepository.findByEmailAndIsDeletedFalse(authenticatedEmail)
                    .orElseThrow(() -> new UserNotFoundException
                            ("User not found with this email : " + authenticatedEmail));

            if ("ADMIN".equals(user.getRole().getName())) {
                return processInstanceRepository.findAll()
                        .stream()
                        .map(processInstanceMapper::toProcessInstanceResponse)
                        .toList();
            }else{
                return processInstanceRepository.findAllVisibleToUser(user.getId())
                        .stream()
                        .map(processInstanceMapper::toProcessInstanceResponse)
                        .toList();
            }
        }


        @Transactional(readOnly = true)
        public ProcessInstanceResponseDTO getProcessInstanceById(Long id, String authenticatedEmail) {

            User user = userRepository.findByEmailAndIsDeletedFalse(authenticatedEmail)
                    .orElseThrow(() -> new UserNotFoundException
                            ("User not found with this email : " + authenticatedEmail));

            if ("ADMIN".equals(user.getRole().getName())) {
                ProcessInstance processInstance = processInstanceRepository.findById(id)
                        .orElseThrow(() -> new ProcessInstanceNotFoundException
                                ("Process instance is not found with this id : " + id));

                return processInstanceMapper.toProcessInstanceResponse(processInstance);
            }
            else{
                ProcessInstance processInstance = processInstanceRepository.findVisibleToUser(id, user.getId())
                        .orElseThrow(()-> new ProcessInstanceNotFoundException
                                ("Process instance is not found with this id : " + id));

                return processInstanceMapper.toProcessInstanceResponse(processInstance);
            }
        }

        @Transactional
        public ProcessInstanceResponseDTO createProcessInstance(Long processDefinitionId,
                                                                String authenticatedEmail,
                                                                ProcessInstanceCreateDTO processInstanceCreateDTO){

            User user = userRepository.findByEmailAndIsDeletedFalse(authenticatedEmail)
                    .orElseThrow(() -> new UserNotFoundException("User is not found with this email : " + authenticatedEmail));



            ProcessDefinition processDefinition = processDefinitionRepository.findByIdForUpdate(processDefinitionId)
                    .orElseThrow(()-> new ProcessDefinitionNotFoundException
                            ("Process Definition is not found with this id : "+ processDefinitionId));


            ProcessStep processDefinitionStep = processStepRepository
                    .findFirstByProcessDefinitionIdOrderByStepOrderAsc(processDefinitionId)
                    .orElseThrow(()-> new ProcessDefinitionHasNoStepException("Process definition has no step"));


            List<User> eligibleUsers = userRepository.findAllByRoleAndIsDeletedIsFalse(
                    processDefinitionStep.getAssignedRole()
            );

            if(eligibleUsers.isEmpty()){
                throw new NoEligibleUserIsFoundException("No eligible user is found");
            }

            User selectedUser = eligibleUsers.get(0);
            Long smallestCount = taskRepository
                    .countByAssignedToUserIdAndStatus(selectedUser.getId(), "PENDING");
            for (int i = 1; i < eligibleUsers.size(); i++) {

                User currentUser = eligibleUsers.get(i);

                Long currentCount = taskRepository
                        .countByAssignedToUserIdAndStatus(currentUser.getId(), "PENDING");

                if (currentCount < smallestCount ||
                        (currentCount.equals(smallestCount) &&
                                currentUser.getId() < selectedUser.getId())) {

                    smallestCount = currentCount;
                    selectedUser = currentUser;
                }
            }
            ProcessInstance processInstance = processInstanceMapper
                    .toProcessInstanceEntity(processInstanceCreateDTO);

            processInstance.setProcessDefinition(processDefinition);
            processInstance.setStartedBy(user);
            processInstance.setStatus("RUNNING");

            Task task = new Task();

            ProcessInstance savedProcessInstance = processInstanceRepository.save(processInstance);

            task.setProcessInstance(savedProcessInstance);
            task.setProcessStep(processDefinitionStep);
            task.setAssignedToUser(selectedUser);

            task.setStatus("PENDING");
            Task savedTask = taskRepository.save(task);

            recordAuditLog(
                    user.getId(),
                    "PROCESS_INSTANCE_STARTED",
                    "PROCESS_INSTANCE",
                    savedProcessInstance.getId(),
                    "Process " + processDefinition.getName() +
                            " was started by " + user.getName()
            );


            recordAuditLog(
                    user.getId(),
                    "TASK_ASSIGNED",
                    "TASK",
                    savedTask.getId(),
                    "Initial task #" + savedTask.getId()
                    + " assigned to " + selectedUser.getName()
             );

            notificationService.createNotification(
                    selectedUser,
                    savedProcessInstance,
                    savedTask,
                    NotificationType.TASK_ASSIGNED,
                    "You have received a new task for process: "
                            + processDefinition.getName()
            );
            return processInstanceMapper.toProcessInstanceResponse(savedProcessInstance);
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
    }
