import axiosInstance from './axiosInstance';

export const dashboardApi = {
  getStats: (params) => axiosInstance.get('/dashboard/stats', { params }).then((res) => res.data),
  getOfficerPerformance: (params) =>
    axiosInstance.get('/dashboard/officer-performance', { params }).then((res) => res.data),
  getMySummary: () => axiosInstance.get('/dashboard/my-summary').then((res) => res.data),
};
