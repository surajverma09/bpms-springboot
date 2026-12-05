package com.suraj.bpms.project;
import com.suraj.bpms.project.dto.processinstance.ProcessInstanceCreateDTO;
import com.suraj.bpms.project.dto.processstep.ProcessStepCreateDTO;
import com.suraj.bpms.project.entity.*;
import com.suraj.bpms.project.exception.ProcessDefinitionLockedException;
import com.suraj.bpms.project.repository.*;
import com.suraj.bpms.project.service.ProcessInstanceService;
import com.suraj.bpms.project.service.ProcessStepService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import java.util.concurrent.atomic.AtomicReference;

import java.util.concurrent.*;

import static org.junit.jupiter.api.Assertions.*;

import java.util.Map;
import java.util.concurrent.TimeUnit;


@SpringBootTest
@Import(TestMailConfiguration.class)
public class ProcessDefinitionConcurrencyTest {

    @Autowired
    private ProcessInstanceService processInstanceService;

    @Autowired
    private ProcessStepService processStepService;

    @Autowired
    private ProcessInstanceRepository processInstanceRepository;

    @Autowired
    private ProcessStepRepository processStepRepository;

    @Autowired
    private ProcessDefinitionRepository processDefinitionRepository;

    @Autowired
    private RoleRepository roleRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PlatformTransactionManager transactionManager;

    @Test
    void shouldRejectStepCreationWhenProcessInstanceAlreadyExists() {

        Role role = new Role();

        role.setName("TEST_MANAGER");
//        role.setId(1L);

        roleRepository.save(role);


        User user = new User();


        user.setName("Test user");
        user.setEmail("TestUser@gmail.com");
        user.setRole(role);
        user.setIsDeleted(false);
        user.setPassword("test-password");

        userRepository.save(user);


        ProcessDefinition processDefinition = new ProcessDefinition();

        processDefinition.setName("Concurrent Test workflow");
        processDefinition.setVersion(1);
        processDefinition.setDescription("Workflow for concurrency testing");
        processDefinition.setCreatedBy(user);

        processDefinition = processDefinitionRepository.save(processDefinition);


        ProcessStep processStep = new ProcessStep();

        processStep.setStepName("Initial approval");
        processStep.setStepOrder(1);
        processStep.setAssignedRole(role);
        processStep.setProcessDefinition(processDefinition);

        processStep = processStepRepository.save(processStep);


        ProcessInstanceCreateDTO instanceCreateDTO = new ProcessInstanceCreateDTO();

        instanceCreateDTO.setRequestData(Map.of("purpose", "Concurrency test"));

        processInstanceService.createProcessInstance(
                processDefinition.getId(),
                user.getEmail(),
                instanceCreateDTO
        );

        ProcessStepCreateDTO stepCreateDTO = new ProcessStepCreateDTO();

        stepCreateDTO.setStepName("Second approval");
        stepCreateDTO.setStepOrder(2);

        Long processDefinitionId = processDefinition.getId();
        Long roleId = role.getId();

        assertThrows(
                ProcessDefinitionLockedException.class, ()-> processStepService.createProcessStep(
                        processDefinitionId,
                        roleId,
                        stepCreateDTO
                )
        );

    }

    @Test
    void shouldAllowedStepCreationBeforeProcessInstanceExists(){

            Role role = new Role();

            role.setName("TEST_MANAGER_2");

            role = roleRepository.save(role);

            User user = new User();

            user.setName("Test User 2");
            user.setEmail("concurrency-test2@example.com");
            user.setPassword("test-password");
            user.setRole(role);
            user.setIsDeleted(false);

            user = userRepository.save(user);

            ProcessDefinition definition = new ProcessDefinition();

            definition.setName("Concurrency Test Workflow 2");
            definition.setDescription("Second concurrency test");
            definition.setVersion(1);
            definition.setCreatedBy(user);

            definition = processDefinitionRepository.save(definition);

            ProcessStepCreateDTO step1 = new ProcessStepCreateDTO();

            step1.setStepName("Initial Approval");
            step1.setStepOrder(1);

            processStepService.createProcessStep(
                    definition.getId(), role.getId(), step1
            );

            ProcessStepCreateDTO step2 = new ProcessStepCreateDTO();
            step2.setStepName("Final Approval");
            step2.setStepOrder(2);

            processStepService.createProcessStep(
                    definition.getId(), role.getId(), step2
            );

            assertEquals(
                    2,
                    processStepRepository
                            .findAllByProcessDefinitionIdOrderByStepOrderAsc(definition.getId())
                            .size()
            );
        }

    @Test
    void shouldBlockStepCreationUntilInstanceTransactionCommits() throws Exception {

        // Create test data
        Role role = new Role();
        role.setName("LOCK_TEST_ROLE");
        role = roleRepository.save(role);

        User user = new User();
        user.setName("Lock Test User");
        user.setEmail("lock-test@example.com");
        user.setPassword("test-password");
        user.setRole(role);
        user.setIsDeleted(false);
        user = userRepository.save(user);
        String authenticatedEmail = user.getEmail();

        ProcessDefinition definition = new ProcessDefinition();
        definition.setName("Lock Test Workflow");
        definition.setDescription("Testing database lock contention");
        definition.setVersion(1);
        definition.setCreatedBy(user);
        definition = processDefinitionRepository.save(definition);

        ProcessStep initialStep = new ProcessStep();
        initialStep.setProcessDefinition(definition);
        initialStep.setAssignedRole(role);
        initialStep.setStepName("Initial Approval");
        initialStep.setStepOrder(1);
        processStepRepository.save(initialStep);

        Long definitionId = definition.getId();
        Long roleId = role.getId();

        ProcessInstanceCreateDTO instanceDTO = new ProcessInstanceCreateDTO();
        instanceDTO.setRequestData(Map.of("purpose", "Lock test"));

        ProcessStepCreateDTO stepDTO = new ProcessStepCreateDTO();
        stepDTO.setStepName("Second Approval");
        stepDTO.setStepOrder(2);

        CountDownLatch transactionStarted = new CountDownLatch(1);
        CountDownLatch allowCommit = new CountDownLatch(1);
        CountDownLatch stepAttemptStarted = new CountDownLatch(1);

        AtomicReference<Throwable> instanceError = new AtomicReference<>();

        ExecutorService executor = Executors.newFixedThreadPool(2);

        TransactionTemplate transactionTemplate =
                new TransactionTemplate(transactionManager);

        try {
            Future<?> instanceFuture = executor.submit(() -> {
                try {
                    transactionTemplate.executeWithoutResult(status -> {

                        processInstanceService.createProcessInstance(
                                definitionId,
                                authenticatedEmail,
                                instanceDTO
                        );

                        transactionStarted.countDown();

                        try {
                            if (!allowCommit.await(10, TimeUnit.SECONDS)) {
                                throw new IllegalStateException(
                                        "Timed out waiting to commit instance transaction"
                                );
                            }
                        } catch (InterruptedException e) {
                            Thread.currentThread().interrupt();
                            throw new IllegalStateException(e);
                        }
                    });

                } catch (Throwable e) {
                    instanceError.set(e);
                    throw e;
                }
            });

            assertTrue(transactionStarted.await(10, TimeUnit.SECONDS));

            Future<?> stepFuture = executor.submit(() -> {
                stepAttemptStarted.countDown();

                processStepService.createProcessStep(
                        definitionId,
                        roleId,
                        stepDTO
                );
            });

            assertTrue(stepAttemptStarted.await(5, TimeUnit.SECONDS));

            Thread.sleep(500);

            assertFalse(
                    stepFuture.isDone(),
                    "Step creation should wait for the process-definition lock"
            );

            allowCommit.countDown();

            instanceFuture.get(10, TimeUnit.SECONDS);

            ExecutionException exception = assertThrows(
                    ExecutionException.class,
                    () -> stepFuture.get(10, TimeUnit.SECONDS)
            );

            assertInstanceOf(
                    ProcessDefinitionLockedException.class,
                    exception.getCause()
            );

            assertEquals(
                    1,
                    processStepRepository
                            .findAllByProcessDefinitionIdOrderByStepOrderAsc(definitionId)
                            .size()
            );

        } finally {
            allowCommit.countDown();
            executor.shutdownNow();
        }
    }
}
