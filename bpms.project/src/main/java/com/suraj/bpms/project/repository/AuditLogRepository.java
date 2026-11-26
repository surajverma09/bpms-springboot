package com.suraj.bpms.project.repository;

import com.suraj.bpms.project.entity.AuditLog;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AuditLogRepository extends JpaRepository<AuditLog, Long> {


    List<AuditLog> findAllByEntityTypeAndEntityId(String EntityType, Long EntityId);

    List<AuditLog> findAllByUser_Role_Name(String roleName);
}
