import axiosInstance from './axiosInstance';

function postComplaintFile(path, file) {
  const formData = new FormData();
  formData.append('file', file);
  return axiosInstance
    .post(path, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    .then((res) => res.data);
}

export const complaintApi = {
  createComplaint: (data) => axiosInstance.post('/complaints', data).then((res) => res.data),
  uploadImage: (id, file) => postComplaintFile(`/complaints/${id}/image`, file),
  uploadResolutionImage: (id, file) =>
    postComplaintFile(`/complaints/${id}/resolution-image`, file),
  getMyComplaints: (params) => axiosInstance.get('/complaints/my', { params }).then((res) => res.data),
  getOfficerComplaints: (params) => axiosInstance.get('/complaints/officer/my', { params }).then((res) => res.data),
  getAdminComplaints: (params) => axiosInstance.get('/complaints', { params }).then((res) => res.data),
  getEscalatedComplaints: (params) => axiosInstance.get('/complaints/escalated', { params }).then((res) => res.data),
  getComplaintById: (id) => axiosInstance.get(`/complaints/${id}`).then((res) => res.data),
  assignComplaint: (id, data) => axiosInstance.put(`/complaints/${id}/assign`, data).then((res) => res.data),
  updateStatus: (id, data) => axiosInstance.put(`/complaints/${id}/status`, data).then((res) => res.data),
  reopenComplaint: (id, data) => axiosInstance.put(`/complaints/${id}/reopen`, data).then((res) => res.data),
  submitFeedback: (id, data) => axiosInstance.post(`/complaints/${id}/feedback`, data).then((res) => res.data),
  trackByTrackingId: (trackingId) =>
    axiosInstance.get(`/complaints/track/${encodeURIComponent(trackingId)}`).then((res) => res.data),
};
