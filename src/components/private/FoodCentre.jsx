import Biryani from "@/assets/biryani.jpg";
import Bread from "@/assets/bread.jpg";
import Tea from "@/assets/tea.jpg";
import Coffee from "@/assets/coffee.jpg";
import Pizza from "@/assets/pizza.jpg";
import Cookies from "@/assets/cookies.jpg";
import Croissant from "@/assets/croissant.jpg";
import Burger from "@/assets/burger.jpg";
import { StickyBanner } from "../ui/sticky-banner";

import { useState } from 'react';
import FoodAddToCart from '@/components/private/FoodAddToCart';

const FOOD_ITEMS = [
  { id: 1, category: "Main Course", name: "Biryani", price: "$16.00", image: Biryani },
  { id: 2, category: "Breakfast", name: "Bread", price: "$21.15", image: Bread },
  { id: 3, category: "Starter", name: "Tea", price: "$12.00", image: Tea },
  { id: 4, category: "Starter", name: "Coffee", price: "$18.40", image: Coffee },
  { id: 5, category: "Main Course", name: "Pizza", price: "$16.00", image: Pizza },
  { id: 6, category: "Starter", name: "Cookies", price: "$21.15", image: Cookies },
  { id: 7, category: "Starter", name: "Croissant", price: "$12.00", image: Croissant },
  { id: 8, category: "Main Course", name: "Burger", price: "$18.40", image: Burger },
];



export default function FoodCentre() {

  const closeModal = () => setSelectedItem(null);

  const handleConfirmOrder = () => {
    if (!selectedItem) return;
    onOrderItem?.(selectedItem);
    closeModal();
  };
  
  const [selectedItem, setSelectedItem] = useState(null);

  return (
    <section className="text-gray-600 body-font">
      <StickyBanner className="bg-linear-to-b from-orange-500 to-orange-600">
        <p className="mx-0 max-w-[90%] text-white drop-shadow-md">
          Order the food you crave the most.{" "}
          <a href="/dashboard" className="transition duration-200 hover:underline">
            Return to Home
          </a>
        </p>
      </StickyBanner>

      <div className="container px-5 py-24 mx-auto">
        <div className="flex flex-wrap -m-4">
          {FOOD_ITEMS.map((item) => (
            <div key={item.id} className="lg:w-1/4 md:w-1/2 p-4 w-full">
              <a
                href={`#food-${item.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  setSelectedItem(item);
                }}
                className="block relative h-48 rounded overflow-hidden hover:cursor-pointer">
                <img
                  alt={item.name}
                  loading="lazy"
                  decoding="async"
                  className="object-cover object-center w-full h-full block"
                  src={item.image}
                />
              </a>
              <div className="mt-4">
                <h3 className="text-gray-500 text-xs tracking-widest title-font mb-1">
                  {item.category}
                </h3>
                <h2 className="text-gray-900 title-font text-lg font-medium">
                  {item.name}
                </h2>
                <p className="mt-1">{item.price}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
      {selectedItem && (
        <FoodAddToCart
          id={selectedItem.id}
          category={selectedItem.category}
          name={selectedItem.name}
          price={selectedItem.price}
          image={selectedItem.image}
          onClose={() => setSelectedItem(null)}
        />
      )
      }
    </section>
  );
}