// import React, { useState, useEffect, useCallback } from "react";

// const PaginationBar = ({
//   position,
//   pageNumber,
//   pageSize,
//   totalRecords,
//   totalPages,
//   loading,
//   onPageChange,
//   entityLabel = "records",
// }) => {
//   const startRecord = totalRecords === 0 ? 0 : (pageNumber - 1) * pageSize + 1;
//   const endRecord = Math.min(pageNumber * pageSize, totalRecords);

//   const getPageNumbers = () => {
//     const pages = [];
//     const maxVisible = 5;
//     let start = Math.max(1, pageNumber - Math.floor(maxVisible / 2));
//     let end = Math.min(totalPages, start + maxVisible - 1);

//     if (end - start + 1 < maxVisible) {
//       start = Math.max(1, end - maxVisible + 1);
//     }

//     for (let i = start; i <= end; i++) {
//       pages.push(i);
//     }
//     return pages;
//   };

//   return (
//     <div
//       className={`flex flex-col sm:flex-row items-center justify-between gap-3 bg-gray-100 px-4 py-3 border-gray-200 ${
//         position === "top" ? "rounded-t-xl border-b" : "rounded-b-xl border-t"
//       }`}
//     >
//       <div className="text-sm text-gray-600">
//         Showing <span className="font-semibold text-gray-900">{startRecord}</span>{" "}
//         to <span className="font-semibold text-gray-900">{endRecord}</span> of{" "}
//         <span className="font-semibold text-orange-500">{totalRecords}</span>{" "}
//         {entityLabel}
//       </div>

//       <div className="flex items-center gap-1 flex-wrap justify-center">
//         <button
//           type="button"
//           onClick={() => onPageChange(1)}
//           disabled={pageNumber === 1 || loading}
//           className="px-2.5 py-1.5 text-xs font-medium rounded-md border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
//         >
//           First
//         </button>

//         <button
//           type="button"
//           onClick={() => onPageChange(Math.max(1, pageNumber - 1))}
//           disabled={pageNumber === 1 || loading}
//           className="px-3 py-1.5 text-xs font-medium rounded-md border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
//         >
//           Prev
//         </button>

//         {getPageNumbers().map((pageNum) => (
//           <button
//             type="button"
//             key={pageNum}
//             onClick={() => onPageChange(pageNum)}
//             disabled={loading}
//             className={`min-w-[34px] px-2.5 py-1.5 text-xs font-semibold rounded-md border transition ${
//               pageNumber === pageNum
//                 ? "bg-orange-500 text-white border-orange-500 shadow-sm"
//                 : "bg-white text-gray-700 border-gray-300 hover:bg-gray-100"
//             }`}
//           >
//             {pageNum}
//           </button>
//         ))}

//         <button
//           type="button"
//           onClick={() => onPageChange(Math.min(totalPages, pageNumber + 1))}
//           disabled={pageNumber === totalPages || loading}
//           className="px-3 py-1.5 text-xs font-medium rounded-md border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
//         >
//           Next
//         </button>

//         <button
//           type="button"
//           onClick={() => onPageChange(totalPages)}
//           disabled={pageNumber === totalPages || loading}
//           className="px-2.5 py-1.5 text-xs font-medium rounded-md border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
//         >
//           Last
//         </button>
//       </div>
//     </div>
//   );
// };

// /**
//  * @param {Object} props
//  * @param {string} props.entityName - Singular name for modals (e.g., "User", "Room")
//  * @param {string} props.entityLabel - Plural label for counter (e.g., "users", "rooms")
//  * @param {string} props.idField - Primary key property name on items (default: "id")
//  * @param {Function} props.fetchPage - async ({ pageNumber, pageSize, search }) => response
//  * @param {Function} [props.onUpdate] - async (id, formValues) => response
//  * @param {Function} [props.onDelete] - async (id, item) => response
//  * @param {Array} props.columns - [{ key, label, align?, render?: (item) => ReactNode }]
//  * @param {Array} [props.editFields] - [{ name, label, type: 'text'|'email'|'number'|'select', required?, options?: [{ label, value }], cast?: 'number'|'boolean' }]
//  * @param {Function} [props.mapItemToEditForm] - (item) => initialFormObject
//  * @param {Function} [props.mapFormToUpdatePayload] - (form, item) => apiPayloadObject
//  * @param {Function} [props.getDeleteLabel] - (item) => string
//  * @param {Function} [props.renderExtraActions] - (item) => ReactNode
//  * @param {string} [props.searchPlaceholder]
//  * @param {boolean} [props.enableSearch] - Set true once backend supports search query param
//  * @param {number[]} [props.pageSizeOptions]
//  */
// export default function Reservations({
//   entityName = "Item",
//   entityLabel = "items",
//   idField = "id",
//   fetchPage,
//   onUpdate,
//   onDelete,
//   columns = [],
//   editFields = [],
//   mapItemToEditForm,
//   mapFormToUpdatePayload,
//   getDeleteLabel,
//   renderExtraActions,
//   searchPlaceholder = "Search...",
//   enableSearch = false,
//   pageSizeOptions = [5, 10, 20, 50],
// }) {
//   const [items, setItems] = useState([]);
//   const [totalRecords, setTotalRecords] = useState(0);
//   const [totalPages, setTotalPages] = useState(1);
//   const [loading, setLoading] = useState(false);
//   const [error, setError] = useState(null);

//   const [pageNumber, setPageNumber] = useState(1);
//   const [pageSize, setPageSize] = useState(pageSizeOptions[1] ?? 10);
//   const [searchInput, setSearchInput] = useState("");
//   const [debouncedSearch, setDebouncedSearch] = useState("");

//   const [editingItem, setEditingItem] = useState(null);
//   const [editForm, setEditForm] = useState({});
//   const [deletingItem, setDeletingItem] = useState(null);
//   const [actionLoading, setActionLoading] = useState(false);

//   useEffect(() => {
//     if (!enableSearch) return;
//     const timer = setTimeout(() => {
//       setDebouncedSearch(searchInput.trim());
//       setPageNumber(1);
//     }, 400);
//     return () => clearTimeout(timer);
//   }, [searchInput, enableSearch]);

//   const loadData = useCallback(async () => {
//     setLoading(true);
//     setError(null);
//     try {
//       const res = await fetchPage({
//         pageNumber,
//         pageSize,
//         search: enableSearch ? debouncedSearch : undefined,
//       });

//       const payload = Array.isArray(res?.data) ? res : res?.data || res;
//       setItems(Array.isArray(payload?.data) ? payload.data : []);
//       setTotalRecords(payload?.totalRecords ?? 0);
//       setTotalPages(payload?.totalPages ?? 1);
//     } catch (err) {
//       console.error(`Failed to fetch ${entityLabel}:`, err);
//       setItems([]);
//       setError(
//         err?.response?.data?.message ||
//           `Failed to load ${entityLabel} from the server.`
//       );
//     } finally {
//       setLoading(false);
//     }
//   }, [fetchPage, pageNumber, pageSize, debouncedSearch, enableSearch, entityLabel]);

//   useEffect(() => {
//     loadData();
//   }, [loadData]);

//   const openEditModal = (item) => {
//     setEditingItem(item);
//     if (mapItemToEditForm) {
//       setEditForm(mapItemToEditForm(item));
//     } else {
//       const initial = {};
//       editFields.forEach((field) => {
//         const raw = item[field.name];
//         if (field.cast === "boolean") {
//           initial[field.name] = String(Boolean(raw));
//         } else {
//           initial[field.name] = raw ?? "";
//         }
//       });
//       setEditForm(initial);
//     }
//   };

//   const handleFieldChange = (field, rawValue) => {
//     let value = rawValue;
//     if (field.cast === "number") {
//       value = rawValue === "" ? "" : Number(rawValue);
//     }
//     setEditForm((prev) => ({ ...prev, [field.name]: value }));
//   };

//   const handleUpdateSubmit = async (e) => {
//     e.preventDefault();
//     if (!editingItem || !onUpdate) return;

//     const id = editingItem[idField];
//     const normalizedForm = { ...editForm };
//     editFields.forEach((field) => {
//       if (field.cast === "boolean") {
//         normalizedForm[field.name] = normalizedForm[field.name] === "true";
//       } else if (field.cast === "number" && normalizedForm[field.name] !== "") {
//         normalizedForm[field.name] = Number(normalizedForm[field.name]);
//       }
//     });

//     const payload = mapFormToUpdatePayload
//       ? mapFormToUpdatePayload(normalizedForm, editingItem)
//       : { [idField]: id, ...normalizedForm };

//     setActionLoading(true);
//     try {
//       await onUpdate(id, payload);
//       setEditingItem(null);
//       loadData();
//     } catch (err) {
//       alert(err?.response?.data?.message || `Failed to update ${entityName.toLowerCase()}.`);
//     } finally {
//       setActionLoading(false);
//     }
//   };

//   const handleDeleteConfirm = async () => {
//     if (!deletingItem || !onDelete) return;

//     const id = deletingItem[idField];
//     setActionLoading(true);
//     try {
//       await onDelete(id, deletingItem);
//       setDeletingItem(null);

//       if (items.length === 1 && pageNumber > 1) {
//         setPageNumber((prev) => prev - 1);
//       } else {
//         loadData();
//       }
//     } catch (err) {
//       alert(err?.response?.data?.message || `Failed to delete ${entityName.toLowerCase()}.`);
//     } finally {
//       setActionLoading(false);
//     }
//   };

//   const hasActions = Boolean(onUpdate || onDelete || renderExtraActions);
//   const totalColumns = columns.length + (hasActions ? 1 : 0);

//   return (
//     <div className="w-full bg-gray-50 min-h-full p-4 sm:p-6 text-gray-800">
//       {/* Top Controls: Search + Page Size + Refresh */}
//       <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm mb-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
//         {enableSearch ? (
//           <div className="relative flex-1 max-w-md">
//             <input
//               type="text"
//               value={searchInput}
//               onChange={(e) => setSearchInput(e.target.value)}
//               placeholder={searchPlaceholder}
//               className="w-full pl-10 pr-9 py-2 text-sm bg-gray-50 border border-gray-300 rounded-lg text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500 transition"
//             />
//             <svg
//               className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2"
//               fill="none"
//               stroke="currentColor"
//               viewBox="0 0 24 24"
//             >
//               <path
//                 strokeLinecap="round"
//                 strokeLinejoin="round"
//                 strokeWidth={2}
//                 d="M21 21l-4.35-4.35m0 0A7.5 7.5 0 103.5 10.5a7.5 7.5 0 0013.15 6.15z"
//               />
//             </svg>
//             {searchInput && (
//               <button
//                 type="button"
//                 onClick={() => setSearchInput("")}
//                 className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-xs"
//               >
//                 ✕
//               </button>
//             )}
//           </div>
//         ) : (
//           <div className="text-sm font-semibold text-gray-700 capitalize">
//             {entityLabel} Management
//           </div>
//         )}

//         <div className="flex items-center justify-between sm:justify-end gap-3">
//           <div className="flex items-center gap-2 text-sm text-gray-600">
//             <label htmlFor="pageSizeSelect" className="whitespace-nowrap">
//               Rows per page:
//             </label>
//             <select
//               id="pageSizeSelect"
//               value={pageSize}
//               onChange={(e) => {
//                 setPageSize(Number(e.target.value));
//                 setPageNumber(1);
//               }}
//               className="bg-gray-50 border border-gray-300 text-gray-800 text-sm rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-orange-500"
//             >
//               {pageSizeOptions.map((size) => (
//                 <option key={size} value={size}>
//                   {size}
//                 </option>
//               ))}
//             </select>
//           </div>

//           <button
//             type="button"
//             onClick={loadData}
//             disabled={loading}
//             className="px-3.5 py-2 text-xs font-medium rounded-lg bg-orange-500 text-white hover:bg-orange-600 transition disabled:opacity-50"
//           >
//             {loading ? "Loading..." : "Refresh"}
//           </button>
//         </div>
//       </div>

//       {/* Error Banner */}
//       {error && (
//         <div className="mb-4 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-center justify-between">
//           <span>{error}</span>
//           <button
//             type="button"
//             onClick={loadData}
//             className="text-xs font-semibold underline hover:text-red-900"
//           >
//             Retry
//           </button>
//         </div>
//       )}

//       {/* Table + Top/Bottom Pagination */}
//       <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
//         <PaginationBar
//           position="top"
//           pageNumber={pageNumber}
//           pageSize={pageSize}
//           totalRecords={totalRecords}
//           totalPages={totalPages}
//           loading={loading}
//           onPageChange={setPageNumber}
//           entityLabel={entityLabel}
//         />

//         <div className="overflow-x-auto">
//           <table className="w-full text-left border-collapse">
//             <thead>
//               <tr className="bg-orange-500 text-white text-xs uppercase tracking-wider">
//                 {columns.map((col) => (
//                   <th
//                     key={col.key}
//                     className={`py-3.5 px-4 font-semibold ${
//                       col.align === "right" ? "text-right" : ""
//                     }`}
//                   >
//                     {col.label}
//                   </th>
//                 ))}
//                 {hasActions && (
//                   <th className="py-3.5 px-4 font-semibold text-right">
//                     Actions
//                   </th>
//                 )}
//               </tr>
//             </thead>

//             <tbody className="divide-y divide-gray-200 text-sm">
//               {loading ? (
//                 Array.from({ length: pageSize }).map((_, rowIdx) => (
//                   <tr key={rowIdx} className="animate-pulse bg-white">
//                     {columns.map((col) => (
//                       <td key={col.key} className="py-4 px-4">
//                         <div className="h-4 w-24 bg-gray-200 rounded" />
//                       </td>
//                     ))}
//                     {hasActions && (
//                       <td className="py-4 px-4 text-right">
//                         <div className="h-7 w-24 bg-gray-200 rounded ml-auto" />
//                       </td>
//                     )}
//                   </tr>
//                 ))
//               ) : !Array.isArray(items) || items.length === 0 ? (
//                 <tr>
//                   <td
//                     colSpan={totalColumns}
//                     className="py-10 px-4 text-center text-gray-500"
//                   >
//                     No {entityLabel} found matching your criteria.
//                   </td>
//                 </tr>
//               ) : (
//                 items.map((item, idx) => (
//                   <tr
//                     key={item[idField] ?? idx}
//                     className="hover:bg-gray-50 transition-colors"
//                   >
//                     {columns.map((col) => (
//                       <td
//                         key={col.key}
//                         className={`py-3.5 px-4 whitespace-nowrap ${
//                           col.align === "right" ? "text-right" : ""
//                         } ${col.className || ""}`}
//                       >
//                         {col.render ? col.render(item) : item[col.key]}
//                       </td>
//                     ))}

//                     {hasActions && (
//                       <td className="py-3.5 px-4 text-right whitespace-nowrap">
//                         <div className="inline-flex items-center gap-2">
//                           {onUpdate && (
//                             <button
//                               type="button"
//                               onClick={() => openEditModal(item)}
//                               className="px-3 py-1.5 text-xs font-medium rounded-md bg-orange-500 text-white hover:bg-orange-600 transition shadow-sm"
//                             >
//                               Update
//                             </button>
//                           )}
//                           {onDelete && (
//                             <button
//                               type="button"
//                               onClick={() => setDeletingItem(item)}
//                               className="px-3 py-1.5 text-xs font-medium rounded-md bg-gray-100 text-red-700 border border-gray-300 hover:bg-red-600 hover:text-white hover:border-red-600 transition"
//                             >
//                               Delete
//                             </button>
//                           )}
//                           {renderExtraActions && renderExtraActions(item)}
//                         </div>
//                       </td>
//                     )}
//                   </tr>
//                 ))
//               )}
//             </tbody>
//           </table>
//         </div>

//         <PaginationBar
//           position="bottom"
//           pageNumber={pageNumber}
//           pageSize={pageSize}
//           totalRecords={totalRecords}
//           totalPages={totalPages}
//           loading={loading}
//           onPageChange={setPageNumber}
//           entityLabel={entityLabel}
//         />
//       </div>

//       {/* Update Modal */}
//       {editingItem && (
//         <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 p-4">
//           <div className="bg-white rounded-xl max-w-md w-full border border-gray-200 shadow-xl overflow-hidden">
//             <div className="bg-orange-500 px-5 py-4 flex items-center justify-between text-white">
//               <h3 className="font-semibold text-base">
//                 Update {entityName} #{editingItem[idField]}
//               </h3>
//               <button
//                 type="button"
//                 onClick={() => setEditingItem(null)}
//                 className="text-gray-200 hover:text-white"
//               >
//                 ✕
//               </button>
//             </div>

//             <form onSubmit={handleUpdateSubmit} className="p-5 space-y-4">
//               {editFields.map((field) => (
//                 <div key={field.name}>
//                   <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">
//                     {field.label}
//                   </label>

//                   {field.type === "select" ? (
//                     <select
//                       required={field.required}
//                       value={editForm[field.name] ?? ""}
//                       onChange={(e) => handleFieldChange(field, e.target.value)}
//                       className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
//                     >
//                       {field.placeholder && (
//                         <option value="">{field.placeholder}</option>
//                       )}
//                       {(field.options || []).map((opt) => (
//                         <option key={opt.value} value={opt.value}>
//                           {opt.label}
//                         </option>
//                       ))}
//                     </select>
//                   ) : (
//                     <input
//                       type={field.type || "text"}
//                       required={field.required}
//                       value={editForm[field.name] ?? ""}
//                       onChange={(e) => handleFieldChange(field, e.target.value)}
//                       className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
//                     />
//                   )}
//                 </div>
//               ))}

//               <div className="flex justify-end gap-2 pt-3 border-t border-gray-200">
//                 <button
//                   type="button"
//                   onClick={() => setEditingItem(null)}
//                   className="px-4 py-2 text-xs font-medium rounded-lg border border-gray-300 bg-gray-100 text-gray-700 hover:bg-gray-200"
//                 >
//                   Cancel
//                 </button>
//                 <button
//                   type="submit"
//                   disabled={actionLoading}
//                   className="px-4 py-2 text-xs font-medium rounded-lg bg-orange-500 text-white hover:bg-orange-600 disabled:opacity-50"
//                 >
//                   {actionLoading ? "Saving..." : "Save Changes"}
//                 </button>
//               </div>
//             </form>
//           </div>
//         </div>
//       )}

//       {/* Delete Modal */}
//       {deletingItem && (
//         <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 p-4">
//           <div className="bg-white rounded-xl max-w-sm w-full border border-gray-200 shadow-xl p-5">
//             <h3 className="text-base font-bold text-gray-900">
//               Delete {entityName}
//             </h3>
//             <p className="text-sm text-gray-600 mt-2">
//               Are you sure you want to delete{" "}
//               <span className="font-semibold text-orange-500">
//                 {getDeleteLabel
//                   ? getDeleteLabel(deletingItem)
//                   : `#${deletingItem[idField]}`}
//               </span>
//               ?
//             </p>

//             <div className="flex justify-end gap-2 mt-5">
//               <button
//                 type="button"
//                 onClick={() => setDeletingItem(null)}
//                 className="px-4 py-2 text-xs font-medium rounded-lg border border-gray-300 bg-gray-100 text-gray-700 hover:bg-gray-200"
//               >
//                 Cancel
//               </button>
//               <button
//                 type="button"
//                 onClick={handleDeleteConfirm}
//                 disabled={actionLoading}
//                 className="px-4 py-2 text-xs font-medium rounded-lg bg-orange-500 text-white hover:bg-red-700 disabled:opacity-50"
//               >
//                 {actionLoading ? "Deleting..." : "Confirm Delete"}
//               </button>
//             </div>
//           </div>
//         </div>
//       )}
//     </div>
//   );
// }
import PaginatedTable from '@/components/common/PaginatedCrudTable';
import {getPaginatedReservations} from '@/services/reservationService';

export default function Reservations() {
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
            render: (room) => `${room.roomTypeName}`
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
            entityName="Reservation"
            entityLabel="reservations"
            idField="reservationId"
            fetchPage={({ pageNumber, pageSize }) =>
                getPaginatedReservations(pageNumber, pageSize)
            }
            columns={columns}
        />
    );
}