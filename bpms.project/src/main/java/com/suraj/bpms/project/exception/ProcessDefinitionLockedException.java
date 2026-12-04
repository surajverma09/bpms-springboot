package com.suraj.bpms.project.exception;

public class ProcessDefinitionLockedException extends RuntimeException {
    public ProcessDefinitionLockedException(String message) {
        super(message);
    }
}
