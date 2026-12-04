import PaginatedTable from '@/components/common/PaginatedCrudTable';
import {getPaginatedRooms } from '@/services/roomService';


export default function PaginatedRooms() {
  
  const columns = [
    {
      key: "roomId",
      label: "ID",
      className: "font-semibold text-gray-700",
      render: (room) => `#${room.roomId}`,
    },
    {
      key: "roomNumber",
      label: "Room #",
      className: "font-medium text-gray-900",
    },
    {
      key: "roomType",
      label: "Type",
      className: "text-gray-700 capitalize",
      render:(room) => `${room.roomTypeName}`
    },
    {
      key: "pricePerNight",
      label: "Price / Night",
      className: "text-gray-800",
      render: (room) => `$${room.pricePerNight}`,
    },
  ];

  return (
    <PaginatedTable
      entityName="Room"
      entityLabel="rooms"
      idField="roomId"
      fetchPage={({pageNumber, pageSize}) => 
        getPaginatedRooms(pageNumber, pageSize)
    }
      columns={columns}
    />
  );
}