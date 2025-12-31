import { apiClient } from './client.js'

/**
 * Login with email and password
 * 
 * Endpoint: POST /auth/login
 * Body: { "email": "...", "password": "..." }
 * Response: { "token": "..." }
 * 
 * Evidence:
 * - AuthController.java line 26: @PostMapping("/login")
 * - LoginRequestDTO.java: fields are email, password
 * - application-docker.yml line 18: Path=/auth/** with StripPrefix=1
 */
export async function login(email, password) {
  const data = await apiClient('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password })
  })
  return data.token
}
