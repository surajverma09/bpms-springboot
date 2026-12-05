package com.suraj.bpms.project.repository;

import com.suraj.bpms.project.entity.EmailOtp;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface EmailOtpRepository extends JpaRepository<EmailOtp, Long> {


    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT em FROM EmailOtp em WHERE em.email = :email")
    Optional<EmailOtp> findByEmailForUpdate(@Param("email") String email);

    void deleteByEmail(String email);
}
