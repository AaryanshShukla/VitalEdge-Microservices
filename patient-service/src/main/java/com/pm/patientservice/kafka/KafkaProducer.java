package com.pm.patientservice.kafka;

import com.pm.patientservice.model.Appointment;
import com.pm.patientservice.model.Patient;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Service;
import patient.events.AppointmentEvent;
import patient.events.PatientEvent;

@Service
public class KafkaProducer {

  private static final Logger log = LoggerFactory.getLogger(
      KafkaProducer.class);
  private final KafkaTemplate<String, byte[]> kafkaTemplate;

  public KafkaProducer(KafkaTemplate<String, byte[]> kafkaTemplate) {
    this.kafkaTemplate = kafkaTemplate;
  }

  public void sendEvent(Patient patient) {
    PatientEvent event = PatientEvent.newBuilder()
        .setPatientId(patient.getId().toString())
        .setName(patient.getName())
        .setEmail(patient.getEmail())
        .setEventType("PATIENT_CREATED")
        .build();

    try {
      kafkaTemplate.send("patient", event.toByteArray());
    } catch (Exception e) {
      log.error("Error sending PatientCreated event: {}", event);
    }
  }

  public void sendAppointmentEvent(Appointment appointment, String eventType) {
    AppointmentEvent event = AppointmentEvent.newBuilder()
        .setAppointmentId(appointment.getId().toString())
        .setPatientId(appointment.getPatient().getId().toString())
        .setDoctorName(appointment.getDoctorName())
        .setAppointmentTime(appointment.getAppointmentTime().toString())
        .setStatus(appointment.getStatus().name())
        .setEventType(eventType)
        .build();

    try {
      kafkaTemplate.send("appointment", event.toByteArray());
      log.info("Sent AppointmentEvent: {} for appointment {}", eventType, appointment.getId());
    } catch (Exception e) {
      log.error("Error sending AppointmentEvent: {}", event, e);
    }
  }
}
