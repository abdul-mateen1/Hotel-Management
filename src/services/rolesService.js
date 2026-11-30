import api from './api';

// Get requests
export const getRoles = () => api.get('Roles');
export const getRolesById = (id) => api.get(`Roles/${id}`);

// Post requests
export const createRoles = (roleData) => api.post('Roles', roleData);

// Put requests
export const updateRoles = (id, roleData) => api.put(`Roles/${id}`, roleData);

//Delete requests
export const deleteRoles = (id) => api.delete(`Roles/${id}`);