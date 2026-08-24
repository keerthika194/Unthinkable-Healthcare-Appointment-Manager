import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth
export const register = (data) => api.post('/auth/register', data);
export const login = (data) => api.post('/auth/login', data);
export const getProfile = () => api.get('/auth/profile');

// Doctors
export const searchDoctors = (params) => api.get('/doctors', { params });
export const getDoctorProfile = (id) => api.get(`/doctors/${id}`);
export const getDoctorSlots = (id, date) => api.get(`/doctors/${id}/slots`, { params: { date } });

// Appointments
export const holdSlot = (data) => api.post('/appointments/hold', data);
export const confirmBooking = (data) => api.post('/appointments', data);
export const getMyAppointments = () => api.get('/appointments');
export const getAppointmentDetail = (id) => api.get(`/appointments/${id}`);
export const cancelAppointment = (id) => api.put(`/appointments/${id}/cancel`);

// Doctor
export const getDoctorAppointments = () => api.get('/doctor/appointments');
export const submitPostVisitNotes = (id, data) => api.post(`/appointments/${id}/notes`, data);
export const updateDoctorProfile = (data) => api.put('/doctor/profile', data);

// Admin
export const createDoctor = (data) => api.post('/admin/doctors', data);
export const getAdminDoctors = () => api.get('/admin/doctors');
export const updateDoctor = (id, data) => api.put(`/admin/doctors/${id}`, data);
export const addLeave = (doctorId, data) => api.post(`/admin/doctors/${doctorId}/leave`, data);
export const deleteLeave = (leaveId) => api.delete(`/admin/leave/${leaveId}`);
export const getAdminStats = () => api.get('/admin/stats');
export const getAllAppointments = () => api.get('/admin/appointments');

export default api;
