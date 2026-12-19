import axiosInstance from './axiosInstance';

export const authApi = {
  register: (data) => axiosInstance.post('/auth/register', data).then((res) => res.data),
  login: (data) => axiosInstance.post('/auth/login', data).then((res) => res.data),
  me: () => axiosInstance.get('/auth/me').then((res) => res.data),
};
