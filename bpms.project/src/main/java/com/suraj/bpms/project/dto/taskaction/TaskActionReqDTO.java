package com.suraj.bpms.project.dto.taskaction;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;


@Getter
@Setter
public class TaskActionReqDTO {

    @NotBlank(message = "Comment is required")
    @Size(max = 200, message = "Comment cannot exceed 200 characters")
    private String comment;
}