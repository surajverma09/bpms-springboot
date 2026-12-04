package com.suraj.bpms.project.dto.user;


import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@AllArgsConstructor
public class UserProfileUpdateDTO {

    @NotBlank(message = "Name is requirement")
    private String name;


    private String currentPassword;


    @Size(min = 8, message = "Password must contain at least 8 character")
    private String newPassword;
}
