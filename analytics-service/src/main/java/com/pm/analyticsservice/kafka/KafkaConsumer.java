package com.pm.analyticsservice.kafka;

import com.google.protobuf.InvalidProtocolBufferException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Service;
import patient.events.AppointmentEvent;
import patient.events.PatientEvent;

@Service
public class KafkaConsumer {

  private static final Logger log = LoggerFactory.getLogger(
      KafkaConsumer.class);

  @KafkaListener(topics = "patient", groupId = "analytics-service")
  public void consumePatientEvent(byte[] event) {
    try {
      PatientEvent patientEvent = PatientEvent.parseFrom(event);
      log.info("Received Patient Event: [PatientId={},PatientName={},PatientEmail={}]",
          patientEvent.getPatientId(),
          patientEvent.getName(),
          patientEvent.getEmail());
    } catch (InvalidProtocolBufferException e) {
      log.error("Error deserializing patient event: {}", e.getMessage());
    }
  }

  @KafkaListener(topics = "appointment", groupId = "analytics-service")
  public void consumeAppointmentEvent(byte[] event) {
    try {
      AppointmentEvent appointmentEvent = AppointmentEvent.parseFrom(event);
      log.info("Received Appointment Event: [Type={},AppointmentId={},PatientId={},Doctor={},Time={},Status={}]",
          appointmentEvent.getEventType(),
          appointmentEvent.getAppointmentId(),
          appointmentEvent.getPatientId(),
          appointmentEvent.getDoctorName(),
          appointmentEvent.getAppointmentTime(),
          appointmentEvent.getStatus());
    } catch (InvalidProtocolBufferException e) {
      log.error("Error deserializing appointment event: {}", e.getMessage());
    }
  }
}
