package com.pm.patientservice.mapper;

import com.pm.patientservice.dto.AppointmentRequestDTO;
import com.pm.patientservice.dto.AppointmentResponseDTO;
import com.pm.patientservice.model.Appointment;
import com.pm.patientservice.model.AppointmentStatus;
import com.pm.patientservice.model.Patient;
import java.time.LocalDateTime;

public class AppointmentMapper {

    public static AppointmentResponseDTO toDTO(Appointment appointment) {
        AppointmentResponseDTO dto = new AppointmentResponseDTO();
        dto.setId(appointment.getId().toString());
        dto.setPatientId(appointment.getPatient().getId().toString());
        dto.setPatientName(appointment.getPatient().getName());
        dto.setDoctorName(appointment.getDoctorName());
        dto.setAppointmentTime(appointment.getAppointmentTime().toString());
        dto.setStatus(appointment.getStatus().name());
        dto.setNotes(appointment.getNotes());
        return dto;
    }

    public static Appointment toModel(AppointmentRequestDTO dto, Patient patient) {
        Appointment appointment = new Appointment();
        appointment.setPatient(patient);
        appointment.setDoctorName(dto.getDoctorName());
        appointment.setAppointmentTime(LocalDateTime.parse(dto.getAppointmentTime()));

        if (dto.getStatus() != null && !dto.getStatus().isEmpty()) {
            appointment.setStatus(AppointmentStatus.valueOf(dto.getStatus().toUpperCase()));
        } else {
            appointment.setStatus(AppointmentStatus.SCHEDULED);
        }

        appointment.setNotes(dto.getNotes());
        return appointment;
    }
}
