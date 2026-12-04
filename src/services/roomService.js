import api from './api';
 
export const getPaginatedRooms = async (pageNumber = 1, pageSize = 10) => {
  const response = await api.get("/Room", {
    params: { pageNumber, pageSize }
  });
  return response.data;
};

export const createRoom = (roomData) => api.post("Room", roomData);
export const getRoomById = (id) => api.get(`Room/${id}`);
export const updateRoomById = (id, roomData) => api.put(`Room/${id}`, roomData);
export const deleteRoomById = (id) => api.delete(`Room/${id}`);


// RoomType Services

export const getRoomType = () => api.get("RoomTypes")
export const createRoomType = (roomTypeData) => api.post(`RoomTypes`, roomTypeData);
export const getRoomTypeById = (id) => api.get(`RoomTypes/${id}`)
export const updateRoomTypeById = (id, roomTypeData) => api.put(`RoomTypes/${id}`, roomTypeData);
export const deleteRoomTypeById = (id) => api.delete(`RoomTypes/${id}`);

