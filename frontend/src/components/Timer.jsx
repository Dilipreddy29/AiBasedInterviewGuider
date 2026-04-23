import { useState, useEffect, useRef } from 'react';

const Timer = ({ duration = 60, onTimeUp, isRunning = true, size = 80 }) => {
    const [timeLeft, setTimeLeft] = useState(duration);
    const intervalRef = useRef(null);
    const onTimeUpRef = useRef(onTimeUp);

    // Keep latest callback in a ref — prevents recreating the interval on every parent re-render
    useEffect(() => {
        onTimeUpRef.current = onTimeUp;
    }, [onTimeUp]);

    // FIX: Reset timeLeft AND clear the running interval when duration changes.
    // Without this, the old interval continues after a key-based remount between questions.
    useEffect(() => {
        if (intervalRef.current) {
            clearInterval(intervalRef.current);
            intervalRef.current = null;
        }
        setTimeLeft(duration);
    }, [duration]);

    useEffect(() => {
        if (!isRunning) {
            if (intervalRef.current) {
                clearInterval(intervalRef.current);
                intervalRef.current = null;
            }
            return;
        }

        if (intervalRef.current) clearInterval(intervalRef.current);

        intervalRef.current = setInterval(() => {
            setTimeLeft((prev) => {
                if (prev <= 1) {
                    clearInterval(intervalRef.current);
                    intervalRef.current = null;
                    // setTimeout prevents state update collision with the interval callback
                    setTimeout(() => { onTimeUpRef.current?.(); }, 0);
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);

        return () => {
            if (intervalRef.current) {
                clearInterval(intervalRef.current);
                intervalRef.current = null;
            }
        };
    }, [isRunning]);

    const minutes     = Math.floor(timeLeft / 60);
    const seconds     = timeLeft % 60;
    const progress    = duration > 0 ? (timeLeft / duration) * 100 : 0;
    const circumference = 2 * Math.PI * 42;

    const getStrokeColor = () => {
        if (progress > 50) return '#C6A769';
        if (progress > 25) return '#E0C48F';
        return '#f87171';
    };

    const getTextColor = () => {
        if (progress > 50) return 'text-white';
        if (progress > 25) return 'text-yellow-300';
        return 'text-red-400';
    };

    return (
        <div className="flex flex-col items-center relative">
            <div className="relative" style={{ width: size, height: size }}>
                <svg className="transform -rotate-90 w-full h-full" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r="42" stroke="rgba(198,167,105,0.1)" strokeWidth="6" fill="none" />
                    <circle
                        cx="50" cy="50" r="42"
                        stroke={getStrokeColor()}
                        strokeWidth="6"
                        fill="none"
                        strokeLinecap="round"
                        strokeDasharray={circumference}
                        strokeDashoffset={circumference * (1 - progress / 100)}
                        style={{ transition: 'stroke-dashoffset 1s linear, stroke 0.3s ease' }}
                    />
                </svg>
                <div className={`absolute inset-0 flex items-center justify-center font-mono font-bold ${size <= 60 ? 'text-sm' : 'text-lg'} ${getTextColor()}`}>
                    {minutes}:{seconds.toString().padStart(2, '0')}
                </div>
            </div>
            {timeLeft <= 10 && timeLeft > 0 && (
                <span className="text-red-500 text-[9px] uppercase font-bold tracking-tighter mt-1 animate-pulse whitespace-nowrap">
                    Low Time
                </span>
            )}
        </div>
    );
};

export default Timer;
