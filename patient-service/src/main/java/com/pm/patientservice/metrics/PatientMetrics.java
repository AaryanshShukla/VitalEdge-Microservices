package com.pm.patientservice.metrics;

import io.micrometer.core.instrument.Counter;
import io.micrometer.core.instrument.MeterRegistry;
import org.springframework.stereotype.Component;

/**
 * Custom metrics for patient and appointment operations.
 */
@Component
public class PatientMetrics {

    private final Counter patientsCreatedCounter;
    private final Counter appointmentsCreatedCounter;
    private final Counter appointmentsCompletedCounter;

    public PatientMetrics(MeterRegistry meterRegistry) {
        this.patientsCreatedCounter = Counter.builder("patients.created")
                .description("Number of patients created")
                .register(meterRegistry);

        this.appointmentsCreatedCounter = Counter.builder("appointments.created")
                .description("Number of appointments created")
                .register(meterRegistry);

        this.appointmentsCompletedCounter = Counter.builder("appointments.completed")
                .description("Number of appointments completed")
                .register(meterRegistry);
    }

    public void incrementPatientsCreated() {
        patientsCreatedCounter.increment();
    }

    public void incrementAppointmentsCreated() {
        appointmentsCreatedCounter.increment();
    }

    public void incrementAppointmentsCompleted() {
        appointmentsCompletedCounter.increment();
    }
}
