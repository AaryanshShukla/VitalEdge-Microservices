import { apiClient } from './client.js'
import { getRoleFromToken } from './patients.js'

function getAuthHeaders() {
  const token = localStorage.getItem('token')
  const role = getRoleFromToken()
  return {
    'Authorization': `Bearer ${token}`,
    'X-User-Role': role || ''
  }
}

/**
 * POST /appointments - Create appointment
 * Body: { patientId, doctorName, appointmentTime, notes? }
 */
export async function createAppointment(payload) {
  const token = localStorage.getItem('token')
  if (!token) throw new Error('Not authenticated')
  
  return await apiClient('/api/appointments', {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload)
  })
}

/**
 * GET /appointments/patient/{patientId} - Get patient's appointments
 */
export async function getPatientAppointments(patientId) {
  const token = localStorage.getItem('token')
  if (!token) throw new Error('Not authenticated')
  
  return await apiClient(`/api/appointments/patient/${patientId}`, {
    method: 'GET',
    headers: getAuthHeaders()
  })
}

/**
 * PUT /appointments/{id}/status - Update appointment status
 * Body: { status: "SCHEDULED" | "CONFIRMED" | "COMPLETED" | "CANCELLED" }
 */
export async function updateAppointmentStatus(id, status) {
  const token = localStorage.getItem('token')
  if (!token) throw new Error('Not authenticated')
  
  return await apiClient(`/api/appointments/${id}/status`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify({ status })
  })
}
