package com.suraj.bpms.project.controller;

import com.suraj.bpms.project.dto.taskaction.TaskActionResponseDTO;
import com.suraj.bpms.project.service.TaskActionService;
import lombok.AllArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@AllArgsConstructor
@RestController
@RequestMapping("/api/task-action")
public class TaskActionController {

    private final TaskActionService taskActionService;


    @GetMapping("/task/{taskId}")
    public List<TaskActionResponseDTO> getTaskAction(@PathVariable Long taskId, Authentication authentication){


        return taskActionService.getTaskActionByTaskId(taskId, authentication.getName());

    }
}
