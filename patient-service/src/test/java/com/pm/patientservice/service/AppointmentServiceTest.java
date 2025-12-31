package com.pm.patientservice.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

import com.pm.patientservice.dto.AppointmentRequestDTO;
import com.pm.patientservice.dto.AppointmentResponseDTO;
import com.pm.patientservice.exception.AppointmentNotFoundException;
import com.pm.patientservice.exception.PatientNotFoundException;
import com.pm.patientservice.kafka.KafkaProducer;
import com.pm.patientservice.model.Appointment;
import com.pm.patientservice.model.AppointmentStatus;
import com.pm.patientservice.model.Patient;
import com.pm.patientservice.repository.AppointmentRepository;
import com.pm.patientservice.repository.PatientRepository;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class AppointmentServiceTest {

    @Mock
    private AppointmentRepository appointmentRepository;

    @Mock
    private PatientRepository patientRepository;

    @Mock
    private KafkaProducer kafkaProducer;

    @InjectMocks
    private AppointmentService appointmentService;

    private Patient testPatient;
    private Appointment testAppointment;
    private UUID patientId;
    private UUID appointmentId;

    @BeforeEach
    void setUp() {
        patientId = UUID.randomUUID();
        appointmentId = UUID.randomUUID();

        testPatient = new Patient();
        testPatient.setId(patientId);
        testPatient.setName("John Doe");
        testPatient.setEmail("john@test.com");
        testPatient.setAddress("123 Main St");
        testPatient.setDateOfBirth(LocalDate.of(1985, 6, 15));

        testAppointment = new Appointment();
        testAppointment.setId(appointmentId);
        testAppointment.setPatient(testPatient);
        testAppointment.setDoctorName("Dr. Smith");
        testAppointment.setAppointmentTime(LocalDateTime.of(2024, 12, 20, 10, 0));
        testAppointment.setStatus(AppointmentStatus.SCHEDULED);
        testAppointment.setNotes("Annual checkup");
    }

    @Test
    @DisplayName("createAppointment - should create appointment for existing patient")
    void createAppointment_Success() {
        // Arrange
        AppointmentRequestDTO requestDTO = new AppointmentRequestDTO();
        requestDTO.setPatientId(patientId.toString());
        requestDTO.setDoctorName("Dr. Smith");
        requestDTO.setAppointmentTime("2024-12-20T10:00:00");
        requestDTO.setNotes("Annual checkup");

        when(patientRepository.findById(patientId)).thenReturn(Optional.of(testPatient));
        when(appointmentRepository.save(any(Appointment.class))).thenReturn(testAppointment);
        doNothing().when(kafkaProducer).sendAppointmentEvent(any(), anyString());

        // Act
        AppointmentResponseDTO result = appointmentService.createAppointment(requestDTO);

        // Assert
        assertNotNull(result);
        assertEquals(appointmentId.toString(), result.getId());
        assertEquals(patientId.toString(), result.getPatientId());
        assertEquals("John Doe", result.getPatientName());
        assertEquals("Dr. Smith", result.getDoctorName());
        assertEquals("SCHEDULED", result.getStatus());

        verify(patientRepository).findById(patientId);
        verify(appointmentRepository).save(any(Appointment.class));
        verify(kafkaProducer).sendAppointmentEvent(any(Appointment.class), eq("APPOINTMENT_CREATED"));
    }

    @Test
    @DisplayName("createAppointment - should throw PatientNotFoundException for non-existent patient")
    void createAppointment_PatientNotFound() {
        // Arrange
        UUID nonExistentPatientId = UUID.randomUUID();
        AppointmentRequestDTO requestDTO = new AppointmentRequestDTO();
        requestDTO.setPatientId(nonExistentPatientId.toString());
        requestDTO.setDoctorName("Dr. Smith");
        requestDTO.setAppointmentTime("2024-12-20T10:00:00");

        when(patientRepository.findById(nonExistentPatientId)).thenReturn(Optional.empty());

        // Act & Assert
        assertThrows(PatientNotFoundException.class,
                () -> appointmentService.createAppointment(requestDTO));

        verify(patientRepository).findById(nonExistentPatientId);
        verify(appointmentRepository, never()).save(any());
        verify(kafkaProducer, never()).sendAppointmentEvent(any(), anyString());
    }

    @Test
    @DisplayName("getAppointmentsByPatientId - should return list of appointments")
    void getAppointmentsByPatientId_Success() {
        // Arrange
        when(patientRepository.existsById(patientId)).thenReturn(true);
        when(appointmentRepository.findByPatientId(patientId)).thenReturn(List.of(testAppointment));

        // Act
        List<AppointmentResponseDTO> results = appointmentService.getAppointmentsByPatientId(patientId);

        // Assert
        assertNotNull(results);
        assertEquals(1, results.size());
        assertEquals(appointmentId.toString(), results.get(0).getId());
        assertEquals("Dr. Smith", results.get(0).getDoctorName());

        verify(patientRepository).existsById(patientId);
        verify(appointmentRepository).findByPatientId(patientId);
    }

    @Test
    @DisplayName("getAppointmentsByPatientId - should return empty list when no appointments")
    void getAppointmentsByPatientId_EmptyList() {
        // Arrange
        when(patientRepository.existsById(patientId)).thenReturn(true);
        when(appointmentRepository.findByPatientId(patientId)).thenReturn(List.of());

        // Act
        List<AppointmentResponseDTO> results = appointmentService.getAppointmentsByPatientId(patientId);

        // Assert
        assertNotNull(results);
        assertTrue(results.isEmpty());
    }

    @Test
    @DisplayName("getAppointmentsByPatientId - should throw PatientNotFoundException for non-existent patient")
    void getAppointmentsByPatientId_PatientNotFound() {
        // Arrange
        UUID nonExistentPatientId = UUID.randomUUID();
        when(patientRepository.existsById(nonExistentPatientId)).thenReturn(false);

        // Act & Assert
        assertThrows(PatientNotFoundException.class,
                () -> appointmentService.getAppointmentsByPatientId(nonExistentPatientId));

        verify(patientRepository).existsById(nonExistentPatientId);
        verify(appointmentRepository, never()).findByPatientId(any());
    }

    @Test
    @DisplayName("updateAppointmentStatus - should update status to COMPLETED")
    void updateAppointmentStatus_ToCompleted() {
        // Arrange
        when(appointmentRepository.findById(appointmentId)).thenReturn(Optional.of(testAppointment));
        when(appointmentRepository.save(any(Appointment.class))).thenAnswer(invocation -> {
            Appointment saved = invocation.getArgument(0);
            saved.setStatus(AppointmentStatus.COMPLETED);
            return saved;
        });
        doNothing().when(kafkaProducer).sendAppointmentEvent(any(), anyString());

        // Act
        AppointmentResponseDTO result = appointmentService.updateAppointmentStatus(appointmentId, "COMPLETED");

        // Assert
        assertNotNull(result);
        assertEquals("COMPLETED", result.getStatus());

        verify(appointmentRepository).findById(appointmentId);
        verify(appointmentRepository).save(any(Appointment.class));
        verify(kafkaProducer).sendAppointmentEvent(any(Appointment.class), eq("APPOINTMENT_STATUS_UPDATED"));
    }

    @Test
    @DisplayName("updateAppointmentStatus - should update status to CANCELLED")
    void updateAppointmentStatus_ToCancelled() {
        // Arrange
        when(appointmentRepository.findById(appointmentId)).thenReturn(Optional.of(testAppointment));
        when(appointmentRepository.save(any(Appointment.class))).thenAnswer(invocation -> {
            Appointment saved = invocation.getArgument(0);
            saved.setStatus(AppointmentStatus.CANCELLED);
            return saved;
        });
        doNothing().when(kafkaProducer).sendAppointmentEvent(any(), anyString());

        // Act
        AppointmentResponseDTO result = appointmentService.updateAppointmentStatus(appointmentId, "cancelled");

        // Assert
        assertNotNull(result);
        assertEquals("CANCELLED", result.getStatus());
    }

    @Test
    @DisplayName("updateAppointmentStatus - should throw AppointmentNotFoundException for non-existent appointment")
    void updateAppointmentStatus_AppointmentNotFound() {
        // Arrange
        UUID nonExistentAppointmentId = UUID.randomUUID();
        when(appointmentRepository.findById(nonExistentAppointmentId)).thenReturn(Optional.empty());

        // Act & Assert
        assertThrows(AppointmentNotFoundException.class,
                () -> appointmentService.updateAppointmentStatus(nonExistentAppointmentId, "COMPLETED"));

        verify(appointmentRepository).findById(nonExistentAppointmentId);
        verify(appointmentRepository, never()).save(any());
        verify(kafkaProducer, never()).sendAppointmentEvent(any(), anyString());
    }

    @Test
    @DisplayName("updateAppointmentStatus - should throw IllegalArgumentException for invalid status")
    void updateAppointmentStatus_InvalidStatus() {
        // Arrange
        when(appointmentRepository.findById(appointmentId)).thenReturn(Optional.of(testAppointment));

        // Act & Assert
        assertThrows(IllegalArgumentException.class,
                () -> appointmentService.updateAppointmentStatus(appointmentId, "INVALID_STATUS"));

        verify(appointmentRepository).findById(appointmentId);
        verify(appointmentRepository, never()).save(any());
    }
}
