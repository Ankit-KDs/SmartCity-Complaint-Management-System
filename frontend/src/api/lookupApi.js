import axiosInstance from './axiosInstance';

export const lookupApi = {
  getStates: () => axiosInstance.get('/states').then((res) => res.data),
  getDepartments: () => axiosInstance.get('/departments').then((res) => res.data),
  getCategories: () => axiosInstance.get('/categories').then((res) => res.data),
  getOfficers: (params) => axiosInstance.get('/officers', { params }).then((res) => res.data),
};
