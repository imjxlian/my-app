"use client";

import { animate, motion, useMotionValue } from "framer-motion";
import { useEffect, useRef } from "react";

const CANDLE_WIDTH = 20;
const CANDLE_GAP = 5;
const CANDLE_COLORS = {
    up: "#10B981",
    down: "#EF4444",
    wick: "#6B7280",
};

export const AnimatedCandle = ({
    candle,
    index,
    scaleY,
    previousCandle,
}: {
    candle: { open: number; high: number; low: number; close: number };
    index: number;
    scaleY: (price: number) => number;
    previousCandle?: { open: number; high: number; low: number; close: number };
}) => {
    const isUp = candle.close >= candle.open;
    const x = index * (CANDLE_WIDTH + CANDLE_GAP) + CANDLE_GAP;
    const isInitialMount = useRef(true);
    // initialYOpen is not currently used
    // const initialYOpen = useRef<number | null>(null);

    // Valeurs animées
    const yHigh = useMotionValue(0);
    const yLow = useMotionValue(0);
    const yOpen = useMotionValue(0);
    const yClose = useMotionValue(0);
    const candleY = useMotionValue(0);
    const candleHeight = useMotionValue(0);

    // Animation des valeurs
    useEffect(() => {
        const newYHigh = scaleY(candle.high);
        const newYLow = scaleY(candle.low);
        const newYOpen = scaleY(candle.open);
        const newYClose = scaleY(candle.close);
        const newCandleY = Math.min(newYOpen, newYClose);
        const newCandleHeight = Math.abs(newYClose - newYOpen) || 1;

        if (isInitialMount.current) {
            // Pour la première fois, on utilise la position précédente si disponible
            const startYOpen = previousCandle
                ? scaleY(previousCandle.close)
                : newYOpen;

            // Position initiale identique à la dernière bougie
            yHigh.set(startYOpen);
            yLow.set(startYOpen);
            yOpen.set(startYOpen);
            yClose.set(startYOpen);
            candleY.set(startYOpen);
            candleHeight.set(1); // Hauteur minimale

            // Animation vers la position finale
            const animateToFinalPosition = () => {
                animate(yHigh, newYHigh, { duration: 0.2 });
                animate(yLow, newYLow, { duration: 0.2 });
                animate(yOpen, newYOpen, { duration: 0.2 });
                animate(yClose, newYClose, { duration: 0.2 });
                animate(candleY, newCandleY, { duration: 0.2 });
                animate(candleHeight, newCandleHeight, { duration: 0.2 });
            };

            const timer = setTimeout(animateToFinalPosition, 0);
            isInitialMount.current = false;
            
            return () => clearTimeout(timer);
        } else {
            // Pour les mises à jour ultérieures, animation normale
            const animations = [
                animate(yHigh, newYHigh, { duration: 0.2 }),
                animate(yLow, newYLow, { duration: 0.2 }),
                animate(yOpen, newYOpen, { duration: 0.2 }),
                animate(yClose, newYClose, { duration: 0.2 }),
                animate(candleY, newCandleY, { duration: 0.2 }),
                animate(candleHeight, newCandleHeight, { duration: 0.2 })
            ];
            
            return () => {
                animations.forEach(animation => animation?.stop?.());
            };
        }
    }, [candle, scaleY, previousCandle, yHigh, yLow, yOpen, yClose, candleY, candleHeight]);

    const color = isUp ? CANDLE_COLORS.up : CANDLE_COLORS.down;

    return (
        <g>
            <motion.line
                x1={x + CANDLE_WIDTH / 2}
                y1={yHigh}
                x2={x + CANDLE_WIDTH / 2}
                y2={yLow}
                stroke={CANDLE_COLORS.wick}
                strokeWidth="1"
            />
            <motion.rect
                x={x}
                y={candleY}
                width={CANDLE_WIDTH}
                height={candleHeight}
                fill={color}
                stroke={color}
                strokeWidth="1"
                rx="4"
            />
        </g>
    );
};
