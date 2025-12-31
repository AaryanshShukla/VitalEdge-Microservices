package com.pm.patientservice.service;

import com.pm.patientservice.dto.AppointmentRequestDTO;
import com.pm.patientservice.dto.AppointmentResponseDTO;
import com.pm.patientservice.exception.AppointmentNotFoundException;
import com.pm.patientservice.exception.PatientNotFoundException;
import com.pm.patientservice.kafka.KafkaProducer;
import com.pm.patientservice.mapper.AppointmentMapper;
import com.pm.patientservice.model.Appointment;
import com.pm.patientservice.model.AppointmentStatus;
import com.pm.patientservice.model.Patient;
import com.pm.patientservice.repository.AppointmentRepository;
import com.pm.patientservice.repository.PatientRepository;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

@Service
public class AppointmentService {

    private static final Logger log = LoggerFactory.getLogger(AppointmentService.class);

    private final AppointmentRepository appointmentRepository;
    private final PatientRepository patientRepository;
    private final KafkaProducer kafkaProducer;

    public AppointmentService(AppointmentRepository appointmentRepository,
            PatientRepository patientRepository, KafkaProducer kafkaProducer) {
        this.appointmentRepository = appointmentRepository;
        this.patientRepository = patientRepository;
        this.kafkaProducer = kafkaProducer;
    }

    public AppointmentResponseDTO createAppointment(AppointmentRequestDTO requestDTO) {
        UUID patientId = UUID.fromString(requestDTO.getPatientId());

        Patient patient = patientRepository.findById(patientId)
                .orElseThrow(() -> new PatientNotFoundException(
                        "Patient not found with id: " + patientId));

        Appointment appointment = AppointmentMapper.toModel(requestDTO, patient);
        Appointment savedAppointment = appointmentRepository.save(appointment);

        log.info("Created appointment {} for patient {}",
                savedAppointment.getId(), patient.getId());

        // Publish Kafka event for appointment creation
        kafkaProducer.sendAppointmentEvent(savedAppointment, "APPOINTMENT_CREATED");

        return AppointmentMapper.toDTO(savedAppointment);
    }

    public List<AppointmentResponseDTO> getAppointmentsByPatientId(UUID patientId) {
        // Verify patient exists
        if (!patientRepository.existsById(patientId)) {
            throw new PatientNotFoundException("Patient not found with id: " + patientId);
        }

        return appointmentRepository.findByPatientId(patientId)
                .stream()
                .map(AppointmentMapper::toDTO)
                .collect(Collectors.toList());
    }

    public AppointmentResponseDTO updateAppointmentStatus(UUID appointmentId, String statusStr) {
        Appointment appointment = appointmentRepository.findById(appointmentId)
                .orElseThrow(() -> new AppointmentNotFoundException(
                        "Appointment not found with id: " + appointmentId));

        AppointmentStatus newStatus = AppointmentStatus.valueOf(statusStr.toUpperCase());
        appointment.setStatus(newStatus);

        Appointment updatedAppointment = appointmentRepository.save(appointment);

        log.info("Updated appointment {} status to {}", appointmentId, newStatus);

        // Publish Kafka event for status update
        kafkaProducer.sendAppointmentEvent(updatedAppointment, "APPOINTMENT_STATUS_UPDATED");

        return AppointmentMapper.toDTO(updatedAppointment);
    }
}
