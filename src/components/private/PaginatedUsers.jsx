import React, { useState, useEffect, useCallback } from "react";
import { getPaginatedUsers, getUserById, updateUserById, deleteUserById } from '@/services/userService';
import {getRoles } from '@/services/rolesService';
// import { createProjectAssignment, getRoomType } from "@/services/roomService";

const ROLE_LABELS = {
  1: "User",
  2: "Developer",
  3: "QA",
  4: "Admin",
};

const PaginatedUsers = () => {
  // Server data states matching your Swagger JSON
  const [users, setUsers] = useState([]);
  const [totalRecords, setTotalRecords] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [roles, setRoles] = useState([]);

  // Query parameters matching C# [FromQuery] int pageNumber, int pageSize, string? search
  const [pageNumber, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [searchInput, setSearchInput] = useState("");
  // const [debouncedSearch, setDebouncedSearch] = useState("");

  // Modals for Update & Delete
  const [editingUser, setEditingUser] = useState(null);
  const [deletingUser, setDeletingUser] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);


  // const [assigningUserInProject, setAssigningUserInProject] = useState(null);

  // const [projectAssignment, setProjectAssignment] = useState(
  //   {
  //     projectId: '',
  //     userId: ''
  //   }
  // );
  const handleAssignClick = (user) => {
    console.log("Selected user:", user);

    // setAssigningUserInProject(user);


    // setProjectAssignment({
    //   projectId: '',
    //   userId: user.id
    // });
  };
  // const handleAssignSubmit = async (e) => {
  //   e.preventDefault();

  //   console.log("Payload:", projectAssignment);

  // try {
  //   setActionLoading(true);

  //   await createProjectAssignment({
  //     projectId: Number(projectAssignment.projectId),
  //     userId: Number(projectAssignment.userId)
  //   });

  //   setAssigningUserInProject(null);
  //   setProjectAssignment({ projectId: '', userId: '' });

  //   alert("User assigned successfully!");
  // } catch (error) {
  //   console.error("Assignment failed:", error.response?.data || error);
  // } finally {
  //   setActionLoading(false);
  // }
  // };
  // const [projectOptionsList, setProjecOtpionsList] = useState([]);
  // useEffect(() => {
  //   const fetchProjects = async () => {
  //     try {
  //       const response = await getAllProjects();
  //       setProjecOtpionsList(response.data);
  //     } catch (error) {
  //       console.error("Error fetching projects :", error);
  //     }
  //   }
  //   fetchProjects();
  // }, []);
  // Debounce search by 400ms
  // useEffect(() => {
  //   const timer = setTimeout(() => {
  //     setDebouncedSearch(searchInput);
  //     setPage(1);
  //   }, 400);
  //   return () => clearTimeout(timer);
  // }, [searchInput]);

  // Fetch Roles from the backend
  const fetchRoles = async () => {
    try{
      const response = await getRoles();
      setRoles(response.data);
    }catch(error){
      console.error("Failed to fetch the roles, ", error);
    }
  }

  useEffect(() => {
    fetchRoles(); 
  }, []);


  // Fetch paginated users from backend
  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getPaginatedUsers(pageNumber, pageSize); // an additional field is -> debouncedSearch

      // Safely handle whether getPaginatedUsers returns `response.data` or full Axios `response`
      const payload = Array.isArray(res?.data) ? res : res?.data || res;

      setUsers(Array.isArray(payload?.data) ? payload.data : []);
      setTotalRecords(payload?.totalRecords ?? 0);
      setTotalPages(payload?.totalPages ?? 1);
    } catch (err) {
      console.error("Failed to fetch users:", err);
      setUsers([]);
      setError(
        err.response?.data?.message || "Failed to load users from the server."
      );
    } finally {
      setLoading(false);
    }
  }, [pageNumber, pageSize]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  // Submit Update Modal
  const handleUpdateSubmit = async (e) => {
    e.preventDefault();
    if (!editingUser) return;

    setActionLoading(true);
    try {
      await updateUserById(editingUser.id, {
        id: editingUser.id,
        firstName: editingUser.firstName,
        lastName: editingUser.lastName,
        email: editingUser.email,
        roleId: Number(editingUser.roleId),
        accountType: editingUser.accountType
      });
      setEditingUser(null);
      fetchUsers();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to update user.");
    } finally {
      setActionLoading(false);
    }
  };

  // Confirm Delete Modal
  const handleDeleteConfirm = async () => {
    if (!deletingUser) return;

    setActionLoading(true);
    try {
      await deleteUserById(deletingUser.id);
      setDeletingUser(null);

      // Step back a pageNumber if we just deleted the last row on the current pageNumber
      if (users.length === 1 && pageNumber > 1) {
        setPage((prev) => prev - 1);
      } else {
        fetchUsers();
      }
    } catch (err) {
      alert(err.response?.data?.message || "Failed to delete user.");
    } finally {
      setActionLoading(false);
    }
  };

  // Calculate visible pageNumber numbers
  const getPageNumbers = () => {
    const pages = [];
    const maxVisible = 5;
    let start = Math.max(1, pageNumber - Math.floor(maxVisible / 2));
    let end = Math.min(totalPages, start + maxVisible - 1);

    if (end - start + 1 < maxVisible) {
      start = Math.max(1, end - maxVisible + 1);
    }

    for (let i = start; i <= end; i++) {
      pages.push(i);
    }
    return pages;
  };

  const startRecord = totalRecords === 0 ? 0 : (pageNumber - 1) * pageSize + 1;
  const endRecord = Math.min(pageNumber * pageSize, totalRecords);

  // Reusable Pagination Bar (Rendered at Top and Bottom of Table)
  const PaginationBar = ({ position }) => (
    <div
      className={`flex flex-col sm:flex-row items-center justify-between gap-3 bg-gray-100 px-4 py-3 border-gray-200 ${position === "top" ? "rounded-t-xl border-b" : "rounded-b-xl border-t"
        }`}
    >
      <div className="text-sm text-gray-600">
        Showing <span className="font-semibold text-gray-900">{startRecord}</span>{" "}
        to <span className="font-semibold text-gray-900">{endRecord}</span> of{" "}
        <span className="font-semibold text-orange-500">{totalRecords}</span>{" "}
        users
      </div>

      <div className="flex items-center gap-1 flex-wrap justify-center">
        <button
          onClick={() => setPage(1)}
          disabled={pageNumber === 1 || loading}
          className="px-2.5 py-1.5 text-xs font-medium rounded-md border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
        >
          First
        </button>

        <button
          onClick={() => setPage((p) => Math.max(1, p - 1))}
          disabled={pageNumber === 1 || loading}
          className="px-3 py-1.5 text-xs font-medium rounded-md border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
        >
          Prev
        </button>

        {getPageNumbers().map((pageNum) => (
          <button
            key={pageNum}
            onClick={() => setPage(pageNum)}
            disabled={loading}
            className={`min-w-[34px] px-2.5 py-1.5 text-xs font-semibold rounded-md border transition ${pageNumber === pageNum
              ? "bg-orange-500 text-white border-orange-500 shadow-sm"
              : "bg-white text-gray-700 border-gray-300 hover:bg-gray-100"
              }`}
          >
            {pageNum}
          </button>
        ))}

        <button
          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          disabled={pageNumber === totalPages || loading}
          className="px-3 py-1.5 text-xs font-medium rounded-md border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
        >
          Next
        </button>

        <button
          onClick={() => setPage(totalPages)}
          disabled={pageNumber === totalPages || loading}
          className="px-2.5 py-1.5 text-xs font-medium rounded-md border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
        >
          Last
        </button>
      </div>
    </div>
  );

  return (
    <div className="w-full bg-gray-50 min-h-full p-4 sm:p-6 text-gray-800">
      {/* 1. Search Bar & pageNumber Size Controls */}
      <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm mb-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by first name, last name, or email..."
            className="w-full pl-10 pr-9 py-2 text-sm bg-gray-50 border border-gray-300 rounded-lg text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500 transition"
          />
          <svg
            className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M21 21l-4.35-4.35m0 0A7.5 7.5 0 103.5 10.5a7.5 7.5 0 0013.15 6.15z"
            />
          </svg>
          {searchInput && (
            <button
              onClick={() => setSearchInput("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-xs"
            >
              ✕
            </button>
          )}
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-3">
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <label htmlFor="pageSize" className="whitespace-nowrap">
              Rows per pageNumber:
            </label>
            <select
              id="pageSize"
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              className="bg-gray-50 border border-gray-300 text-gray-800 text-sm rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-orange-500"
            >
              <option value={5}>5</option>
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
          </div>

          <button
            onClick={fetchUsers}
            disabled={loading}
            className="px-3.5 py-2 text-xs font-medium rounded-lg bg-orange-500 text-white hover:bg-orange-600 transition disabled:opacity-50"
          >
            {loading ? "Loading..." : "Refresh"}
          </button>
        </div>
      </div>

      {/* Error Banner */}
      {error && (
        <div className="mb-4 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-center justify-between">
          <span>{error}</span>
          <button
            onClick={fetchUsers}
            className="text-xs font-semibold underline hover:text-red-900"
          >
            Retry
          </button>
        </div>
      )}

      {/* 2. Users Table Container with Top & Bottom Pagination */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        {/* TOP PAGINATION */}
        <PaginationBar position="top" />

        {/* RESPONSIVE TABLE */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-orange-500 text-white text-xs uppercase tracking-wider">
                <th className="py-3.5 px-4 font-semibold">ID</th>
                <th className="py-3.5 px-4 font-semibold">First Name</th>
                <th className="py-3.5 px-4 font-semibold">Last Name</th>
                <th className="py-3.5 px-4 font-semibold">Email</th>
                <th className="py-3.5 px-4 font-semibold">Role</th>
                <th className="py-3.5 px-4 font-semibold">Status</th>
                <th className="py-3.5 px-4 font-semibold text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 text-sm">
              {loading ? (
                Array.from({ length: pageSize }).map((_, index) => (
                  <tr key={index} className="animate-pulse bg-white">
                    <td className="py-4 px-4">
                      <div className="h-4 w-8 bg-gray-200 rounded"></div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="h-4 w-24 bg-gray-200 rounded"></div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="h-4 w-24 bg-gray-200 rounded"></div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="h-4 w-44 bg-gray-200 rounded"></div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="h-5 w-20 bg-gray-200 rounded-full"></div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="h-5 w-16 bg-gray-200 rounded-full"></div>
                    </td>
                    <td className="py-4 px-4 text-right">
                      <div className="h-7 w-28 bg-gray-200 rounded ml-auto"></div>
                    </td>
                  </tr>
                ))
              ) : !Array.isArray(users) || users.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-10 px-4 text-center text-gray-500"
                  >
                    No users found matching your criteria.
                  </td>
                </tr>
              ) : (
                users.map((user) => (
                  <tr
                    key={user.userId}
                    className="hover:bg-gray-50 transition-colors"
                  >
                    <td className="py-3.5 px-4 font-semibold text-gray-700 whitespace-nowrap">
                      #{user.userId}
                    </td>

                    <td className="py-3.5 px-4 font-medium text-gray-900 capitalize whitespace-nowrap">
                      {user.firstName}
                    </td>

                    <td className="py-3.5 px-4 font-medium text-gray-900 capitalize whitespace-nowrap">
                      {user.lastName}
                    </td>

                    <td className="py-3.5 px-4 text-gray-600 whitespace-nowrap">
                      {user.email}
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-orange-500 border border-gray-300">
                        {roles.find(role => role.roleId === user.roleId)?.roleName || "Unknown"}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium ${user.isActive
                          ? "bg-green-50 text-green-700 border border-green-200"
                          : "bg-gray-100 text-gray-600 border border-gray-300"
                          }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${user.isActive ? "bg-green-600" : "bg-gray-400"
                            }`}
                        ></span>
                        {user.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>

                    {/* Update ,  Delete and Assign Buttons */}
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          onClick={() => setEditingUser({ ...user })}
                          className="px-3 py-1.5 text-xs font-medium rounded-md bg-orange-500 text-white hover:bg-orange-600 transition shadow-sm"
                        >
                          Update
                        </button>
                        <button
                          onClick={() => setDeletingUser(user)}
                          className="px-3 py-1.5 text-xs font-medium rounded-md bg-gray-100 text-red-700 border border-gray-300 hover:bg-red-600 hover:text-white hover:border-red-600 transition"
                        >
                          Delete
                        </button>
                        <button
                          onClick={() => handleAssignClick(user)} className="px-3 py-1.5 text-xs font-medium rounded-md bg-orange-500 text-white border border-gray-300 hover:bg-orange-600  transition"
                        >
                          Assign
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* BOTTOM PAGINATION */}
        <PaginationBar position="bottom" />
      </div>

      {/* 3. Update User Modal (Matches firstName, lastName, email, roleId, isActive) */}
      {editingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 p-4">
          <div className="bg-white rounded-xl max-w-md w-full border border-gray-200 shadow-xl overflow-hidden">
            <div className="bg-orange-500 px-5 py-4 flex items-center justify-between text-white">
              <h3 className="font-semibold text-base">
                Update User #{editingUser.id}
              </h3>
              <button
                onClick={() => setEditingUser(null)}
                className="text-gray-200 hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleUpdateSubmit} className="p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">
                    First Name
                  </label>
                  <input
                    type="text"
                    required
                    value={editingUser.firstName || ""}
                    onChange={(e) =>
                      setEditingUser({
                        ...editingUser,
                        firstName: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">
                    Last Name
                  </label>
                  <input
                    type="text"
                    required
                    value={editingUser.lastName || ""}
                    onChange={(e) =>
                      setEditingUser({
                        ...editingUser,
                        lastName: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">
                  Email
                </label>
                <input
                  type="email"
                  required
                  value={editingUser.email || ""}
                  onChange={(e) =>
                    setEditingUser({ ...editingUser, email: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">
                    Role ID
                  </label>
                  <select
                    value={editingUser.roleId ?? 1}
                    onChange={(e) =>
                      setEditingUser({
                        ...editingUser,
                        roleId: Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
                  >
                    <option value="" >Select Role</option>
                    {
                      roles.map((role)=>(
                        <option key={role.roleId} value={role.roleId}>
                          {role.roleName}
                        </option>
                      ))
                    }
                    
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">
                    Status
                  </label>
                  <select
                    value={editingUser.isActive ? "true" : "false"}
                    onChange={(e) =>
                      setEditingUser({
                        ...editingUser,
                        isActive: e.target.value === "true",
                      })
                    }
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
                  >
                    <option value="true">Active</option>
                    <option value="false">Inactive</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-gray-200">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="px-4 py-2 text-xs font-medium rounded-lg border border-gray-300 bg-gray-100 text-gray-700 hover:bg-gray-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-4 py-2 text-xs font-medium rounded-lg bg-orange-500 text-white hover:bg-orange-600 disabled:opacity-50"
                >
                  {actionLoading ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Assign Projects to Users */}
      {/* {assigningUserInProject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 p-4">

          <div className="bg-white rounded-xl max-w-md w-full border border-gray-200 shadow-xl overflow-hidden"> */}

      {/* Modal Header */}
      {/* <div className="bg-orange-500 px-5 py-4 flex items-center justify-between text-white">
              <h3 className="font-semibold text-base">
                Assign User #{assigningUserInProject.id} to Project
              </h3>

              <button
                onClick={() => setAssigningUserInProject(null)}
                className="text-gray-200 hover:text-white"
              >
                ✕
              </button>
            </div> */}

      {/* Assignment Form */}
      {/* <form onSubmit={handleAssignSubmit} className="p-5 space-y-4"> */}
      {/* 
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Select Project <span className="text-red-500">*</span>
                </label>

                <select
                  name="projectId"
                  required
                  value={projectAssignment.projectId}
                  onChange={(e) =>
                    setProjectAssignment({
                      ...projectAssignment,
                      projectId: e.target.value === ''
                        ? ''
                        : Number(e.target.value),
                    })
                  }
                  className="w-full px-4 py-2 border border-gray-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
                >
                  <option value="">Select Project</option>

                  {projectOptionsList?.map((project) => (
                    <option
                      key={project.projectId}
                      value={project.projectId}
                    >
                      {project.projectName}
                    </option>
                  ))}
                </select>
              </div> */}

      {/* Footer Buttons */}
      {/* <div className="flex justify-end gap-2 pt-3 border-t border-gray-200">

                <button
                  type="button"
                  onClick={() => setAssigningUserInProject(null)}
                  className="px-4 py-2 text-xs font-medium rounded-lg border border-gray-300 bg-gray-100 text-gray-700 hover:bg-gray-200"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-4 py-2 text-xs font-medium rounded-lg bg-orange-500 text-white hover:bg-orange-600 disabled:opacity-50"
                >
                  {actionLoading ? "Assigning..." : "Assign User"}
                </button>

              </div>
            </form>
          </div>
        </div>
      )} */}

      {/* 4. Delete Confirmation Modal */}
      {deletingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 p-4">
          <div className="bg-white rounded-xl max-w-sm w-full border border-gray-200 shadow-xl p-5">
            <h3 className="text-base font-bold text-gray-900">Delete User</h3>
            <p className="text-sm text-gray-600 mt-2">
              Are you sure you want to delete{" "}
              <span className="font-semibold text-orange-500 capitalize">
                {deletingUser.firstName} {deletingUser.lastName}
              </span>{" "}
              ({deletingUser.email})?
            </p>

            <div className="flex justify-end gap-2 mt-5">
              <button
                type="button"
                onClick={() => setDeletingUser(null)}
                className="px-4 py-2 text-xs font-medium rounded-lg border border-gray-300 bg-gray-100 text-gray-700 hover:bg-gray-200"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteConfirm}
                disabled={actionLoading}
                className="px-4 py-2 text-xs font-medium rounded-lg bg-orange-500 text-white hover:bg-red-700 disabled:opacity-50"
              >
                {actionLoading ? "Deleting..." : "Confirm Delete"}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default PaginatedUsers;