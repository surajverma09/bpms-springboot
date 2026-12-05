package com.suraj.bpms.project.controller;


import com.suraj.bpms.project.dto.auditlog.AuditLogResponseDTO;
import com.suraj.bpms.project.service.AuditLogService;
import lombok.AllArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@AllArgsConstructor
@RestController
@RequestMapping("/api/audit-log")
public class AuditLogController {

    private final AuditLogService auditLogService;

    @GetMapping("/process-instance/{processInstanceId}")
    public List<AuditLogResponseDTO> getProcessInstanceTimeLine(@PathVariable Long processInstanceId){

        return auditLogService.getProcessInstanceTimeline(processInstanceId);
    }

    @GetMapping("/role/{roleName}")
    public List<AuditLogResponseDTO> getAuditLog(@PathVariable String roleName){

        return auditLogService.getAuditLogByRoleName(roleName);
    }
    
    @GetMapping("/{id}")
    public AuditLogResponseDTO getAuditLogById(@PathVariable Long id){
        return auditLogService.getAuditLogById(id);
    }

    @GetMapping()
    public List<AuditLogResponseDTO> getAllAudit(){
        return auditLogService.getAllAuditLogs();
    }
}
