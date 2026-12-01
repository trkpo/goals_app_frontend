import { useEffect, useState } from 'react';

export const formatCooldown = (totalSeconds: number) => {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
};

export const useRetryCooldown = () => {
  const [secondsLeft, setSecondsLeft] = useState(0);

  useEffect(() => {
    if (secondsLeft <= 0) {
      return;
    }

    const timer = window.setInterval(() => {
      setSecondsLeft((current) => Math.max(0, current - 1));
    }, 1000);

    return () => {
      window.clearInterval(timer);
    };
  }, [secondsLeft]);

  const start = (seconds?: number) => {
    if (seconds && seconds > 0) {
      setSecondsLeft(seconds);
    }
  };

  return {
    secondsLeft,
    start,
    isBlocked: secondsLeft > 0,
  };
};
