

import { useState } from "react";
import { BookingForm } from "./BookingForm";
import { Telescope } from "lucide-react";
import { GuestSignUpForm } from "./GuestSignUpForm";
import { useNavigate } from "react-router-dom";
import { Meteors } from '@/components/ui/meteors';
import { TextHoverEffect } from '@/components/ui/text-hover-effect';
import NationalityDropDown from '@/components/common/NationalityDropDown';
export default function MultiForm() {

    const navigate = useNavigate();

    const [employeeFormData, setEmployeeFormData] = useState({
        firstName: "",
        lastName: "",
        email: "",
        password: "",
    });
    const [personalData, setpersonalData] = useState({
        firstName:  sessionStorage.getItem("firstName") || "",
        lastName:  sessionStorage.getItem("lastName") || "",
        email:  sessionStorage.getItem("email") || "",
        phone: "",
        cnic: "",
        passport: "",
        address: "",
        nationality: "",
    });

    const [activeStep, setActiveStep] = useState(1);

    const steps = [
        { id: 1, label: "STEP 1" },
        { id: 2, label: "STEP 2" },
        { id: 3, label: "STEP 3" },
        { id: 4, label: "STEP 4" },
    ];

    const goToStep = (stepNumber) => {

        if (stepNumber > activeStep) {

            if (activeStep === 1 && !validateStep()) {
                return;
            }

            // Add other step validations here
        }

        setActiveStep(stepNumber);
    };

    const [errorMsg, setErrorMsg] = useState("");

    const validateStep = () => {
        if (!employeeFormData.firstName.trim()) {
            setErrorMsg("First name is required");
            return false;
        }

        if (!employeeFormData.lastName.trim()) {
            setErrorMsg("Last name is required");
            return false;
        }

        if (!employeeFormData.email.trim()) {
            setErrorMsg("Email is required");
            return false;
        }

        setErrorMsg("");
        return true;
    };

    function handleChange(e) {
        const { name, value } = e.target;
        if (errorMsg) setErrorMsg("");

        setEmployeeFormData((prev) => ({
            ...prev,
            [name]: value,
        }));

        if (name === "firstName" || name === "lastName" || name === "email") {
            sessionStorage.setItem(name, value);
        }
    }
    const handleNext = () => {

        goToStep(activeStep + 1);

    };

    function onCancel() {
        navigate("/");
    }

    const inputClass =
        "w-full rounded-lg border border-gray-300 bg-gray-50 px-4 py-2.5 text-gray-800 outline-none transition focus:border-[#800020] focus:ring-2 focus:ring-[#800020]/20";

    const labelClass = "mb-1.5 block text-sm font-medium text-white";

    return (
        <section className="text-gray-600 body-font bg-black">
            <div className="container px-5 py-24 mx-auto flex flex-wrap flex-col">

                <div className="h-30 flex items-center justify-center">
                    <TextHoverEffect text="Book you Room Now" />
                </div>

                <div className="flex mx-auto flex-wrap mb-20">
                    {steps.map((step) => {
                        const isActive = activeStep === step.id;

                        return (
                            <button
                                key={step.id}
                                type="button"
                                onClick={() => goToStep(step.id)}
                                className={`sm:px-6 py-3 w-1/2 sm:w-auto justify-center sm:justify-start border-b-2 title-font font-medium inline-flex items-center leading-none tracking-wider cursor-pointer ${isActive
                                    ? "bg-linear-to-r py-4 from-purple-500 via-violet-500 to-blue-500 border-orange-100 text-white rounded-t"
                                    : "border-gray-200 text-gray-400 hover:text-gray-100"
                                    }`}
                            >
                                <svg
                                    fill="none"
                                    stroke="currentColor"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth="2"
                                    className="w-5 h-5 mr-3"
                                    viewBox="0 0 24 24"
                                >
                                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
                                </svg>
                                {step.label}
                            </button>
                        );
                    })}
                </div>


                <div className="w-full max-w-lg mx-auto">
                    {activeStep === 1 && (
                        <div className="mx-auto w-full max-w-2xl rounded-xl border border-gray-200 bg-black shadow-xl">
                            <div className="rounded-t-xl bg-gradient-to-r py-4 from-purple-500 via-violet-500 to-blue-500 px-6 py-5">
                                <h2 className="text-xl font-semibold text-white">
                                    User Registeration
                                </h2>
                                <p className="mt-1 text-sm text-gray-200">
                                    Enter your credentials.
                                </p>
                            </div>

                            <form onSubmit={handleNext} className="space-y-5 p-6 sm:p-8">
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
                                {errorMsg && (
                                    <p className="text-red-500 text-sm">
                                        {errorMsg}
                                    </p>
                                )}
                                <div className="flex flex-col-reverse gap-3 border-t border-gray-100 pt-6 sm:flex-row sm:justify-end mt-2">
                                    <button
                                        type="button"
                                        onClick={onCancel}
                                        className="rounded-lg border border-gray-300 px-6 py-2.5 text-sm font-medium text-white transition hover:bg-gray-50 hover:text-black focus:outline-none focus:ring-2 focus:ring-gray-200"
                                    >
                                        Cancel
                                    </button>

                                    <button
                                        type="button"
                                        onClick={handleNext}
                                        className="rounded-lg bg-linear-to-r py-4 from-purple-500 via-violet-500 to-blue-500 px-6 py-2.5 text-sm font-semibold text-white transition hover:border-white focus:outline-none focus:ring-2 focus:ring-[#800020]/30 focus:ring-offset-2"
                                    >
                                        Next
                                    </button>
                                </div>
                            </form>
                        </div>

                    )}

                    {activeStep === 2 && (
                        <div className="mx-auto w-full max-w-4xl rounded-xl border border-gray-200 bg-black shadow-xl">
                            <div className="rounded-t-xl bg-linear-to-r py-4 from-purple-500 via-violet-500 to-blue-500 px-6 py-5">
                                <h2 className="text-xl font-semibold text-white">
                                    Personal Info
                                </h2>
                                <p className="mt-1 text-sm text-gray-200">
                                    Enter your personal information.
                                </p>
                            </div>

                            <form onSubmit={handleNext} className="space-y-5 p-6 sm:p-8">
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
                                            value={personalData.firstName}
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
                                            value={personalData.lastName}
                                            onChange={handleChange}
                                            className={inputClass}
                                            required
                                        />
                                    </div>
                                </div>
                                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">

                                    <div>
                                        <label htmlFor="email" className={labelClass}>
                                            Email Address <span className="text-red-500">*</span>
                                        </label>
                                        <input
                                            id="email"
                                            name="email"
                                            type="email"
                                            placeholder="user@gmail.com"
                                            value={personalData.email}
                                            onChange={handleChange}
                                            className={inputClass}
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label htmlFor="phone" className={labelClass}>
                                            Phone <span className="text-red-500">*</span>
                                        </label>
                                        <input
                                            id="phone"
                                            name="phone"
                                            type="text"
                                            placeholder="+ 92 1234567891"
                                            value={personalData.phone}
                                            onChange={handleChange}
                                            className={inputClass}
                                            required
                                        />
                                    </div>
                                </div>
                                <div>
                                    <label htmlFor="cnic" className={labelClass}>
                                        CNIC <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        id="cnic"
                                        name="cnic"
                                        type="text"
                                        placeholder="xxxxx-xxxxxxx-x"
                                        value={personalData.cnic}
                                        onChange={handleChange}
                                        className={inputClass}
                                        required
                                    />
                                </div>
                                <div>
                                    <label htmlFor="passport" className={labelClass}>
                                        Passport <span className="text-gray-300">(Optional)</span>
                                    </label>
                                    <input
                                        id="passport"
                                        name="passport"
                                        type="text"
                                        placeholder="xxx-xxxxx-x"
                                        value={personalData.passport}
                                        onChange={handleChange}
                                        className={inputClass}
                                        required
                                    />
                                </div>
                                <div>
                                    <label htmlFor="address" className={labelClass}>
                                        Address <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        id="address"
                                        name="address"
                                        type="text"
                                        placeholder="House No ... Street No ... City ... Country..."
                                        value={personalData.address}
                                        onChange={handleChange}
                                        className={inputClass}
                                        required
                                    />
                                </div>
                                <div>
                                    <label htmlFor="nationality" className={labelClass}>
                                        Nationality <span className="text-red-500">*</span>
                                    </label>
                                    <NationalityDropDown
                                        id="nationality"
                                        name="nationality"
                                        value={personalData.nationality}
                                        onChange={handleChange}
                                        required
                                    />
                                </div>


                                {errorMsg && (
                                    <p className="text-red-500 text-sm">
                                        {errorMsg}
                                    </p>
                                )}
                                <div className="flex flex-col-reverse gap-3 border-t border-gray-100 pt-6 sm:flex-row sm:justify-end mt-2">
                                    <button
                                        type="button"
                                        onClick={onCancel}
                                        className="rounded-lg border border-gray-300 px-6 py-2.5 text-sm font-medium text-white transition hover:bg-gray-50 hover:text-black focus:outline-none focus:ring-2 focus:ring-gray-200"
                                    >
                                        Cancel
                                    </button>

                                    <button
                                        type="button"
                                        onClick={handleNext}
                                        className="rounded-lg bg-linear-to-r py-4 from-purple-500 via-violet-500 to-blue-500 px-6 py-2.5 text-sm font-semibold text-white transition hover:border-white focus:outline-none focus:ring-2 focus:ring-[#800020]/30 focus:ring-offset-2"
                                    >
                                        Next
                                    </button>
                                </div>
                            </form>
                        </div>
                    )}

                    {activeStep === 3 && (
                        <div>
                            {/* Pass onNext={() => goToStep(4)} and onBack={() => goToStep(2)} to Step 3's form */}
                        </div>
                    )}

                    {activeStep === 4 && (
                        <div>
                            {/* Pass onBack={() => goToStep(3)} to Step 4's form */}
                        </div>
                    )}
                </div>


                <div>
                    {/* <BookingForm /> */}
                </div>
            </div>
            <Meteors number={50} />
        </section>
    );
}