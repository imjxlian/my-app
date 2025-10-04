"use client";

import { motion, useMotionValue, animate } from "framer-motion";
import { useEffect } from "react";

interface CurrentPriceLineProps {
    currentPrice: number | null;
    scaleY: (price: number) => number;
    chartWidth: number;
}

export const CurrentPriceLine = ({
    currentPrice,
    scaleY,
    chartWidth,
}: CurrentPriceLineProps) => {
    const y = useMotionValue(0);
    const textY = useMotionValue(0);

    useEffect(() => {
        if (currentPrice !== null) {
            const newY = scaleY(currentPrice);
            animate(y, newY, { duration: 0.2 });
            animate(textY, newY - 15, { duration: 0.2 }); // 15px above the line
        }
    }, [currentPrice, scaleY, y, textY]);

    if (currentPrice === null) return null;

    return (
        <>
            <motion.line
                x1={0}
                y1={y}
                x2={chartWidth}
                y2={y}
                stroke="#3B82F6"
                strokeWidth="1"
                strokeDasharray="4 2"
                strokeOpacity="0.7"
            />
            <motion.foreignObject
                x={chartWidth - 70}
                y={textY}
                width={60}
                height={20}
                style={{ overflow: "visible" }}
            >
                <div
                    style={{
                        background: "rgba(59, 130, 246, 0.1)",
                        borderRadius: "4px",
                        padding: "2px 6px",
                        fontSize: "10px",
                        color: "#3B82F6",
                        fontWeight: "bold",
                        textAlign: "center",
                        width: "fit-content",
                    }}
                >
                    {currentPrice.toFixed(2)}
                </div>
            </motion.foreignObject>
        </>
    );
};
