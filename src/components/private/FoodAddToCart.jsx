import { useState } from "react";
import {
    NumberInput,
    NumberInputDecrement,
    NumberInputGroup,
    NumberInputIncrement,
    NumberInputInput,
} from "@/components/ui/number-input";

export default function FoodAddToCart({
    id,
    category,
    name,
    price,
    image,
    onClose,
    //   onOrder,
}) {
    const [amount, setAmount] = useState(1);

    const handleOrderClick = () => {
        onOrder?.({
            id,
            category,
            name,
            price,
            image,
            amount,
        });
        onClose?.();
    };

    const numericPrice = Number(price.replace("$", ""));

    return (
        <div
            role="dialog"
            aria-modal="true"
            onClick={onClose}
            className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/60 p-4 backdrop-blur-2xs"
        >
            <div
                onClick={(e) => e.stopPropagation()}
                className="relative my-auto w-full max-w-3xl rounded-2xl bg-white p-6 text-gray-600 shadow-2xl md:p-8"
            >
                {/* Close Button */}
                <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close modal"
                    className="absolute top-4 right-4 flex h-8 w-8 items-center justify-center rounded-full bg-gray-100 text-sm font-bold text-gray-700 transition hover:bg-gray-200 cursor-pointer"
                >
                    ✕
                </button>

                <div className="flex flex-wrap items-center">
                    <img
                        alt={name}
                        className="h-64 w-full rounded-xl object-cover object-center lg:h-72 lg:w-1/2"
                        src={image}
                    />

                    <div className="mt-6 w-full lg:mt-0 lg:w-1/2 lg:pl-8">
                        <h2 className="text-xs font-semibold tracking-widest text-orange-600 uppercase">
                            {category}
                        </h2>
                        <h1 className="mt-1 mb-2 text-2xl font-bold text-gray-900 sm:text-3xl">
                            {name}
                        </h1>
                        <p className="text-sm leading-relaxed text-gray-600">
                            Freshly prepared to order from our kitchen. Select your desired
                            quantity and add it straight to your order.
                        </p>

                        <div className="mt-5 mb-6 flex items-center justify-between border-y border-gray-100 py-4">
                            <label htmlFor="amount" className="text-sm font-medium text-gray-700">
                                Amount
                            </label>
                            <NumberInput
                                id="amount"
                                name="amount"
                                min={1}
                                max={5}
                                value={amount}
                                onValueChange={
                                    ({ value }) => {
                                        setAmount(value === "" ? 1 : Number(value));
                                    }
                                }
                                className="w-36"
                                required
                            >
                                <NumberInputGroup>
                                    <NumberInputDecrement />
                                    <NumberInputInput aria-label="Food quantity" />
                                    <NumberInputIncrement />
                                </NumberInputGroup>
                            </NumberInput>
                        </div>

                        <div className="flex items-center justify-between">
                            <span className="text-2xl font-bold text-gray-900">${(numericPrice*amount).toFixed(2)}</span>
                            <button
                                type="button"
                                onClick={handleOrderClick}
                                className="rounded-lg bg-indigo-500 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-600 focus:outline-none cursor-pointer"
                            >
                                Order
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}