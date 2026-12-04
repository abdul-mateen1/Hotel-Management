

// import { useEffect, useState } from "react";
// import { BookingForm } from "./BookingForm";
// import { Telescope } from "lucide-react";
// import { GuestSignUpForm } from "./GuestSignUpForm";
// import { useNavigate } from "react-router-dom";
// import { Meteors } from '@/components/ui/meteors';
// import { TextHoverEffect } from '@/components/ui/text-hover-effect';
// import NationalityDropDown from '@/components/common/NationalityDropDown';
// import { ChevronDownIcon } from "lucide-react";
// import { Button } from "@/components/ui/button";
// import {AvailabilityDatePicker} from "@/components/common/AvailabilityDatePicker";

// import {
//     DatePicker, DatePickerContent, DatePickerNextTrigger,
//     DatePickerPrevTrigger, DatePickerTable, DatePickerTableDays,
//     DatePickerTrigger, DatePickerValue, DatePickerViewControl,
//     DatePickerViewDate, DatePickerWeekDays,
// } from "@/components/ui/date-picker";

// import {
//     NumberInput, NumberInputDecrement, NumberInputGroup,
//     NumberInputIncrement, NumberInputInput,
// } from "@/components/ui/number-input";

// import {
//     Combobox, ComboboxContent, ComboboxEmpty, ComboboxInput, ComboboxItem,
//     ComboboxList,
// } from "@/components/ui/combobox";

// import DateCalender from '@/components/common/DateCalender';
// import { getRoomType } from '@/services/roomService';
// import { createUser } from '@/services/userService';
// import {createGuests} from '@/services/guestService';

// export default function MultiForm() {

//     const navigate = useNavigate();

//     const [employeeFormData, setEmployeeFormData] = useState({
//         firstName: "",
//         lastName: "",
//         email: "",
//         password: "",
//         roleId: 0,

//     });
//     const [personalData, setpersonalData] = useState({
//         firstName: sessionStorage.getItem("firstName") || "",
//         lastName: sessionStorage.getItem("lastName") || "",
//         email: sessionStorage.getItem("email") || "",
//         phone: "",
//         cnic: "",
//         passport: "",
//         address: "",
//         nationality: "",
//     });

//     const [roomData, setRoomData] = useState({
//         checkInDate: "",
//         checkOutDate: "",
//         numberOfAdults: "0",
//         numberOfChildren: "0",
//     });

//     const [roomTypesDetails, setRoomTypesDetails] = useState([]);
//     const [selectedRoomType, setSelectedRoomType] = useState("");
//     const [isLoadingRoomTypes, setIsLoadingRoomTypes] = useState(false);
//     const [price, setPrice] = useState("");

//     const [reservationDataforPostApi, setReservationDataForPostApi] = useState({

//     });
//     const [userDataforPostApi, setUserDataForPostApi] = useState({

//     });
//     const [guestDataforPostApi, setGuestDataForPostApi] = useState({

//     });

//     useEffect(() => {
//         handlePrice(selectedRoomType);
//     }, [selectedRoomType]);

//     const handlePrice = (roomTypeDetails = selectedRoomType) => {
//         if (roomTypeDetails === "Single") {
//             setPrice("$38");
//             return;
//         }
//         if (roomTypeDetails === "Double") {
//             setPrice("$56");
//             return;
//         }
//         if (roomTypeDetails === "Executive") {
//             setPrice("$99");
//             return;
//         }
//         setPrice("");
//     };
//     const [roomTypeDataFields, setRoomTypeDataFields] = useState({
//         RoomTypeId: "",
//         TypeName: "",
//         Description: "",
//         Capacity: "",
//         PricePerNight: "",
//         IsActive: "",
//         CreatedAt: ""
//     });

//     const roomTypeApiResponse = async () => {
//         setIsLoadingRoomTypes(true);
//         try {
//             const response = await getRoomType();
//             const list = Array.isArray(response?.data)
//                 ? response.data
//                 : Array.isArray(response)
//                     ? response
//                     : [];

//             const typeNames = list
//                 .filter((item) => item.isActive !== false && item.typeName)
//                 .map((item) => item.typeName);

//             setRoomTypesDetails(typeNames);
//             // handlePrice();
//         } catch (error) {
//             console.error("Failed to fetch room types:", error);
//             setRoomTypesDetails([]);
//         } finally {
//             setIsLoadingRoomTypes(false);
//         }
//     };

//     useEffect(() => {
//         roomTypeApiResponse();
//     }, []);

//     const frameworks = [
//         "Next.js",
//         "SvelteKit",
//         "Nuxt.js",
//         "Remix",
//         "Astro",
//     ]
//     const [activeStep, setActiveStep] = useState(1);

//     const steps = [
//         { id: 1, label: "STEP 1" },
//         { id: 2, label: "STEP 2" },
//         { id: 3, label: "STEP 3" },
//         // { id: 4, label: "STEP 4" },
//     ];

//     async function handleSubmit(e) {
//         e.prevent.default();
//         try {
//             await createUser(employeeFormData);
//         } catch (e) {
//             setErrorMsg(e.response?.data?.message || "Failed to generate a new User.");
//         }
//     }
//     const goToStep = (stepNumber) => {

//         if (stepNumber > activeStep) {

//             if (activeStep === 1 && !validateStep()) {
//                 return;
//             }
//             if (activeStep === 2 && !validateStep()) {
//                 return;
//             }
//             if (activeStep === 3 && !validateStep()) {
//                 return;
//             }


//         }

//         setActiveStep(stepNumber);
//     };

//     const [errorMsg, setErrorMsg] = useState("");

//     const validateStep = () => {
//         if (activeStep === 1) {

//             if (!employeeFormData.firstName.trim()) {
//                 setErrorMsg("First name is required");
//                 return false;
//             }

//             if (!employeeFormData.lastName.trim()) {
//                 setErrorMsg("Last name is required");
//                 return false;
//             }

//             if (!employeeFormData.email.trim()) {
//                 setErrorMsg("Email is required");
//                 return false;
//             }
//         }
//         if (activeStep === 2) {

//             if (!personalData.firstName.trim()) {
//                 setErrorMsg("First name is required");
//                 return false;
//             }

//             if (!personalData.lastName.trim()) {
//                 setErrorMsg("Last name is required");
//                 return false;
//             }

//             if (!personalData.email.trim()) {
//                 setErrorMsg("Email is required");
//                 return false;
//             }
//             if (!personalData.cnic.trim()) {
//                 setErrorMsg("CNIC is required");
//                 return false;
//             }
//             if (!personalData.phone.trim()) {
//                 setErrorMsg("Phone is required");
//                 return false;
//             }
//             if (!personalData.address.trim()) {
//                 setErrorMsg("Address is required");
//                 return false;
//             }
//             if (!personalData.nationality.trim()) {
//                 setErrorMsg("Nationality is required");
//                 return false;
//             }
//         }
//         if (activeStep === 3) {

//             if (!roomData.checkInDate.trim()) {
//                 setErrorMsg("Check-In Date is required");
//                 return false;
//             }

//             if (!roomData.checkOutDate.trim()) {
//                 setErrorMsg("Check-Out Date is required");
//                 return false;
//             }

//             if (!roomData.numberOfChildren.trim()) {
//                 setErrorMsg("Enter valid amount");
//                 return false;
//             }
//             if (roomData.numberOfChildren > 1) {
//                 setErrorMsg("Single Bed Room doesn't allow " + roomData.numberOfChildren);
//                 return false;
//             }
//             if (!roomData.numberOfAdults.trim()) {
//                 setErrorMsg("Enter valid amount");
//                 return false;
//             }
//         }


//         setErrorMsg("");
//         return true;
//     };

//     const handleNumberChange = (field) => ({ value }) => {
//         setRoomData((prev) => ({
//             ...prev,
//             [field]: value,
//         }));
//     };

//     function handleChange(e) {
//         const { name, value } = e.target;
//         if (errorMsg) setErrorMsg("");

//         if (activeStep === 1) {

//             setEmployeeFormData((prev) => ({
//                 ...prev,
//                 [name]: value,
//             }));

//             if (name === "firstName" || name === "lastName" || name === "email") {
//                 sessionStorage.setItem(name, value);
//             }
//         }
//         if (activeStep === 2) {

//             setpersonalData((prev) => ({
//                 ...prev,
//                 [name]: value,
//             }));

//             if (name === "nationality") {
//                 sessionStorage.setItem(name, value);
//             }
//         }
//         if (activeStep === 3) {

//             setRoomData((prev) => ({
//                 ...prev,
//                 [name]: value,
//             }));
//         }

//     }
//     const handleNext = () => {

//         goToStep(activeStep + 1);

//     };

//     function onCancel() {
//         navigate("/");
//     }

//     const inputClass =
//         "w-full rounded-lg border border-gray-300 bg-gray-50 px-4 py-2.5 text-gray-800 outline-none transition focus:border-orange-700 focus:ring-2 focus:ring-orange-400";

//     const labelClass = "mb-1.5 block text-sm font-medium text-black";

//     return (
//         <section className="text-gray-600 body-font ">
//             <div className="container px-5 py-24 mx-auto flex flex-wrap flex-col">

//                 <div className="h-30 flex items-center justify-center">
//                     <TextHoverEffect text="Book you Room Now" />
//                 </div>

//                 <div className="flex mx-auto flex-wrap mb-20">
//                     {steps.map((step) => {
//                         const isActive = activeStep === step.id;

//                         return (
//                             <button
//                                 key={step.id}
//                                 type="button"
//                                 onClick={() => goToStep(step.id)}
//                                 className={`sm:px-6 py-3 w-1/2 sm:w-auto justify-center sm:justify-start border-b-2 title-font font-medium inline-flex items-center leading-none tracking-wider cursor-pointer ${isActive
//                                     ? "bg-orange-500 border-orange-100 text-white rounded-t"
//                                     : "border-gray-200 text-gray-900 hover:text-gray-300"
//                                     }`}
//                             >
//                                 <svg
//                                     fill="none"
//                                     stroke="currentColor"
//                                     strokeLinecap="round"
//                                     strokeLinejoin="round"
//                                     strokeWidth="2"
//                                     className="w-5 h-5 mr-3"
//                                     viewBox="0 0 24 24"
//                                 >
//                                     <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
//                                 </svg>
//                                 {step.label}
//                             </button>
//                         );
//                     })}
//                 </div>


//                 <div className="w-full max-w-lg mx-auto">
//                     {activeStep === 1 && (
//                         <div className="mx-auto w-full max-w-2xl rounded-xl border border-gray-900  shadow-xl">
//                             <div className="rounded-t-xl bg-orange-500 px-6 py-5">
//                                 <h2 className="text-xl font-semibold text-white">
//                                     User Registeration
//                                 </h2>
//                                 <p className="mt-1 text-sm text-gray-100">
//                                     Enter your credentials.
//                                 </p>
//                             </div>

//                             <form onSubmit={handleNext} className="space-y-5 p-6 sm:p-8">
//                                 <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
//                                     <div>
//                                         <label htmlFor="firstName" className={labelClass}>
//                                             First Name <span className="text-red-500">*</span>
//                                         </label>
//                                         <input
//                                             id="firstName"
//                                             name="firstName"
//                                             type="text"
//                                             placeholder="Enter first name"
//                                             value={employeeFormData.firstName}
//                                             onChange={handleChange}
//                                             className={inputClass}
//                                             required
//                                         />
//                                     </div>
//                                     <div>
//                                         <label htmlFor="lastName" className={labelClass}>
//                                             Last Name <span className="text-red-500">*</span>
//                                         </label>
//                                         <input
//                                             id="lastName"
//                                             name="lastName"
//                                             type="text"
//                                             placeholder="Enter last name"
//                                             value={employeeFormData.lastName}
//                                             onChange={handleChange}
//                                             className={inputClass}
//                                             required
//                                         />
//                                     </div>
//                                 </div>
//                                 <div>
//                                     <label htmlFor="email" className={labelClass}>
//                                         Email Address <span className="text-red-500">*</span>
//                                     </label>
//                                     <input
//                                         id="email"
//                                         name="email"
//                                         type="email"
//                                         placeholder="user@gmail.com"
//                                         value={employeeFormData.email}
//                                         onChange={handleChange}
//                                         className={inputClass}
//                                         required
//                                     />
//                                 </div>

//                                 <div>
//                                     <label htmlFor="password" className={labelClass}>
//                                         Password <span className="text-red-500">*</span>
//                                     </label>
//                                     <input
//                                         id="password"
//                                         name="password"
//                                         type="password"
//                                         placeholder="Enter password"
//                                         value={employeeFormData.password}
//                                         onChange={handleChange}
//                                         className={inputClass}
//                                         autoComplete="new-password"
//                                         required
//                                     />
//                                 </div>
//                                 {errorMsg && (
//                                     <p className="text-red-500 text-sm">
//                                         {errorMsg}
//                                     </p>
//                                 )}
//                                 <div className="flex flex-col-reverse gap-3 border-t border-gray-100 pt-6 sm:flex-row sm:justify-end mt-2">
//                                     <button
//                                         type="button"
//                                         onClick={onCancel}
//                                         className="rounded-lg border border-gray-300 px-6 py-2.5 text-sm font-medium text-black transition hover:bg-gray-800 hover:text-white focus:outline-none focus:ring-2 focus:ring-gray-200"
//                                     >
//                                         Cancel
//                                     </button>

//                                     <button
//                                         type="button"
//                                         onClick={handleNext}
//                                         className="rounded-lg bg-orange-500 px-6 py-2.5 text-sm font-semibold text-white transition hover:border-white hover:bg-orange-600 focus:outline-none focus:ring-2 focus:ring-[#800020]/30 focus:ring-offset-2"
//                                     >
//                                         Next
//                                     </button>
//                                 </div>
//                             </form>
//                         </div>

//                     )}

//                     {activeStep === 2 && (
//                         <div className="mx-auto w-full max-w-4xl rounded-xl border border-gray-200 shadow-xl">
//                             <div className="rounded-t-xl bg-orange-500 px-6 py-5">
//                                 <h2 className="text-xl font-semibold text-white">
//                                     Personal Info
//                                 </h2>
//                                 <p className="mt-1 text-sm text-gray-200">
//                                     Enter your personal information.
//                                 </p>
//                             </div>

//                             <form onSubmit={handleNext} className="space-y-5 p-6 sm:p-8">
//                                 <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
//                                     <div>
//                                         <label htmlFor="firstName" className={labelClass}>
//                                             First Name <span className="text-red-500">*</span>
//                                         </label>
//                                         <input
//                                             id="firstName"
//                                             name="firstName"
//                                             type="text"
//                                             placeholder="Enter first name"
//                                             value={personalData.firstName}
//                                             onChange={handleChange}
//                                             className={inputClass}
//                                             required
//                                         />
//                                     </div>
//                                     <div>
//                                         <label htmlFor="lastName" className={labelClass}>
//                                             Last Name <span className="text-red-500">*</span>
//                                         </label>
//                                         <input
//                                             id="lastName"
//                                             name="lastName"
//                                             type="text"
//                                             placeholder="Enter last name"
//                                             value={personalData.lastName}
//                                             onChange={handleChange}
//                                             className={inputClass}
//                                             required
//                                         />
//                                     </div>
//                                 </div>
//                                 <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">

//                                     <div>
//                                         <label htmlFor="email" className={labelClass}>
//                                             Email Address <span className="text-red-500">*</span>
//                                         </label>
//                                         <input
//                                             id="email"
//                                             name="email"
//                                             type="email"
//                                             placeholder="user@gmail.com"
//                                             value={personalData.email}
//                                             onChange={handleChange}
//                                             className={inputClass}
//                                             required
//                                         />
//                                     </div>
//                                     <div>
//                                         <label htmlFor="phone" className={labelClass}>
//                                             Phone <span className="text-red-500">*</span>
//                                         </label>
//                                         <input
//                                             id="phone"
//                                             name="phone"
//                                             type="text"
//                                             placeholder="+ 92 1234567891"
//                                             value={personalData.phone}
//                                             onChange={handleChange}
//                                             className={inputClass}
//                                             required
//                                         />
//                                     </div>
//                                 </div>
//                                 <div>
//                                     <label htmlFor="cnic" className={labelClass}>
//                                         CNIC <span className="text-red-500">*</span>
//                                     </label>
//                                     <input
//                                         id="cnic"
//                                         name="cnic"
//                                         type="text"
//                                         placeholder="xxxxx-xxxxxxx-x"
//                                         value={personalData.cnic}
//                                         onChange={handleChange}
//                                         className={inputClass}
//                                         required
//                                     />
//                                 </div>
//                                 <div>
//                                     <label htmlFor="passport" className={labelClass}>
//                                         Passport <span className="text-gray-500">(Optional)</span>
//                                     </label>
//                                     <input
//                                         id="passport"
//                                         name="passport"
//                                         type="text"
//                                         placeholder="xxx-xxxxx-x"
//                                         value={personalData.passport}
//                                         onChange={handleChange}
//                                         className={inputClass}

//                                     />
//                                 </div>
//                                 <div>
//                                     <label htmlFor="address" className={labelClass}>
//                                         Address <span className="text-red-500">*</span>
//                                     </label>
//                                     <input
//                                         id="address"
//                                         name="address"
//                                         type="text"
//                                         placeholder="House No ... Street No ... City ... Country..."
//                                         value={personalData.address}
//                                         onChange={handleChange}
//                                         className={inputClass}
//                                         required
//                                     />
//                                 </div>
//                                 <div>
//                                     <label htmlFor="nationality" className={labelClass}>
//                                         Nationality <span className="text-red-500">*</span>
//                                     </label>
//                                     <NationalityDropDown
//                                         id="nationality"
//                                         name="nationality"
//                                         value={personalData.nationality}
//                                         onChange={handleChange}
//                                         required
//                                     />
//                                 </div>


//                                 {errorMsg && (
//                                     <p className="text-red-500 text-sm">
//                                         {errorMsg}
//                                     </p>
//                                 )}
//                                 <div className="flex flex-col-reverse gap-3 border-t border-gray-100 pt-6 sm:flex-row sm:justify-end mt-2">
//                                     <button
//                                         type="button"
//                                         onClick={onCancel}
//                                         className="rounded-lg border border-gray-300 px-6 py-2.5 text-sm font-medium text-gray-900 transition hover:bg-gray-800 hover:text-white focus:outline-none focus:ring-2 focus:ring-gray-200"
//                                     >
//                                         Cancel
//                                     </button>

//                                     <button
//                                         type="button"
//                                         onClick={handleNext}
//                                         className="rounded-lg bg-orange-500 hover:bg-orange-600 px-6 py-2.5 text-sm font-semibold text-white transition hover:border-white focus:outline-none focus:ring-2 focus:ring-[#800020]/30 focus:ring-offset-2"
//                                     >
//                                         Next
//                                     </button>
//                                 </div>
//                             </form>
//                         </div>
//                     )}

//                     {activeStep === 3 && (
//                         <div className="mx-auto w-full max-w-4xl rounded-xl border border-gray-200 shadow-xl">
//                             <div className="rounded-t-xl bg-orange-500 px-6 py-5">
//                                 <h2 className="text-xl font-semibold text-white">
//                                     Book your Room
//                                 </h2>
//                                 <p className="mt-1 text-sm text-gray-200">
//                                     Choose your comfort.
//                                 </p>
//                             </div>

//                             <form onSubmit={handleNext} className="space-y-5 p-6 sm:p-8">
//                                 <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
//                                     <div>
//                                         <label htmlFor="checkInDate" className={labelClass}>
//                                             Check-In Date <span className="text-red-500">*</span>
//                                         </label>
//                                         <div>
//                                             <DateCalender />
//                                         </div>
//                                     </div>

//                                     <div>
//                                         <label htmlFor="checkOutDate" className={labelClass}>
//                                             Check-Out Date <span className="text-red-500">*</span>
//                                         </label>
//                                         <div className="">
//                                             <DateCalender />
//                                         </div>
//                                     </div>
//                                 </div>
//                                 <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
//                                     <div>
//                                         <label htmlFor="" className={labelClass}>
//                                             Select Room  <span className="text-red-500">*</span>
//                                         </label>
//                                         <div>
//                                             <Combobox
//                                                 items={roomTypesDetails}
//                                                 value={selectedRoomType}
//                                                 onValueChange={(nextValue) => {
//                                                     setSelectedRoomType(nextValue);
//                                                     handlePrice(nextValue);
//                                                 }}
//                                             >
//                                                 <ComboboxInput
//                                                     aria-label="Room type"
//                                                     placeholder={isLoadingRoomTypes ? "Loading room types..." : "Select a room type"}
//                                                 />
//                                                 <ComboboxContent>
//                                                     <ComboboxEmpty>
//                                                         {isLoadingRoomTypes ? "Loading..." : "No room types found."}
//                                                     </ComboboxEmpty>
//                                                     <ComboboxList>
//                                                         {(item) => (
//                                                             <ComboboxItem key={item} value={item}>
//                                                                 {item}
//                                                             </ComboboxItem>
//                                                         )}
//                                                     </ComboboxList>
//                                                 </ComboboxContent>
//                                             </Combobox>
//                                         </div>
//                                     </div>
//                                     <div>
//                                         <label htmlFor="price" className={labelClass}>
//                                             Price($) : <span className="text-red-500">*</span>
//                                         </label>
//                                         <input
//                                             id="price"
//                                             name="price"
//                                             type="text"
//                                             placeholder="$00"
//                                             value={price}
//                                             readOnly
//                                             className={inputClass}
//                                             required
//                                         />
//                                     </div>
//                                 </div>
//                                 <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
//                                     <div>
//                                         <label htmlFor="numberOfChildren" className={labelClass}>
//                                             Number of Children <span className="text-red-500">*</span>
//                                         </label>
//                                         <div>
//                                             <NumberInput
//                                                 id="numberOfChildren"
//                                                 name="numberOfChildren"
//                                                 min={1}
//                                                 className="w-full max-w-48"
//                                                 value={roomData.numberOfChildren}
//                                                 onValueChange={handleNumberChange("numberOfChildren")}
//                                                 required
//                                             >
//                                                 <NumberInputGroup>
//                                                     <NumberInputDecrement />
//                                                     <NumberInputInput aria-label="Number of children" />
//                                                     <NumberInputIncrement />
//                                                 </NumberInputGroup>
//                                             </NumberInput>
//                                         </div>
//                                     </div>
//                                     <div>
//                                         <label htmlFor="numberOfAdults" className={labelClass}>
//                                             Number of Adults <span className="text-red-500">*</span>
//                                         </label>

//                                         <NumberInput
//                                             id="numberOfAdults"
//                                             name="numberOfAdults"
//                                             min={1}
//                                             className="w-full max-w-48"
//                                             value={roomData.numberOfAdults}
//                                             onValueChange={handleNumberChange("numberOfAdults")}
//                                             required
//                                         >
//                                             <NumberInputGroup>
//                                                 <NumberInputDecrement />
//                                                 <NumberInputInput aria-label="Number of adults" />
//                                                 <NumberInputIncrement />
//                                             </NumberInputGroup>
//                                         </NumberInput>

//                                     </div>

//                                 </div>
//                                 {errorMsg && (
//                                     <p className="text-red-500 text-sm">
//                                         {errorMsg}
//                                     </p>
//                                 )}
//                                 <div className="flex flex-col-reverse gap-3 border-t border-gray-100 pt-6 sm:flex-row sm:justify-end mt-2">
//                                     <button
//                                         type="button"
//                                         onClick={onCancel}
//                                         className="rounded-lg border border-gray-300 px-6 py-2.5 text-sm font-medium text-gray-900 transition hover:bg-gray-800 hover:text-white focus:outline-none focus:ring-2 focus:ring-gray-200"
//                                     >
//                                         Cancel
//                                     </button>

//                                     <button
//                                         type="button"
//                                         onClick={handleSubmit}
//                                         className="rounded-lg bg-orange-500 hover:bg-orange-600 px-6 py-2.5 text-sm font-semibold text-white transition hover:border-white focus:outline-none focus:ring-2 focus:ring-[#800020]/30 focus:ring-offset-2"
//                                     >
//                                         Next
//                                     </button>
//                                 </div>

//                             </form>
//                         </div>
//                     )}

//                 </div>
//                 <div>
//                 </div>
//             </div>
//             <Meteors number={50} />
//         </section>
//     );
// }








import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { TextHoverEffect } from "@/components/ui/text-hover-effect";
import NationalityDropDown from "@/components/common/NationalityDropDown";
import AvailabilityDatePicker from "@/components/common/AvailabilityDatePicker";
import { Meteors } from '@/components/ui/meteors';
import {
    NumberInput,
    NumberInputDecrement,
    NumberInputGroup,
    NumberInputIncrement,
    NumberInputInput,
} from "@/components/ui/number-input";

import {
    Combobox,
    ComboboxContent,
    ComboboxEmpty,
    ComboboxInput,
    ComboboxItem,
    ComboboxList,
} from "@/components/ui/combobox";

import { getRoomType } from "@/services/roomService";
import { createUser } from "@/services/userService";
import {createReservations} from '@/services/reservationService';
import {createGuests} from '@/services/guestService';

export default function MultiForm() {
    const navigate = useNavigate();

    const [employeeFormData, setEmployeeFormData] = useState({
        firstName: "",
        lastName: "",
        email: "",
        password: "",
        roleId: 0,
    });

    const [personalData, setPersonalData] = useState({
        firstName: sessionStorage.getItem("firstName") || "",
        lastName: sessionStorage.getItem("lastName") || "",
        email: sessionStorage.getItem("email") || "",
        phone: "",
        cnic: "",
        passportNumber: "",
        address: "",
        nationality: "",
    });

    const [roomData, setRoomData] = useState({
        checkInDate: "",
        checkOutDate: "",
        numberOfAdults: "1",
        numberOfChildren: "0",
        specialRequests:"",
        
    });

    const [roomTypeRecords, setRoomTypeRecords] = useState([]);
    const [selectedRoomType, setSelectedRoomType] = useState("");
    const [isLoadingRoomTypes, setIsLoadingRoomTypes] = useState(false);
    const [price, setPrice] = useState("");
    const [activeStep, setActiveStep] = useState(1);
    const [errorMsg, setErrorMsg] = useState("");

    const steps = [
        { id: 1, label: "STEP 1" },
        { id: 2, label: "STEP 2" },
        { id: 3, label: "STEP 3" },
    ];

    // Map room type name -> roomId for /api/Reservations/rooms/{roomId}/available-dates[cite: 2]
    const roomTypeOptions = useMemo(() => {
        return roomTypeRecords.map((item) => ({
            typeName: item.typeName,
            roomId:
                item.roomId ??
                item.sampleRoomId ??
                item.defaultRoomId ??
                item.roomTypeId ??
                null,
            pricePerNight: item.pricePerNight ?? null,
        }));
    }, [roomTypeRecords]);

    const roomTypesDetails = useMemo(
        () => roomTypeOptions.map((r) => r.typeName),
        [roomTypeOptions]
    );

    const selectedRoomOption = useMemo(
        () => roomTypeOptions.find((r) => r.typeName === selectedRoomType) || null,
        [roomTypeOptions, selectedRoomType]
    );

    const handlePrice = (roomTypeDetails = selectedRoomType) => {
        const matched = roomTypeOptions.find((r) => r.typeName === roomTypeDetails);
        if (matched?.pricePerNight != null) {
            setPrice(`$${matched.pricePerNight}`);
            return;
        }
        if (roomTypeDetails === "Single") {
            setPrice("$38");
            return;
        }
        if (roomTypeDetails === "Double") {
            setPrice("$56");
            return;
        }
        if (roomTypeDetails === "Executive") {
            setPrice("$99");
            return;
        }
        setPrice("");
    };

    useEffect(() => {
        handlePrice(selectedRoomType);
    }, [selectedRoomType, roomTypeOptions]);

    useEffect(() => {
        const roomTypeApiResponse = async () => {
            setIsLoadingRoomTypes(true);
            try {
                const response = await getRoomType();
                const list = Array.isArray(response?.data)
                    ? response.data
                    : Array.isArray(response)
                        ? response
                        : [];

                const activeTypes = list.filter(
                    (item) => item.isActive !== false && item.typeName
                );
                setRoomTypeRecords(activeTypes);
            } catch (error) {
                console.error("Failed to fetch room types:", error);
                setRoomTypeRecords([]);
            } finally {
                setIsLoadingRoomTypes(false);
            }
        };

        roomTypeApiResponse();
    }, []);

    async function handleSubmit(e) {
        e.preventDefault();
        try {
            await createUser(employeeFormData);
        } catch (err) {
            setErrorMsg(
                err?.response?.data?.message || "Failed to generate a new User."
            );
        }
        try{
            await createGuests(personalData);
        }catch(error){
            setErrorMsg(
                error?.response?.message || "Failed to send update Guests Details"
            );
        }
        try{
            await createReservations(roomData);
        }catch(error){
            setErrorMsg(
                error?.response?.message || "Failed to make a Reservation."
            );
        }

    }
    const handleNumberOfAdult = () => {
        if(selectedRoomType === 'Single'){
            return 2;
        }
        if(selectedRoomType === 'Double'){
            return 2;
        }
        if(selectedRoomType === 'Executive'){
            return 2;
        }
        return 1;
    }
    const handleNumberOfChild = () => {
        if(selectedRoomType === 'Single'){
            return 1;
        }
        if(selectedRoomType === 'Double'){
            return 3;
        }
        if(selectedRoomType === 'Executive'){
            return 5;
        }
        return 0;
    }

    const validateStep = () => {
        if (activeStep === 1) {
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
        }

        if (activeStep === 2) {
            if (!personalData.firstName.trim()) {
                setErrorMsg("First name is required");
                return false;
            }
            if (!personalData.lastName.trim()) {
                setErrorMsg("Last name is required");
                return false;
            }
            if (!personalData.email.trim()) {
                setErrorMsg("Email is required");
                return false;
            }
            if (!personalData.cnic.trim()) {
                setErrorMsg("CNIC is required");
                return false;
            }
            if (!personalData.phone.trim()) {
                setErrorMsg("Phone is required");
                return false;
            }
            if (!personalData.address.trim()) {
                setErrorMsg("Address is required");
                return false;
            }
            if (!personalData.nationality.trim()) {
                setErrorMsg("Nationality is required");
                return false;
            }
        }

        if (activeStep === 3) {
            if (!selectedRoomType) {
                setErrorMsg("Please select a room type");
                return false;
            }
            if (!String(roomData.checkInDate || "").trim()) {
                setErrorMsg("Check-In Date is required");
                return false;
            }
            if (!String(roomData.checkOutDate || "").trim()) {
                setErrorMsg("Check-Out Date is required");
                return false;
            }
            if (roomData.checkOutDate <= roomData.checkInDate) {
                setErrorMsg("Check-Out Date must be after Check-In Date");
                return false;
            }
            if (!String(roomData.numberOfChildren ?? "").trim()) {
                setErrorMsg("Enter valid amount");
                return false;
            }
            if (Number(roomData.numberOfChildren) > 1) {
                setErrorMsg(
                    "Single Bed Room doesn't allow " + roomData.numberOfChildren
                );
                return false;
            }
            if (!String(roomData.numberOfAdults ?? "").trim()) {
                setErrorMsg("Enter valid amount");
                return false;
            }
        }

        setErrorMsg("");
        return true;
    };

    const goToStep = (stepNumber) => {
        if (stepNumber > activeStep) {
            if (!validateStep()) {
                return;
            }
        }
        setErrorMsg("");
        setActiveStep(stepNumber);
    };

    const handleNumberChange = (field) => (details) => {
        const nextVal =
            typeof details === "object" && details !== null
                ? details.value
                : details;
        if (errorMsg) setErrorMsg("");
        setRoomData((prev) => ({
            ...prev,
            [field]: nextVal ?? "",
        }));
    };

    function handleChange(e) {
        const { name, value } = e.target;
        if (errorMsg) setErrorMsg("");

        if (activeStep === 1) {
            setEmployeeFormData((prev) => ({
                ...prev,
                [name]: value,
            }));

            if (name === "firstName" || name === "lastName" || name === "email") {
                sessionStorage.setItem(name, value);
            }
        }

        if (activeStep === 2) {
            setPersonalData((prev) => ({
                ...prev,
                [name]: value,
            }));

            if (name === "nationality") {
                sessionStorage.setItem(name, value);
            }
        }

        if (activeStep === 3) {
            setRoomData((prev) => ({
                ...prev,
                [name]: value,
            }));
        }
    }

    const handleNext = (e) => {
        if (e?.preventDefault) e.preventDefault();
        goToStep(activeStep + 1);
    };

    function onCancel() {
        navigate("/");
    }

    const inputClass =
        "w-full rounded-lg border border-gray-300 bg-gray-50 px-4 py-2.5 text-gray-800 outline-none transition focus:border-orange-700 focus:ring-2 focus:ring-orange-400";

    const labelClass = "mb-1.5 block text-sm font-medium text-black";

    return (
        <section className="text-gray-600 body-font">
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
                                        ? "bg-orange-500 border-orange-100 text-white rounded-t"
                                        : "border-gray-200 text-gray-900 hover:text-gray-300"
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
                        <div className="mx-auto w-full max-w-2xl rounded-xl border border-gray-900 shadow-xl">
                            <div className="rounded-t-xl bg-orange-500 px-6 py-5">
                                <h2 className="text-xl font-semibold text-white">
                                    User Registeration
                                </h2>
                                <p className="mt-1 text-sm text-gray-100">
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
                                    <p className="text-red-500 text-sm">{errorMsg}</p>
                                )}

                                <div className="flex flex-col-reverse gap-3 border-t border-gray-100 pt-6 sm:flex-row sm:justify-end mt-2">
                                    <button
                                        type="button"
                                        onClick={onCancel}
                                        className="rounded-lg border border-gray-300 px-6 py-2.5 text-sm font-medium text-black transition hover:bg-gray-800 hover:text-white focus:outline-none focus:ring-2 focus:ring-gray-200"
                                    >
                                        Cancel
                                    </button>

                                    <button
                                        type="submit"
                                        className="rounded-lg bg-orange-500 px-6 py-2.5 text-sm font-semibold text-white transition hover:border-white hover:bg-orange-600 focus:outline-none focus:ring-2 focus:ring-[#800020]/30 focus:ring-offset-2"
                                    >
                                        Next
                                    </button>
                                </div>
                            </form>
                        </div>
                    )}

                    {activeStep === 2 && (
                        <div className="mx-auto w-full max-w-4xl rounded-xl border border-gray-200 shadow-xl">
                            <div className="rounded-t-xl bg-orange-500 px-6 py-5">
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
                                    <label htmlFor="passportNumber" className={labelClass}>
                                        Passport <span className="text-gray-500">(Optional)</span>
                                    </label>
                                    <input
                                        id="passportNumber"
                                        name="passportNumber"
                                        type="text"
                                        placeholder="xxx-xxxxx-x"
                                        value={personalData.passportNumber}
                                        onChange={handleChange}
                                        className={inputClass}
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
                                    <p className="text-red-500 text-sm">{errorMsg}</p>
                                )}

                                <div className="flex flex-col-reverse gap-3 border-t border-gray-100 pt-6 sm:flex-row sm:justify-end mt-2">
                                    <button
                                        type="button"
                                        onClick={onCancel}
                                        className="rounded-lg border border-gray-300 px-6 py-2.5 text-sm font-medium text-gray-900 transition hover:bg-gray-800 hover:text-white focus:outline-none focus:ring-2 focus:ring-gray-200"
                                    >
                                        Cancel
                                    </button>

                                    <button
                                        type="submit"
                                        className="rounded-lg bg-orange-500 hover:bg-orange-600 px-6 py-2.5 text-sm font-semibold text-white transition hover:border-white focus:outline-none focus:ring-2 focus:ring-[#800020]/30 focus:ring-offset-2"
                                    >
                                        Next
                                    </button>
                                </div>
                            </form>
                        </div>
                    )}

                    {activeStep === 3 && (
                        <div className="mx-auto w-full max-w-4xl rounded-xl border border-gray-200 shadow-xl">
                            <div className="rounded-t-xl bg-orange-500 px-6 py-5">
                                <h2 className="text-xl font-semibold text-white">
                                    Book your Room
                                </h2>
                                <p className="mt-1 text-sm text-gray-200">
                                    Choose your comfort.
                                </p>
                            </div>

                            <form onSubmit={handleSubmit} className="space-y-5 p-6 sm:p-8">
                                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                                    <div>
                                        <label htmlFor="roomType" className={labelClass}>
                                            Select Room <span className="text-red-500">*</span>
                                        </label>
                                        <Combobox
                                            items={roomTypesDetails}
                                            value={selectedRoomType}
                                            onValueChange={(nextValue) => {
                                                if (errorMsg) setErrorMsg("");
                                                setSelectedRoomType(nextValue);
                                                handlePrice(nextValue);
                                                setRoomData((prev) => ({
                                                    ...prev,
                                                    checkInDate: "",
                                                    checkOutDate: "",
                                                }));
                                            }}
                                        >
                                            <ComboboxInput
                                                id="roomType"
                                                aria-label="Room type"
                                                placeholder={
                                                    isLoadingRoomTypes
                                                        ? "Loading room types..."
                                                        : "Select a room type"
                                                }
                                            />
                                            <ComboboxContent>
                                                <ComboboxEmpty>
                                                    {isLoadingRoomTypes
                                                        ? "Loading..."
                                                        : "No room types found."}
                                                </ComboboxEmpty>
                                                <ComboboxList>
                                                    {(item) => (
                                                        <ComboboxItem key={item} value={item}>
                                                            {item}
                                                        </ComboboxItem>
                                                    )}
                                                </ComboboxList>
                                            </ComboboxContent>
                                        </Combobox>
                                    </div>

                                    <div>
                                        <label htmlFor="price" className={labelClass}>
                                            Price($) : <span className="text-red-500">*</span>
                                        </label>
                                        <input
                                            id="price"
                                            name="price"
                                            type="text"
                                            placeholder="$00"
                                            value={price}
                                            readOnly
                                            className={inputClass}
                                            required
                                        />
                                    </div>
                                </div>

                                <div>
                                    <AvailabilityDatePicker
                                        roomId={selectedRoomOption?.roomId}
                                        checkInDate={roomData.checkInDate}
                                        checkOutDate={roomData.checkOutDate}
                                        onChangeDates={({ checkInDate, checkOutDate }) => {
                                            if (errorMsg) setErrorMsg("");
                                            setRoomData((prev) => ({
                                                ...prev,
                                                checkInDate: checkInDate,
                                                checkOutDate: checkOutDate,
                                            }));
                                        }}
                                    />
                                </div>

                                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                                    <div>
                                        <label htmlFor="numberOfChildren" className={labelClass}>
                                            Number of Children{" "}
                                            <span className="text-red-500">*</span>
                                        </label>
                                        <NumberInput
                                            id="numberOfChildren"
                                            name="numberOfChildren"
                                            min={0}
                                            max={handleNumberOfChild()}
                                            className="w-full max-w-48"
                                            value={roomData.numberOfChildren}
                                            onValueChange={handleNumberChange("numberOfChildren")}
                                            required
                                        >
                                            <NumberInputGroup>
                                                <NumberInputDecrement />
                                                <NumberInputInput aria-label="Number of children" />
                                                <NumberInputIncrement />
                                            </NumberInputGroup>
                                        </NumberInput>
                                    </div>

                                    <div>
                                        <label htmlFor="numberOfAdults" className={labelClass}>
                                            Number of Adults{" "}
                                            <span className="text-red-500">*</span>
                                        </label>
                                        <NumberInput
                                            id="numberOfAdults"
                                            name="numberOfAdults"
                                            min={1}
                                            max={handleNumberOfAdult()}
                                            className="w-full max-w-48"
                                            value={roomData.numberOfAdults}
                                            onValueChange={handleNumberChange("numberOfAdults")}
                                            required
                                        >
                                            <NumberInputGroup>
                                                <NumberInputDecrement />
                                                <NumberInputInput aria-label="Number of adults" />
                                                <NumberInputIncrement />
                                            </NumberInputGroup>
                                        </NumberInput>
                                    </div>
                                </div>

                                {errorMsg && (
                                    <p className="text-red-500 text-sm">{errorMsg}</p>
                                )}

                                <div className="flex flex-col-reverse gap-3 border-t border-gray-100 pt-6 sm:flex-row sm:justify-end mt-2">
                                    <button
                                        type="button"
                                        onClick={onCancel}
                                        className="rounded-lg border border-gray-300 px-6 py-2.5 text-sm font-medium text-gray-900 transition hover:bg-gray-800 hover:text-white focus:outline-none focus:ring-2 focus:ring-gray-200"
                                    >
                                        Cancel
                                    </button>

                                    <button
                                        type="submit"
                                        className="rounded-lg bg-orange-500 hover:bg-orange-600 px-6 py-2.5 text-sm font-semibold text-white transition hover:border-white focus:outline-none focus:ring-2 focus:ring-[#800020]/30 focus:ring-offset-2"
                                    >
                                        Submit
                                    </button>
                                </div>
                            </form>
                        </div>
                    )}
                </div>
            </div>
            <Meteors number={50} />
        </section>
    );
}