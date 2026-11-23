// "use client";
// import { cn } from "@/lib/utils";
// import { motion } from "motion/react";
// import React from "react";

// export const Meteors = ({
//   number,
//   className
// }) => {
//   const meteors = new Array(number || 20).fill(true);
//   return (
//     <motion.div
//       initial={{ opacity: 0 }}
//       animate={{ opacity: 1 }}
//       transition={{ duration: 0.5 }}>
//       {meteors.map((el, idx) => {
//         const meteorCount = number || 20;
//         // Calculate position to evenly distribute meteors across container width
//         const position = idx * (800 / meteorCount) - 400; // Spread across 800px range, centered

//         return (
//           <span
//             key={"meteor" + idx}
//             className={cn(
//               "animate-meteor-effect absolute h-0.5 w-0.5 rotate-[45deg] rounded-[9999px] bg-slate-500 shadow-[0_0_0_1px_#ffffff10]",
//               "before:absolute before:top-1/2 before:h-[1px] before:w-[50px] before:-translate-y-[50%] before:transform before:bg-gradient-to-r before:from-[#64748b] before:to-transparent before:content-['']",
//               className
//             )}
//             style={{
//               top: "-40px", // Start above the container
//               left: position + "px",
//               animationDelay: Math.random() * 5 + "s", // Random delay between 0-5s
//               animationDuration: Math.floor(Math.random() * (10 - 5) + 5) + "s", // Keep some randomness in duration
//             }}></span>
//         );
//       })}
//     </motion.div>
//   );
// };










"use client";
import { cn } from "@/lib/utils";
import { motion } from "motion/react";
import React from "react";

export const Meteors = ({
  number = 20,
  className,
}) => {
  const meteors = new Array(number).fill(true);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {meteors.map((_, idx) => {
        // Spread evenly from ~0% to ~95% of the container's width
        const basePercent = (idx / Math.max(number, 1)) * 95;
        const jitter = (Math.random() - 0.5) * 6;
        const leftPercent = Math.min(Math.max(basePercent + jitter, 0), 98);

        return (
          <span
            key={"meteor" + idx}
            className={cn(
              "animate-meteor-effect absolute h-0.5 w-0.5 rotate-[45deg] rounded-[9999px] bg-slate-500 shadow-[0_0_0_1px_#ffffff10]",
              "before:absolute before:top-1/2 before:h-[1px] before:w-[50px] before:-translate-y-[50%] before:transform before:bg-gradient-to-r before:from-[#64748b] before:to-transparent before:content-['']",
              className
            )}
            style={{
              top: "-40px",
              left: `${leftPercent}%`,
              animationDelay: `${(Math.random() * 5).toFixed(2)}s`,
              animationDuration: `${Math.floor(Math.random() * (10 - 5) + 5)}s`,
            }}
          />
        );
      })}
    </motion.div>
  );
};