import api from './api'

// Get Requests
export const getAvailableRooms = () => api.get("Reservations/available-rooms");

export const getAvailableDatesForARoom = (roomId) => api.get(`Reservations/rooms/${roomId}/available-dates`);

export const getReservationsById = (id) => api.get(`Reservations/${id}`);

export const getReservationsByResevationNumber = (reservationNumber) => api.get(`Reservations/number/${reservationNumber}`);

export const getREservationsByGuestId = (guestId) => api.get(`Reservations/guest/${guestId}`);

export const getPaginatedReservations = async(page=1, pageSize=10) => {
    const response = await api.get("Reservations", {
        params:{page,pageSize}
    });
    return response.data;
}
// Post request
export const createReservationsQuote = (data) => api.post(`Reservations/quote`, data);

export const createReservations = (data) => api.post(`Reservations`, data);

// Put/Patch requests 
export const updateReservationsById = (id) => api.put(`Reservations/${id}`, reservationsData);

export const updateReservationsByStatusId = (id, statusId) => api.put(`Reservations/${id}/status`, statusId);

// Delete requests   
export const deleteReservationsById = (id) => api.delete(`Reservations/${id}`);
