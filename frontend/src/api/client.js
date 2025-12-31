import { API_BASE_URL } from '../config.js'

/**
 * Fetch wrapper with base URL and JSON headers
 */
export async function apiClient(endpoint, options = {}) {
  const url = `${API_BASE_URL}${endpoint}`
  
  const { headers: optionHeaders, ...restOptions } = options
  
  const config = {
    ...restOptions,
    headers: {
      'Content-Type': 'application/json',
      ...optionHeaders
    }
  }

  const response = await fetch(url, config)
  
  if (!response.ok) {
    const error = new Error(`HTTP ${response.status}`)
    error.status = response.status
    throw error
  }

  const text = await response.text()
  return text ? JSON.parse(text) : null
}
