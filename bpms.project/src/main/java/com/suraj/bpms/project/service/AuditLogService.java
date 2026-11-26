package com.suraj.bpms.project.service;

import com.suraj.bpms.project.dto.auditlog.AuditLogCreateDTO;
import com.suraj.bpms.project.dto.auditlog.AuditLogResponseDTO;
import com.suraj.bpms.project.entity.AuditLog;
import com.suraj.bpms.project.entity.Task;
import com.suraj.bpms.project.entity.User;
import com.suraj.bpms.project.exception.AuditLogNotFoundException;
import com.suraj.bpms.project.exception.UserNotFoundException;
import com.suraj.bpms.project.mapper.AuditLogMapper;
import com.suraj.bpms.project.repository.AuditLogRepository;
import com.suraj.bpms.project.repository.TaskRepository;
import com.suraj.bpms.project.repository.UserRepository;
import lombok.AllArgsConstructor;
import org.springframework.stereotype.*;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

@AllArgsConstructor
@Service
public class AuditLogService {

    private final AuditLogRepository auditLogRepository;
    private final UserRepository userRepository;
    private final AuditLogMapper auditLogMapper;
    private final TaskRepository taskRepository;


    public List<AuditLogResponseDTO> getAllAuditLogs(){
        return auditLogRepository.findAll()
                .stream().map(auditLogMapper::toAuditLogResponseDTO).toList();
    }

    public AuditLogResponseDTO getAuditLogById(Long id){
        AuditLog auditLog = auditLogRepository.findById(id)
                .orElseThrow(()-> new AuditLogNotFoundException("Audit log not found with this id : " + id));

        return auditLogMapper.toAuditLogResponseDTO(auditLog);
    }

    public List<AuditLogResponseDTO> getAuditLogByRoleName(String roleName){
        return auditLogRepository.findAllByUser_Role_Name(roleName)
                .stream()
                .map(auditLogMapper::toAuditLogResponseDTO)
                .toList();
    }

    public AuditLogResponseDTO createAuditLog(AuditLogCreateDTO auditLogCreateDTO){

        AuditLog auditLog = auditLogMapper.toAuditLogEntity(auditLogCreateDTO);

        User user = userRepository.findByIdAndIsDeletedFalse(auditLogCreateDTO.getUserId())
                .orElseThrow(()-> new UserNotFoundException("User not found with this id : "+ auditLogCreateDTO.getUserId()));

        auditLog.setUser(user);
        
        AuditLog savedAuditlog = auditLogRepository.save(auditLog);

        return auditLogMapper.toAuditLogResponseDTO(savedAuditlog);
    }

    public List<AuditLogResponseDTO> getProcessInstanceTimeline(Long processInstanceId){

        List<AuditLog> auditLogs = new ArrayList<>();

        auditLogs.addAll(auditLogRepository.findAllByEntityTypeAndEntityId(
                "PROCESS_INSTANCE",
                processInstanceId
        ));

        List<Task> tasks = taskRepository.findAllByProcessInstanceId(processInstanceId);


        for(Task task : tasks){
            auditLogs.addAll(
                    auditLogRepository.findAllByEntityTypeAndEntityId(
                            "TASK",
                            task.getId()
                    )
            );
        }

        return auditLogs.stream()
                .sorted(Comparator.comparing(AuditLog::getCreatedAt))
                .map(auditLogMapper::toAuditLogResponseDTO)
                .toList();
    }
}
