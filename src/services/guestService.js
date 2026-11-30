import api from './api'

export const getGuests = () => api.get("/Guests");

export const createGuests = (guestData) => api.post("/Guests", guestData);

export const getGuestsById = (id) => api.get(`Guests/${id}`);

export const getGuestsByUserId = (userId) => api.get(`Guests/by-user/${userId}`);

export const updateGuestsById = (id, guestData) => api.put(`Guests/${id}`, guestData);

export const deleteGuestById = (id) => api.delete(`Guests/${id}`);
