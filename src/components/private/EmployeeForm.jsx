import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { createUser } from '../../services/userService';
import {StickyBanner}  from '@/components/ui/sticky-banner';

export function EmployeeForm() {
    const navigate = useNavigate();
    const [employeeFormData, setEmployeeFormData] = useState({
        firstName: "",
        lastName: "",
        email: "",
        password: "",
        roleId: "",
        accountType: ""
    });


    const [errorMsg, setErrorMsg] = useState("");

    const roles = [
        { id: 1, name: "Admin" },
        { id: 2, name: "Manager" },
        { id: 3, name: "Receptionist" },
        { id: 4, name: "Housekeeping" },
        { id: 5, name: "Accountant" },
        { id: 6, name: "Guest" },
    ];
    const accType = [
        { id: 1, name: "Staff" },
        { id: 2, name: "Guest" }
    ]

    function handleChange(e) {
        const { name, value } = e.target;
        if (errorMsg) setErrorMsg("");

        setEmployeeFormData((prev) => ({
            ...prev,
            [name]: value,
        }));
    }

    async function handleSubmit(e) {
        e.preventDefault();

        if (!employeeFormData.roleId) {
            setErrorMsg("Please select a role.");
            return;
        }
        try {
            await createUser(employeeFormData);
            navigate("/dashboard");
        } catch (e) {
            setErrorMsg(e.response?.data?.message || "Failed to generate a new User.");
        }

    }
    function onCancel() {
        navigate("/dashboard");
    }
    const inputClass =
        "w-full rounded-lg border border-gray-800 bg-[#1c1c1c]] px-4 py-2.5 text-black outline-none transition focus:border-orange-700 focus:ring-2 focus:ring-orange-600/20";

    const labelClass = "mb-1.5 block text-sm font-medium text-gray-800";

    return (
        <div className="mx-auto w-full max-w-2xl rounded-xl border border-gray-200 bg-white shadow-xl">
            <div className="rounded-t-xl bg-orange-600 px-6 py-5">
                <h2 className="text-xl font-semibold text-white">
                    Create New User
                </h2>
                <p className="mt-1 text-sm text-gray-200">
                    Enter the users details and assign a Role.
                </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5 p-6 sm:p-8">

                {/* Inline Error Message Display */}
                {errorMsg && (
                    <div className="rounded-lg bg-red-50 p-3 text-sm font-medium text-red-600 border border-red-200">
                        {errorMsg}
                    </div>
                )}

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div>
                        <label htmlFor="firstName" className={labelClass}>
                            First Name <span className="text-red-500">*</span>
                        </label>
                        <input
                            id="firstName"
                            name="firstName"
                            type="text"
                            placeholder="Enter first name"
                            value={employeeFormData.firstName}
                            onChange={handleChange}
                            className={inputClass}
                            required
                        />
                    </div>
                    <div>
                        <label htmlFor="lastName" className={labelClass}>
                            Last Name <span className="text-red-500">*</span>
                        </label>
                        <input
                            id="lastName"
                            name="lastName"
                            type="text"
                            placeholder="Enter last name"
                            value={employeeFormData.lastName}
                            onChange={handleChange}
                            className={inputClass}
                            required
                        />
                    </div>
                </div>
                <div>
                    <label htmlFor="email" className={labelClass}>
                        Email Address <span className="text-red-500">*</span>
                    </label>
                    <input
                        id="email"
                        name="email"
                        type="email"
                        placeholder="user@gmail.com"
                        value={employeeFormData.email}
                        onChange={handleChange}
                        className={inputClass}
                        required
                    />
                </div>

                <div>
                    <label htmlFor="password" className={labelClass}>
                        Password <span className="text-red-500">*</span>
                    </label>
                    <input
                        id="password"
                        name="password"
                        type="password"
                        placeholder="Enter password"
                        value={employeeFormData.password}
                        onChange={handleChange}
                        className={inputClass}
                        autoComplete="new-password"
                        required
                    />
                </div>

                <div>
                    <label htmlFor="roleId" className={labelClass}>
                        User Role <span className="text-red-500">*</span>
                    </label>
                    <select
                        id="roleId"
                        name="roleId"
                        value={employeeFormData.roleId}
                        onChange={handleChange}
                        className={`${inputClass} cursor-pointer`}
                        required
                    >
                        <option value="">Select a role</option>
                        {roles.map((role) => (
                            <option key={role.id} value={role.id}>
                                {role.name}
                            </option>
                        ))}
                    </select>
                </div>
                <div>
                    <label htmlFor="accountType" className={labelClass}>
                        Account Type <span className="text-red-500">*</span>
                    </label>
                    <select
                        id="accountType"
                        name="accountType"
                        value={employeeFormData.accountType}
                        onChange={handleChange}
                        className={`${inputClass} cursor-pointer`}
                        required
                    >
                        <option value="">Select Account Type</option>
                        {accType.map((account) => (
                            <option key={account.id} value={account.name}>
                                {account.name}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="flex flex-col-reverse gap-3 border-t border-gray-100 pt-6 sm:flex-row sm:justify-end mt-2">
                    <button
                        type="button"
                        onClick={onCancel}
                        className="rounded-lg border border-gray-300 px-6 py-2.5 text-sm font-medium text-black transition hover:bg-gray-50  focus:outline-none focus:ring-2 focus:ring-gray-200"
                    >
                        Cancel
                    </button>

                    <button
                        type="submit"
                        className="rounded-lg bg-orange-600 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-500 focus:outline-none focus:ring-2 focus:ring-[#800020]/30 focus:ring-offset-2"
                    >
                        Create User
                    </button>
                </div>
            </form>
        </div>
    );
}

// Main App Component establishing the full page layout
export default function App() {
    const [statusMessage, setStatusMessage] = useState("");

    const handleCancel = () => {
        setStatusMessage("Form creation cancelled.");
        setTimeout(() => setStatusMessage(""), 3000);
    };

    const handleSubmit = (data) => {
        setStatusMessage(`User ${data.firstName} ${data.lastName} created successfully!`);
        setTimeout(() => setStatusMessage(""), 4000);
    };

    return (
        // The background and centering utilities are applied here
        <div className="min-h-screen bg-[#1c1c1c] flex flex-col items-center justify-center p-4 sm:p-6 lg:p-8 font-sans">
            <StickyBanner className="bg-linear-to-b from-blue-400 to-blue-500">
                <p className="mx-0 max-w-[90%] text-white drop-shadow-md">
                    <span className="text-red-600">*</span> {" indicates important fields. Carefully fill the form. "}
                    
                </p>
            </StickyBanner>
            {/* Optional: A simulated header or toast message area */}
            {statusMessage && (
                <div className="fixed top-6 bg-white border border-gray-200 shadow-lg rounded-lg px-6 py-3 text-sm font-medium text-gray-800 z-50 animate-fade-in-down">
                    {statusMessage}
                </div>
            )}

            {/* The Form Component */}
            <div className="w-full max-w-2xl transform transition-all duration-300 hover:-translate-y-1">
                <EmployeeForm onSubmit={handleSubmit} onCancel={handleCancel} />
            </div>

        </div>
    );
}