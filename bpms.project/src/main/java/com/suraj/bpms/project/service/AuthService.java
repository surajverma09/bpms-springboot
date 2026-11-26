package com.suraj.bpms.project.service;

import com.suraj.bpms.project.dto.user.UserLoginResponseDTO;
import com.suraj.bpms.project.entity.User;
import com.suraj.bpms.project.exception.UserNotFoundException;
import com.suraj.bpms.project.repository.UserRepository;
import lombok.AllArgsConstructor;
import org.apache.catalina.Role;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;

@Service
@AllArgsConstructor
public class AuthService {

    private final AuthenticationManager authenticationManager;

    private final JwtService jwtService;

    private final UserRepository userRepository;

    public UserLoginResponseDTO authenticate(String email, String password){

        UsernamePasswordAuthenticationToken token = new
                UsernamePasswordAuthenticationToken(email, password);

        Authentication result = authenticationManager.authenticate(token);

        User user = userRepository.findByEmailAndIsDeletedFalse(email)
                .orElseThrow(()-> new UserNotFoundException("User not found"));

        String jwtToken = jwtService.generateToken(result.getName());

        String role = user.getRole().getName();

        return new UserLoginResponseDTO(
                jwtToken,
                "Bearer",
                jwtService.getExpirationSeconds(),
                user.getEmail(),
                user.getName(),
                role
        );
    }
}
