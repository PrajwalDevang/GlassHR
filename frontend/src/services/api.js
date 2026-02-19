import axios from 'axios';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

const getAuthHeader = () => {
  const token = localStorage.getItem('token');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

// Dashboard
export const getDashboardStats = async () => {
  const response = await axios.get(`${API_URL}/dashboard/stats`, { headers: getAuthHeader() });
  return response.data;
};

// Departments
export const getDepartments = async () => {
  const response = await axios.get(`${API_URL}/departments`, { headers: getAuthHeader() });
  return response.data;
};

export const createDepartment = async (data) => {
  const response = await axios.post(`${API_URL}/departments`, data, { headers: getAuthHeader() });
  return response.data;
};

// Designations
export const getDesignations = async () => {
  const response = await axios.get(`${API_URL}/designations`, { headers: getAuthHeader() });
  return response.data;
};

export const createDesignation = async (data) => {
  const response = await axios.post(`${API_URL}/designations`, data, { headers: getAuthHeader() });
  return response.data;
};

// Employees
export const getEmployees = async () => {
  const response = await axios.get(`${API_URL}/employees`, { headers: getAuthHeader() });
  return response.data;
};

export const createEmployee = async (data) => {
  const response = await axios.post(`${API_URL}/employees`, data, { headers: getAuthHeader() });
  return response.data;
};

// Attendance
export const punchIn = async (latitude, longitude) => {
  const response = await axios.post(`${API_URL}/attendance/punch-in`, { latitude, longitude }, { headers: getAuthHeader() });
  return response.data;
};

export const punchOut = async () => {
  const response = await axios.post(`${API_URL}/attendance/punch-out`, {}, { headers: getAuthHeader() });
  return response.data;
};

export const getAttendance = async () => {
  const response = await axios.get(`${API_URL}/attendance`, { headers: getAuthHeader() });
  return response.data;
};

export const getTodayAttendance = async () => {
  const response = await axios.get(`${API_URL}/attendance/today`, { headers: getAuthHeader() });
  return response.data;
};

// Leave
export const getLeaveTypes = async () => {
  const response = await axios.get(`${API_URL}/leave-types`, { headers: getAuthHeader() });
  return response.data;
};

export const getLeaveRequests = async () => {
  const response = await axios.get(`${API_URL}/leave-requests`, { headers: getAuthHeader() });
  return response.data;
};

export const createLeaveRequest = async (data) => {
  const response = await axios.post(`${API_URL}/leave-requests`, data, { headers: getAuthHeader() });
  return response.data;
};

export const approveLeaveRequest = async (requestId) => {
  const response = await axios.patch(`${API_URL}/leave-requests/${requestId}/approve`, {}, { headers: getAuthHeader() });
  return response.data;
};

export const rejectLeaveRequest = async (requestId) => {
  const response = await axios.patch(`${API_URL}/leave-requests/${requestId}/reject`, {}, { headers: getAuthHeader() });
  return response.data;
};

export const getLeaveBalances = async () => {
  const response = await axios.get(`${API_URL}/leave-balances`, { headers: getAuthHeader() });
  return response.data;
};

// Payroll
export const getSalaryStructures = async () => {
  const response = await axios.get(`${API_URL}/salary-structures`, { headers: getAuthHeader() });
  return response.data;
};

export const createSalaryStructure = async (data) => {
  const response = await axios.post(`${API_URL}/salary-structures`, data, { headers: getAuthHeader() });
  return response.data;
};

export const runPayroll = async (month, year) => {
  const response = await axios.post(`${API_URL}/payroll/run?month=${month}&year=${year}`, {}, { headers: getAuthHeader() });
  return response.data;
};

export const getPayrollRecords = async () => {
  const response = await axios.get(`${API_URL}/payroll/records`, { headers: getAuthHeader() });
  return response.data;
};

export const downloadPayslip = async (recordId) => {
  const response = await axios.get(`${API_URL}/payroll/payslip/${recordId}`, {
    headers: getAuthHeader(),
    responseType: 'blob'
  });
  return response.data;
};

// AI Chat
export const sendChatMessage = async (message) => {
  const response = await axios.post(`${API_URL}/chat`, { message }, { headers: getAuthHeader() });
  return response.data;
};

export const getChatHistory = async () => {
  const response = await axios.get(`${API_URL}/chat/history`, { headers: getAuthHeader() });
  return response.data;
};