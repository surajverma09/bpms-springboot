package com.suraj.bpms.project.service;

import com.suraj.bpms.project.dto.processstep.ProcessStepCreateDTO;
import com.suraj.bpms.project.dto.processstep.ProcessStepResponseDTO;
import com.suraj.bpms.project.entity.*;
import com.suraj.bpms.project.exception.*;
import com.suraj.bpms.project.mapper.ProcessStepMapper;
import com.suraj.bpms.project.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@RequiredArgsConstructor
@Service
public class ProcessStepService {

    private final ProcessStepRepository processStepRepository;
    private final RoleRepository roleRepository;
    private final ProcessDefinitionRepository processDefinitionRepository;
    private final ProcessStepMapper processStepMapper;


    public List<ProcessStepResponseDTO> getAllProcessStep(){
        return processStepRepository.findAll()
                .stream()
                .map(processStepMapper::toProcessStepResponseDto)
                .toList();
    }

    public ProcessStepResponseDTO getProcessStepById(Long id){
        ProcessStep processStep =  processStepRepository.findById(id)
                .orElseThrow(()-> new
                        ProcessStepNotFoundException("Process step not found with this id : " + id));

        return processStepMapper.toProcessStepResponseDto(processStep);
    }

    public List<ProcessStepResponseDTO> getProcessStepsByProcessDefinitionId(Long processDefinitionId){

        return processStepRepository.
                findAllByProcessDefinitionIdOrderByStepOrderAsc(processDefinitionId)
                .stream()
                .map(processStepMapper::toProcessStepResponseDto)
                .toList();
    }

    @Transactional
    public void createProcessStep(Long processDefinitionId,
                                  Long roleId,
                                  ProcessStepCreateDTO processStepCreateDTO){

        ProcessDefinition processDefinition = processDefinitionRepository.findById(processDefinitionId)
                .orElseThrow(()-> new ProcessDefinitionNotFoundException
                        ("Process definition is not found with this id : " + processDefinitionId));

        Role role = roleRepository.findById(roleId).
                orElseThrow(()->
                        new RoleNotFoundException("Role not found with this id : " + roleId));

        if(processStepRepository.existsByProcessDefinitionIdAndStepOrder(
                processDefinitionId,
                processStepCreateDTO.getStepOrder())){ throw
            new IllegalArgumentException
                    ("A process step with this order is already exists");
        }

        if(processStepRepository.existsByProcessDefinitionIdAndStepNameIgnoreCase(processDefinitionId, processStepCreateDTO.getStepName())){
            throw new IllegalArgumentException("A process step with this name is already exists");
        }

        ProcessStep processStep = processStepMapper.toProcessStepEntity(processStepCreateDTO);

        processStep.setStepName(processStep.getStepName().trim());
        processStep.setProcessDefinition(processDefinition);

        processStep.setAssignedRole(role);

        
        ProcessStep savedProcessStep =  processStepRepository.save(processStep);
        processStepMapper.toProcessStepResponseDto(savedProcessStep);
    }
}
