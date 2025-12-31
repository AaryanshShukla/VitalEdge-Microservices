import { apiClient } from './client.js'

/**
 * Decode JWT and extract role claim
 */
export function getRoleFromToken() {
  const token = localStorage.getItem('token')
  if (!token) return null
  try {
    const payload = JSON.parse(atob(token.split('.')[1]))
    return payload.role || null
  } catch {
    return null
  }
}

function getAuthHeaders() {
  const token = localStorage.getItem('token')
  const role = getRoleFromToken()
  return {
    'Authorization': `Bearer ${token}`,
    'X-User-Role': role || ''
  }
}

/**
 * GET /patients - List all patients
 */
export async function getPatients() {
  const token = localStorage.getItem('token')
  if (!token) throw new Error('Not authenticated')
  
  return await apiClient('/api/patients', {
    method: 'GET',
    headers: getAuthHeaders()
  })
}

/**
 * POST /patients - Create patient
 */
export async function createPatient(payload) {
  const token = localStorage.getItem('token')
  if (!token) throw new Error('Not authenticated')
  
  return await apiClient('/api/patients', {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload)
  })
}

/**
 * PUT /patients/{id} - Update patient
 */
export async function updatePatient(id, payload) {
  const token = localStorage.getItem('token')
  if (!token) throw new Error('Not authenticated')
  
  return await apiClient(`/api/patients/${id}`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload)
  })
}

/**
 * DELETE /patients/{id} - Delete patient
 */
export async function deletePatient(id) {
  const token = localStorage.getItem('token')
  if (!token) throw new Error('Not authenticated')
  
  return await apiClient(`/api/patients/${id}`, {
    method: 'DELETE',
    headers: getAuthHeaders()
  })
}
