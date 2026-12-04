package com.suraj.bpms.project.repository;

import com.suraj.bpms.project.entity.ProcessDefinition;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Example;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface ProcessDefinitionRepository extends JpaRepository<ProcessDefinition, Long> {

    Optional<ProcessDefinition> findFirstByNameIgnoreCaseOrderByVersionDesc(String name);


    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT pd FROM ProcessDefinition pd WHERE pd.id = :id ")
    Optional<ProcessDefinition> findByIdForUpdate(@Param("id") long id);
}
