package com.pm.patientservice.dto;

/**
 * DTO for updating appointment status only.
 */
public class AppointmentStatusUpdateDTO {

    private String status;

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }
}
