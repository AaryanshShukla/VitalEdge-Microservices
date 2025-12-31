import { useState } from 'react'
import { API_BASE_URL } from './config.js'
import { login } from './api/auth.js'
import { getPatients, createPatient, deletePatient, getRoleFromToken } from './api/patients.js'
import { getPatientAppointments, createAppointment } from './api/appointments.js'

const styles = {
    app: {
        fontFamily: 'system-ui, -apple-system, sans-serif',
        maxWidth: '900px',
        margin: '0 auto',
        padding: '2rem'
    },
    header: {
        textAlign: 'center',
        marginBottom: '2rem',
        color: '#1a365d'
    },
    roleBadge: {
        display: 'inline-block',
        padding: '0.25rem 0.75rem',
        borderRadius: '9999px',
        fontSize: '0.85rem',
        fontWeight: 'bold',
        marginTop: '0.5rem'
    },
    section: {
        background: '#f7fafc',
        borderRadius: '8px',
        padding: '1.5rem',
        marginBottom: '1.5rem',
        border: '1px solid #e2e8f0'
    },
    sectionTitle: {
        margin: '0 0 1rem 0',
        color: '#2d3748',
        borderBottom: '2px solid #4299e1',
        paddingBottom: '0.5rem'
    },
    form: {
        display: 'flex',
        flexDirection: 'column',
        gap: '0.75rem'
    },
    formRow: {
        display: 'flex',
        gap: '0.5rem',
        flexWrap: 'wrap'
    },
    input: {
        padding: '0.75rem',
        borderRadius: '4px',
        border: '1px solid #cbd5e0',
        fontSize: '1rem',
        flex: 1,
        minWidth: '150px'
    },
    button: {
        padding: '0.75rem 1.5rem',
        background: '#4299e1',
        color: 'white',
        border: 'none',
        borderRadius: '4px',
        fontSize: '1rem',
        cursor: 'pointer'
    },
    smallBtn: {
        padding: '0.4rem 0.8rem',
        fontSize: '0.85rem',
        borderRadius: '4px',
        border: 'none',
        cursor: 'pointer'
    },
    table: {
        width: '100%',
        borderCollapse: 'collapse'
    },
    th: {
        textAlign: 'left',
        padding: '0.75rem',
        background: '#edf2f7',
        borderBottom: '2px solid #cbd5e0'
    },
    td: {
        padding: '0.75rem',
        borderBottom: '1px solid #e2e8f0'
    },
    placeholder: {
        color: '#718096',
        fontStyle: 'italic',
        textAlign: 'center',
        padding: '2rem'
    }
}

const ROLE_COLORS = {
    ADMIN: { bg: '#9f7aea', color: 'white' },
    DOCTOR: { bg: '#38a169', color: 'white' },
    RECEPTIONIST: { bg: '#ed8936', color: 'white' }
}

function App() {
    // Auth state
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [isLoggedIn, setIsLoggedIn] = useState(!!localStorage.getItem('token'))
    const [userRole, setUserRole] = useState(getRoleFromToken())
    const [loginError, setLoginError] = useState('')
    const [isLoading, setIsLoading] = useState(false)

    const handleLogin = async (e) => {
        e.preventDefault()
        setLoginError('')
        setIsLoading(true)
        try {
            const token = await login(email, password)
            localStorage.setItem('token', token)
            setIsLoggedIn(true)
            setUserRole(getRoleFromToken())
            setEmail('')
            setPassword('')
        } catch (err) {
            setLoginError(err.status === 401 ? 'Invalid email or password' : `Login failed: ${err.message}`)
        } finally {
            setIsLoading(false)
        }
    }

    const handleLogout = () => {
        localStorage.removeItem('token')
        setIsLoggedIn(false)
        setUserRole(null)
        setPatients([])
        setAppointments([])
    }

    // Patients state
    const [patients, setPatients] = useState([])
    const [patientsLoading, setPatientsLoading] = useState(false)
    const [patientsError, setPatientsError] = useState('')
    const [searchTerm, setSearchTerm] = useState('')

    const handleLoadPatients = async () => {
        setPatientsError('')
        setPatientsLoading(true)
        try {
            const data = await getPatients()
            setPatients(data)
        } catch (err) {
            setPatientsError(err.status === 403 ? 'Access denied' : `Failed to load: ${err.message}`)
        } finally {
            setPatientsLoading(false)
        }
    }

    const handleDeletePatient = async (id, name) => {
        if (!confirm(`Delete patient "${name}"?`)) return
        try {
            await deletePatient(id)
            setPatients(patients.filter(p => p.id !== id))
        } catch (err) {
            alert(err.status === 403 ? 'Access denied (ADMIN/DOCTOR only)' : `Delete failed: ${err.message}`)
        }
    }

    const filteredPatients = patients.filter(p =>
        p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.email.toLowerCase().includes(searchTerm.toLowerCase())
    )

    // Create patient state
    const [newPatient, setNewPatient] = useState({ name: '', email: '', address: '', dateOfBirth: '', registeredDate: '' })
    const [createLoading, setCreateLoading] = useState(false)
    const [createError, setCreateError] = useState('')
    const [createSuccess, setCreateSuccess] = useState(false)

    const handleCreatePatient = async (e) => {
        e.preventDefault()
        setCreateError('')
        setCreateSuccess(false)
        setCreateLoading(true)
        try {
            await createPatient(newPatient)
            setCreateSuccess(true)
            setNewPatient({ name: '', email: '', address: '', dateOfBirth: '', registeredDate: '' })
            await handleLoadPatients()
        } catch (err) {
            setCreateError(err.status === 403 ? 'Access denied (ADMIN/DOCTOR only)' : `Failed: ${err.message}`)
        } finally {
            setCreateLoading(false)
        }
    }

    // Appointments state
    const [selectedPatientId, setSelectedPatientId] = useState('')
    const [appointments, setAppointments] = useState([])
    const [appointmentsLoading, setAppointmentsLoading] = useState(false)
    const [newAppointment, setNewAppointment] = useState({ doctorName: '', appointmentTime: '', notes: '' })
    const [appointmentError, setAppointmentError] = useState('')

    const handleLoadAppointments = async () => {
        if (!selectedPatientId) return
        setAppointmentError('')
        setAppointmentsLoading(true)
        try {
            const data = await getPatientAppointments(selectedPatientId)
            setAppointments(data)
        } catch (err) {
            setAppointmentError(`Failed to load: ${err.message}`)
        } finally {
            setAppointmentsLoading(false)
        }
    }

    const handleCreateAppointment = async (e) => {
        e.preventDefault()
        if (!selectedPatientId) {
            setAppointmentError('Select a patient first')
            return
        }
        setAppointmentError('')
        try {
            await createAppointment({
                patientId: selectedPatientId,
                doctorName: newAppointment.doctorName,
                appointmentTime: newAppointment.appointmentTime,
                notes: newAppointment.notes
            })
            setNewAppointment({ doctorName: '', appointmentTime: '', notes: '' })
            await handleLoadAppointments()
        } catch (err) {
            setAppointmentError(err.status === 403 ? 'Access denied' : `Failed: ${err.message}`)
        }
    }

    const roleStyle = userRole && ROLE_COLORS[userRole] ? {
        ...styles.roleBadge,
        background: ROLE_COLORS[userRole].bg,
        color: ROLE_COLORS[userRole].color
    } : styles.roleBadge

    return (
        <div style={styles.app}>
            <header style={styles.header}>
                <h1>🏥 VitalEdge</h1>
                <p>Patient Management System</p>
                {isLoggedIn && userRole && (
                    <span style={roleStyle}>{userRole}</span>
                )}
                <p style={{ fontSize: '0.75rem', color: '#a0aec0', marginTop: '0.5rem' }}>
                    API: {API_BASE_URL || '(via proxy)'}
                </p>
            </header>

            {/* Login Section */}
            <section style={styles.section}>
                <h2 style={styles.sectionTitle}>🔐 Login</h2>
                {isLoggedIn ? (
                    <div>
                        <p style={{ color: '#38a169', fontWeight: 'bold', marginBottom: '1rem' }}>✅ Logged in as {userRole}</p>
                        <button style={{ ...styles.button, background: '#e53e3e' }} onClick={handleLogout}>
                            Logout
                        </button>
                    </div>
                ) : (
                    <form style={styles.form} onSubmit={handleLogin}>
                        <input style={styles.input} type="email" placeholder="Email" value={email}
                            onChange={(e) => setEmail(e.target.value)} required />
                        <input style={styles.input} type="password" placeholder="Password" value={password}
                            onChange={(e) => setPassword(e.target.value)} required />
                        {loginError && <p style={{ color: '#e53e3e', margin: 0 }}>❌ {loginError}</p>}
                        <button style={styles.button} type="submit" disabled={isLoading}>
                            {isLoading ? 'Logging in...' : 'Login'}
                        </button>
                    </form>
                )}
            </section>

            {isLoggedIn && (
                <>
                    {/* Create Patient Section */}
                    <section style={styles.section}>
                        <h2 style={styles.sectionTitle}>➕ Create Patient</h2>
                        <form style={styles.form} onSubmit={handleCreatePatient}>
                            <div style={styles.formRow}>
                                <input style={styles.input} type="text" placeholder="Name" value={newPatient.name}
                                    onChange={(e) => setNewPatient({ ...newPatient, name: e.target.value })} required />
                                <input style={styles.input} type="email" placeholder="Email" value={newPatient.email}
                                    onChange={(e) => setNewPatient({ ...newPatient, email: e.target.value })} required />
                            </div>
                            <input style={styles.input} type="text" placeholder="Address" value={newPatient.address}
                                onChange={(e) => setNewPatient({ ...newPatient, address: e.target.value })} required />
                            <div style={styles.formRow}>
                                <input style={styles.input} type="date" placeholder="DOB" value={newPatient.dateOfBirth}
                                    onChange={(e) => setNewPatient({ ...newPatient, dateOfBirth: e.target.value })} required />
                                <input style={styles.input} type="date" value={newPatient.registeredDate}
                                    onChange={(e) => setNewPatient({ ...newPatient, registeredDate: e.target.value })} required />
                            </div>
                            {createError && <p style={{ color: '#e53e3e', margin: 0 }}>❌ {createError}</p>}
                            {createSuccess && <p style={{ color: '#38a169', margin: 0 }}>✅ Created!</p>}
                            <button style={{ ...styles.button, background: '#38a169' }} type="submit" disabled={createLoading}>
                                {createLoading ? 'Creating...' : 'Create Patient'}
                            </button>
                        </form>
                    </section>

                    {/* Patients Section */}
                    <section style={styles.section}>
                        <h2 style={styles.sectionTitle}>👥 Patients</h2>
                        <div style={{ marginBottom: '1rem', display: 'flex', gap: '0.5rem' }}>
                            <input style={{ ...styles.input, flex: 1 }} type="text" placeholder="🔍 Search patients..."
                                value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
                            <button style={styles.button} onClick={handleLoadPatients} disabled={patientsLoading}>
                                {patientsLoading ? '...' : 'Load'}
                            </button>
                        </div>
                        <table style={styles.table}>
                            <thead>
                                <tr>
                                    <th style={styles.th}>Name</th>
                                    <th style={styles.th}>Email</th>
                                    <th style={styles.th}>DOB</th>
                                    <th style={styles.th}>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredPatients.length === 0 ? (
                                    <tr>
                                        <td style={styles.td} colSpan="4">
                                            <p style={styles.placeholder}>
                                                {patientsLoading ? 'Loading...' : 'No patients. Click Load.'}
                                            </p>
                                        </td>
                                    </tr>
                                ) : (
                                    filteredPatients.map(patient => (
                                        <tr key={patient.id}>
                                            <td style={styles.td}>{patient.name}</td>
                                            <td style={styles.td}>{patient.email}</td>
                                            <td style={styles.td}>{patient.dateOfBirth}</td>
                                            <td style={styles.td}>
                                                <button style={{ ...styles.smallBtn, background: '#e53e3e', color: 'white' }}
                                                    onClick={() => handleDeletePatient(patient.id, patient.name)}>
                                                    Delete
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                        {patientsError && <p style={{ color: '#e53e3e', marginTop: '0.5rem' }}>❌ {patientsError}</p>}
                    </section>

                    {/* Appointments Section */}
                    <section style={styles.section}>
                        <h2 style={styles.sectionTitle}>📅 Appointments</h2>
                        <div style={{ marginBottom: '1rem' }}>
                            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>Select Patient:</label>
                            <div style={{ display: 'flex', gap: '0.5rem' }}>
                                <select style={{ ...styles.input, flex: 1 }} value={selectedPatientId}
                                    onChange={(e) => setSelectedPatientId(e.target.value)}>
                                    <option value="">-- Select Patient --</option>
                                    {patients.map(p => (
                                        <option key={p.id} value={p.id}>{p.name}</option>
                                    ))}
                                </select>
                                <button style={styles.button} onClick={handleLoadAppointments} disabled={!selectedPatientId || appointmentsLoading}>
                                    {appointmentsLoading ? '...' : 'View'}
                                </button>
                            </div>
                        </div>

                        {selectedPatientId && (
                            <>
                                <h4 style={{ margin: '1rem 0 0.5rem' }}>Appointments:</h4>
                                <table style={styles.table}>
                                    <thead>
                                        <tr>
                                            <th style={styles.th}>Doctor</th>
                                            <th style={styles.th}>Time</th>
                                            <th style={styles.th}>Status</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {appointments.length === 0 ? (
                                            <tr><td style={styles.td} colSpan="3"><p style={styles.placeholder}>No appointments</p></td></tr>
                                        ) : (
                                            appointments.map(apt => (
                                                <tr key={apt.id}>
                                                    <td style={styles.td}>{apt.doctorName}</td>
                                                    <td style={styles.td}>{apt.appointmentTime}</td>
                                                    <td style={styles.td}>{apt.status}</td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>

                                <h4 style={{ margin: '1.5rem 0 0.5rem' }}>Create Appointment:</h4>
                                <form style={styles.form} onSubmit={handleCreateAppointment}>
                                    <div style={styles.formRow}>
                                        <input style={styles.input} type="text" placeholder="Doctor Name"
                                            value={newAppointment.doctorName}
                                            onChange={(e) => setNewAppointment({ ...newAppointment, doctorName: e.target.value })} required />
                                        <input style={styles.input} type="datetime-local"
                                            value={newAppointment.appointmentTime}
                                            onChange={(e) => setNewAppointment({ ...newAppointment, appointmentTime: e.target.value })} required />
                                    </div>
                                    <input style={styles.input} type="text" placeholder="Notes (optional)"
                                        value={newAppointment.notes}
                                        onChange={(e) => setNewAppointment({ ...newAppointment, notes: e.target.value })} />
                                    <button style={{ ...styles.button, background: '#805ad5' }} type="submit">
                                        Create Appointment
                                    </button>
                                </form>
                            </>
                        )}
                        {appointmentError && <p style={{ color: '#e53e3e', marginTop: '0.5rem' }}>❌ {appointmentError}</p>}
                    </section>
                </>
            )}
        </div>
    )
}

export default App
