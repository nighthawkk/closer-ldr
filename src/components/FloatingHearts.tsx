import React from 'react';

export interface HeartBurstItem {
  id: string;
  emoji: string;
  left: number;
  size: number;
  delay: number;
}

export const FloatingHearts: React.FC<{ items: HeartBurstItem[] }> = ({ items }) => {
  if (items.length === 0) return null;
  return (
    <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
      {items.map((item) => (
        <span
          key={item.id}
          className="animate-float-up fixed bottom-24 select-none"
          style={{
            left: `${item.left}%`,
            fontSize: `${item.size}px`,
            animationDelay: `${item.delay}ms`,
          }}
        >
          {item.emoji}
        </span>
      ))}
    </div>
  );
};
