package com.suraj.bpms.project.repository;

import com.suraj.bpms.project.entity.TaskAction;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface TaskActionRepository extends JpaRepository<TaskAction, Long> {


    List<TaskAction> findByTask_IdOrderByCreatedAtDesc(Long taskId);
}
