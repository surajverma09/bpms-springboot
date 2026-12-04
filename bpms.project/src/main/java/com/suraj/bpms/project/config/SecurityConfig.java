package com.suraj.bpms.project.config;


import org.springframework.security.config.Customizer;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.List;
import com.suraj.bpms.project.security.JwtAuthenticationFilter;
import com.suraj.bpms.project.service.CustomUserDetailsService;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
public class SecurityConfig {

    @Bean
    public PasswordEncoder passwordEncoder(){
        return new BCryptPasswordEncoder();
    }



    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http,
                                                   DaoAuthenticationProvider authenticationProvider,
                                                   JwtAuthenticationFilter jwtFilter)
            throws Exception{
        http.cors(Customizer.withDefaults())
                .csrf(
                        csrf -> csrf.disable())

                .addFilterBefore(jwtFilter, UsernamePasswordAuthenticationFilter.class)

                .sessionManagement(session ->
                        session.sessionCreationPolicy(
                                SessionCreationPolicy.STATELESS
                        )
                )
                .authenticationProvider(authenticationProvider)

                .exceptionHandling(exceptions -> exceptions
                        .authenticationEntryPoint((request, response, authException) -> {
                            response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
                            response.setContentType("application/json");
                            response.getWriter().write(
                                    "{\"message\":\"Unauthorized\"}"
                            );
                        })
                        .accessDeniedHandler((request, response, accessDeniedException) -> {
                            response.setStatus(HttpServletResponse.SC_FORBIDDEN);
                            response.setContentType("application/json");
                            response.getWriter().write(
                                    "{\"message\":\"Forbidden\"}"
                            );
                        })
                )


                .authorizeHttpRequests(auth ->auth.requestMatchers
                                ("/api/auth/**").permitAll()

                        .requestMatchers(HttpMethod.POST,
                                "/api/registration",
                                "/api/registration/verify-otp", "/login.css", "/login.html", "/login.js").permitAll()

                        .requestMatchers("/api/users/my-profile").authenticated()

                        .requestMatchers("/api/users", "/api/users/**").hasRole("ADMIN")

                        .requestMatchers(HttpMethod.GET, "/api/roles", "/api/roles/**").hasAnyRole("MANAGER", "ADMIN")

                        .requestMatchers("/api/roles", "/api/roles/**").hasRole("ADMIN")

                        .requestMatchers(HttpMethod.POST,"/api/process-definition",
                                "/api/process-definition/**").hasAnyRole("ADMIN", "MANAGER")

                        .requestMatchers(HttpMethod.GET, "/api/process-definition",
                                "/api/process-definition/**").hasAnyRole("ADMIN", "MANAGER", "HR", "FINANCE", "EMPLOYEE")

                        .requestMatchers(HttpMethod.POST, "/api/process-instance",
                                "/api/process-instance/**" ).hasAnyRole("ADMIN", "MANAGER", "HR", "FINANCE","EMPLOYEE")

                        .requestMatchers(HttpMethod.GET, "/api/process-instance",
                                "/api/process-instance/**").hasAnyRole("ADMIN", "MANAGER", "HR", "FINANCE", "EMPLOYEE")

                        .requestMatchers(HttpMethod.GET, "/api/process-step",
                                "/api/process-step/**").hasAnyRole("ADMIN", "MANAGER", "HR", "FINANCE", "EMPLOYEE")

                        .requestMatchers(HttpMethod.POST, "/api/process-step",
                                "/api/process-step/**").hasAnyRole("ADMIN", "MANAGER")

                        .requestMatchers("/api/audit-log", "/api/audit-log/**")
                        .hasRole("ADMIN")

                        .requestMatchers("/api/users" , "/api/users/**")
                        .hasRole("ADMIN")

                        .requestMatchers(HttpMethod.GET, "/api/task", "/api/task/**")
                        .hasAnyRole("ADMIN", "MANAGER", "HR", "FINANCE", "EMPLOYEE")

                        .requestMatchers(HttpMethod.PATCH, "/api/task/**")
                        .hasAnyRole("ADMIN", "MANAGER", "HR", "FINANCE", "EMPLOYEE")

                        .requestMatchers("/api/task-action/task/**").
                        hasAnyRole("MANAGER", "ADMIN", "EMPLOYEE", "HR", "FINANCE")

                        .requestMatchers("/api/task-action/**").denyAll()

                        .anyRequest().authenticated());

        return http.build();
    }


    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration config) throws Exception{
        return config.getAuthenticationManager();
    }


    @Bean
    public DaoAuthenticationProvider authenticationProvider(
            CustomUserDetailsService userDetailsService,
            PasswordEncoder passwordEncoder){
        DaoAuthenticationProvider provider = new DaoAuthenticationProvider(userDetailsService);

        provider.setPasswordEncoder(passwordEncoder);
        return provider;
    }
    @Bean
    public CorsConfigurationSource corsConfigurationSource() {

        CorsConfiguration configuration = new CorsConfiguration();

        configuration.setAllowedOrigins(
                List.of("http://localhost:63342")
        );

        configuration.setAllowedMethods(
                List.of("GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS")
        );


        configuration.setAllowedHeaders(
                List.of("*")
        );

        configuration.setAllowCredentials(false);


        configuration.setMaxAge(3600L);

        UrlBasedCorsConfigurationSource source =
                new UrlBasedCorsConfigurationSource();

        source.registerCorsConfiguration("/**", configuration);

        return source;
    }
}
