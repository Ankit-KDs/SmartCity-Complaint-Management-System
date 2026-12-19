import axiosInstance from './axiosInstance';

export const adminApi = {
  createDepartment: (data) => axiosInstance.post('/admin/departments', data).then((res) => res.data),
  updateDepartment: (id, data) => axiosInstance.put(`/admin/departments/${id}`, data).then((res) => res.data),
  deleteDepartment: (id) => axiosInstance.delete(`/admin/departments/${id}`),
  createCategory: (data) => axiosInstance.post('/admin/categories', data).then((res) => res.data),
  updateCategory: (id, data) => axiosInstance.put(`/admin/categories/${id}`, data).then((res) => res.data),
  deleteCategory: (id) => axiosInstance.delete(`/admin/categories/${id}`),
  createUser: (data) => axiosInstance.post('/admin/users', data).then((res) => res.data),
  getUsers: (params) => axiosInstance.get('/admin/users', { params }).then((res) => res.data),
  updateUserEnabled: (id, data) => axiosInstance.put(`/admin/users/${id}/enabled`, data).then((res) => res.data),
  runEscalation: () => axiosInstance.post('/admin/escalation/run').then((res) => res.data),
};
