import axios from 'axios'

const api = axios.create({
  baseURL: 'http://localhost:8000',
  headers: {
    'Content-Type': 'application/json',
  },
})

/**
 * Upload an SOP document (multipart/form-data).
 * @param {File} file - The SOP file to upload
 * @returns {Promise} API response
 */
export async function uploadSOP(file) {
  try {
    const formData = new FormData()
    formData.append('file', file)
    const response = await api.post('/sop/upload-sop', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    })
    return response.data
  } catch (error) {
    throw error.response?.data ?? error
  }
}

/**
 * Upload a log file (multipart/form-data).
 * @param {File} file - The log file to upload
 * @returns {Promise} API response
 */
export async function uploadLogs(file) {
  try {
    const formData = new FormData()
    formData.append('file', file)
    const response = await api.post('/logs/upload-logs', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    })
    return response.data
  } catch (error) {
    throw error.response?.data ?? error
  }
}

/**
 * Fetch all SOP documents (with rules_count).
 * @returns {Promise} API response
 */
export async function getSOPs() {
  try {
    const response = await api.get('/sop/sops')
    return response.data
  } catch (error) {
    throw error.response?.data ?? error
  }
}

/**
 * Fetch a single SOP with all its rules.
 * @param {string} sopId - SOP document ID
 * @returns {Promise} API response { sop_id, sop_name, file_type, upload_date, rules: [...] }
 */
export async function getSOPWithRules(sopId) {
  try {
    const response = await api.get(`/sop/sops/${sopId}`)
    return response.data
  } catch (error) {
    throw error.response?.data ?? error
  }
}

/**
 * Fetch all log files.
 * @returns {Promise} API response
 */
export async function getLogs() {
  try {
    const response = await api.get('/logs')
    return response.data
  } catch (error) {
    throw error.response?.data ?? error
  }
}

/**
 * Fetch a single log with its parsed entries.
 * @param {string} logId - Log file ID
 * @returns {Promise} API response { log_id, file_name, file_type, upload_date, entries: [...] }
 */
export async function getLogWithEntries(logId) {
  try {
    const response = await api.get(`/logs/${logId}`)
    return response.data
  } catch (error) {
    throw error.response?.data ?? error
  }
}

/**
 * Run compliance analysis for a given SOP and log.
 * @param {string} sop_id - SOP document ID
 * @param {string} log_id - Log file ID
 * @returns {Promise} API response
 */
export async function analyzeCompliance(sop_id, log_id) {
  try {
    const response = await api.post('/compliance/analyze-compliance', {
      sop_id,
      log_id,
    })
    return response.data
  } catch (error) {
    throw error.response?.data ?? error
  }
}
