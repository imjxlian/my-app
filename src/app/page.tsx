"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useEffect, useState } from "react";
import { AnimatedCandle } from "./components/AnimatedCandle";
import { CurrentPriceLine } from "./components/CurrentPriceLine";

function driftPrice(
    price: number,
    DRIFT_MIN = -0.02,
    DRIFT_MAX = 0.03,
    BIG_MOVE_CHANCE = 0.125,
    BIG_MOVE_MIN = 0.15,
    BIG_MOVE_MAX = 0.25,
    GOD_CANDLE_CHANCE = 0.00001,
    GOD_CANDLE_MOVE = 10.0,
    STARTING_PRICE = 1.0,
    randFn = Math.random
) {
    if (!randFn) {
        console.error(
            "CRITICAL ERROR: No random function provided to driftPrice"
        );
        return price;
    }

    let change = 0;

    if (randFn() < GOD_CANDLE_CHANCE && price <= 100 * STARTING_PRICE) {
        return price * GOD_CANDLE_MOVE;
    }

    if (randFn() < BIG_MOVE_CHANCE) {
        const moveSize =
            BIG_MOVE_MIN + randFn() * (BIG_MOVE_MAX - BIG_MOVE_MIN);
        change = randFn() > 0.5 ? moveSize : -moveSize;
    } else {
        const drift = DRIFT_MIN + randFn() * (DRIFT_MAX - DRIFT_MIN);
        const volatility = 0.005 * Math.min(10, Math.sqrt(price));
        change = drift + volatility * (2 * randFn() - 1);
    }

    const newPrice = price * (1 + change);
    return newPrice < 0 ? 0 : newPrice;
}

function calculateNiceStep(min: number, max: number) {
    const range = max - min;
    const roughStep = range / 5;
    const exponent = Math.floor(Math.log10(roughStep));
    const factor = roughStep / Math.pow(10, exponent);

    let niceFactor;
    if (factor < 1.5) niceFactor = 1;
    else if (factor < 3) niceFactor = 2;
    else if (factor < 7) niceFactor = 5;
    else niceFactor = 10;

    return niceFactor * Math.pow(10, exponent);
}

export default function Home() {
    const [prices, setPrices] = useState<number[]>([]);
    const [candles, setCandles] = useState<
        Array<{ open: number; high: number; low: number; close: number }>
    >([]);
    const [isRunning, setIsRunning] = useState(false);
    const [currentPrice, setCurrentPrice] = useState<number | null>(null);
    const [yScale, setYScale] = useState({ min: 0.5, max: 2.0 });

    const CANDLE_WIDTH = 20;
    const CANDLE_GAP = 5;
    const CHART_HEIGHT = 400;
    const CHART_PADDING = 20;

    // Generate initial data
    useEffect(() => {
        setPrices([]);
    }, []);

    // Process prices into candles
    const processCandles = useCallback((prices: number[]) => {
        const result = [];
        let lastClose = prices[0] || 0;

        for (let i = 0; i < prices.length; i += 5) {
            const group = prices.slice(i, i + 5);
            if (group.length > 0) {
                const open = lastClose;
                const close = group[group.length - 1];
                const high = Math.max(open, ...group, close);
                const low = Math.min(open, ...group, close);

                result.push({ open, high, low, close });
                lastClose = close;
            }
        }
        return result;
    }, []);

    // Update candles when prices change
    useEffect(() => {
        if (prices.length > 0) {
            setCandles(processCandles(prices));
        }
    }, [prices, processCandles]);

    // Simulate real-time updates
    // Dans le useEffect qui gère les mises à jour de prix
    useEffect(() => {
        if (!isRunning) return;

        const interval = setInterval(() => {
            const lastPrice = prices[prices.length - 1] || 1; // Commence à 1
            const newPrice = driftPrice(
                lastPrice,
                -0.02,
                0.03,
                0.125,
                0.15,
                0.25,
                0.00001,
                10.0,
                1.0,
                Math.random
            );

            setPrices((prev) => [...prev.slice(-1000), newPrice]);
            setCurrentPrice(newPrice);
        }, 200);

        return () => clearInterval(interval);
    }, [isRunning, prices]);

    // Find min and max prices for scaling
    const allPrices = candles.flatMap((candle) => [candle.high, candle.low]);

    // Scale function to map price to y-coordinate
    const scaleY = useCallback(
        (price: number) => {
            const { min, max } = yScale;
            const range = max - min || 1;
            const boundedPrice = Math.max(min, Math.min(max, price));

            return (
                CHART_HEIGHT -
                CHART_PADDING -
                ((boundedPrice - min) / range) *
                    (CHART_HEIGHT - CHART_PADDING * 2)
            );
        },
        [yScale]
    );

    useEffect(() => {
        if (candles.length > 0) {
            const allPrices = candles.flatMap((c) => [c.high, c.low]);
            const dataMin = Math.min(...allPrices);
            const dataMax = Math.max(...allPrices);

            // Ajouter une marge de 10%
            const range = dataMax - dataMin;
            const margin = range * 0.1;

            // Définir les valeurs min/max avec des limites
            let newMin = Math.max(0.1, dataMin - margin);
            let newMax = Math.max(2.0, dataMax + margin);

            // Si la plage est trop petite, on centre autour de 1.25x
            if (newMax - newMin < 1.5) {
                const center = 1.25;
                newMin = Math.min(center - 0.75, 0.5);
                newMax = Math.max(center + 0.75, 2.0);
            }

            setYScale({
                min: newMin,
                max: newMax,
            });
        }
    }, [candles]);

    // Generate Y-axis labels
    // These constants are not currently used
    // const Y_AXIS_WIDTH = 50;
    // const numTicks = 5;
    const generateYAxisTicks = () => {
        const { min, max } = yScale;

        const step = calculateNiceStep(min, max);

        const ticks: number[] = [];
        let current = Math.ceil(min / step) * step;

        while (current <= max) {
            ticks.push(current);
            current += step;
        }

        if (ticks.length < 2) {
            const mid = (min + max) / 2;
            ticks.push(mid);
        }
        const fixedTicks = [0.5, 1.0, 1.5, 2.0];
        fixedTicks.forEach((tick) => {
            if (tick >= min && tick <= max && !ticks.includes(tick)) {
                ticks.push(tick);
            }
        });

        return ticks
            .sort((a, b) => b - a)
            .map((price) => ({
                price: price % 1 === 0 ? `${price}x` : `${price.toFixed(1)}x`,
                y: scaleY(price),
            }));
    };

    // This function is not currently used
    // function niceNum(range: number, round: boolean) {
    //     const exponent = Math.floor(Math.log10(range));
    //     const fraction = range / Math.pow(10, exponent);
    //     let niceFraction;

    //     if (round) {
    //         if (fraction < 1.5) niceFraction = 1;
    //         else if (fraction < 3) niceFraction = 2;
    //         else if (fraction < 7) niceFraction = 5;
    //         else niceFraction = 10;
    //     } else {
    //         if (fraction <= 1) niceFraction = 1;
    //         else if (fraction <= 2) niceFraction = 2;
    //         else if (fraction <= 5) niceFraction = 5;
    //         else niceFraction = 10;
    //     }

    //     return niceFraction * Math.pow(10, exponent);
    // }

    const yAxisTicks = generateYAxisTicks();

    return (
        <div className="p-4">
            <div className="flex justify-between items-center mb-4">
                <h1 className="text-2xl font-bold">
                    Real-time Candlestick Chart
                </h1>
                <motion.button
                    onClick={() => setIsRunning(!isRunning)}
                    className={`px-4 py-2 rounded-md ${
                        isRunning
                            ? "bg-red-500 hover:bg-red-600"
                            : "bg-green-500 hover:bg-green-600"
                    } text-white`}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                >
                    {isRunning ? "Stop" : "Start"}
                </motion.button>
            </div>

            <div className="flex items-start relative">
                {/* Dans le JSX, remplacez la partie Y-axis par : */}
                <div className="flex flex-col justify-between h-[400px] pr-2 text-xs text-gray-500">
                    {generateYAxisTicks().map((tick, i) => (
                        <div
                            key={i}
                            className="relative"
                            style={{
                                position: "absolute",
                                top: `${((tick.y - 8) / CHART_HEIGHT) * 100}%`, // Ajustez le -8 pour l'alignement vertical
                                transform: "translateY(-50%)",
                                width: "100%",
                                textAlign: "right",
                                paddingRight: "8px",
                            }}
                        >
                            {tick.price}
                        </div>
                    ))}
                </div>
                {/* Chart */}
                <div className="border rounded-md p-4 bg-white flex-1 overflow-x-auto">
                    <svg
                        width={
                            candles.length * (CANDLE_WIDTH + CANDLE_GAP) +
                            CANDLE_GAP
                        }
                        height={CHART_HEIGHT}
                        viewBox={`0 0 ${
                            candles.length * (CANDLE_WIDTH + CANDLE_GAP) +
                            CANDLE_GAP
                        } ${CHART_HEIGHT}`}
                        preserveAspectRatio="none"
                    >
                        {/* Grid lines */}
                        {yAxisTicks.map((tick, i) => (
                            <motion.line
                                key={`grid-${i}`}
                                x1="0"
                                y1={tick.y}
                                x2={
                                    candles.length *
                                        (CANDLE_WIDTH + CANDLE_GAP) +
                                    CANDLE_GAP
                                }
                                y2={tick.y}
                                stroke="#E5E7EB"
                                strokeWidth="1"
                                strokeDasharray="2 2"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                transition={{ delay: i * 0.1 }}
                            />
                        ))}

                        {/* Candles */}
                        <AnimatePresence>
                            {candles.map((candle, index) => (
                                <AnimatedCandle
                                    key={index}
                                    candle={candle}
                                    index={index}
                                    scaleY={scaleY}
                                    previousCandle={
                                        index > 0
                                            ? candles[index - 1]
                                            : undefined
                                    }
                                />
                            ))}
                        </AnimatePresence>

                        <CurrentPriceLine
                            currentPrice={currentPrice}
                            scaleY={scaleY}
                            chartWidth={
                                candles.length * (CANDLE_WIDTH + CANDLE_GAP) +
                                CANDLE_GAP
                            }
                        />
                    </svg>
                </div>
            </div>
        </div>
    );
}
