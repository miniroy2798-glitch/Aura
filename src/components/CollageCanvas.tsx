import React, { useRef } from 'react';
import { CollageLayout } from '../types';
import { motion } from 'framer-motion';

interface CollageCanvasProps {
  layout: CollageLayout | null;
  images: string[];
  canvasRef?: React.RefObject<HTMLDivElement | null>;
}

const DOODLES: Record<string, React.FC<{ color?: string }>> = {
  star: ({ color = '#000' }) => (
    <svg viewBox="0 0 100 100" className="w-12 h-12 overflow-visible" fill="none" stroke={color} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M50 10 L60 40 L90 50 L60 60 L50 90 L40 60 L10 50 L40 40 Z" fill={color} fillOpacity="0.8"/>
    </svg>
  ),
  sparkle: ({ color = '#000' }) => (
    <svg viewBox="0 0 100 100" className="w-10 h-10 overflow-visible" fill="none" stroke={color} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M50 10 C50 40, 60 50, 90 50 C60 50, 50 60, 50 90 C50 60, 40 50, 10 50 C40 50, 50 40, 50 10" />
    </svg>
  ),
  heart: ({ color = '#000' }) => (
    <svg viewBox="0 0 100 100" className="w-12 h-12 overflow-visible" fill="none" stroke={color} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M50 85 C50 85, 10 60, 10 30 C10 15, 25 10, 35 15 C45 20, 50 35, 50 35 C50 35, 55 20, 65 15 C75 10, 90 15, 90 30 C90 60, 50 85, 50 85 Z" fill={color} fillOpacity="0.2"/>
    </svg>
  ),
  swirl: ({ color = '#000' }) => (
    <svg viewBox="0 0 100 100" className="w-10 h-10 overflow-visible" fill="none" stroke={color} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10 90 C30 90, 80 80, 80 50 C80 20, 30 20, 30 50 C30 70, 60 70, 60 50" strokeDasharray="3 4"/>
    </svg>
  ),
  flower: ({ color = '#000' }) => (
    <svg viewBox="0 0 100 100" className="w-12 h-12 overflow-visible" fill="none" stroke={color} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M50 50 C70 30, 90 50, 50 50 C90 50, 70 70, 50 50 C50 90, 30 70, 50 50 C10 50, 30 30, 50 50 C30 10, 50 30, 50 50 C70 10, 50 30, 50 50Z" />
      <circle cx="50" cy="50" r="10" fill={color}/>
    </svg>
  ),
  arrow: ({ color = '#000' }) => (
    <svg viewBox="0 0 100 100" className="w-12 h-12 overflow-visible" fill="none" stroke={color} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10 50 C40 30, 60 40, 85 20 M70 15 L85 20 L75 35" />
    </svg>
  ),
  scribble: ({ color = '#000' }) => (
    <svg viewBox="0 0 100 100" className="w-12 h-12 overflow-visible" fill="none" stroke={color} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10 80 L30 20 L50 90 L70 10 L90 70" />
    </svg>
  )
};

export function CollageCanvas({ layout, images, canvasRef }: CollageCanvasProps) {
  if (!layout) return null;

  return (
    <div
      ref={canvasRef}
      className="relative w-full max-w-[800px] aspect-square rounded-xl shadow-2xl overflow-hidden mx-auto transition-colors duration-700"
      style={{ backgroundColor: layout.backgroundColor || '#fdfbf7' }}
    >
      <div className="absolute inset-0 opacity-20 pointer-events-none mix-blend-multiply flex items-center justify-center">
        <div className="w-full h-full bg-[radial-gradient(#000000_1px,transparent_1px)] [background-size:20px_20px] opacity-10"></div>
      </div>
      
      {layout.items.map((item, i) => {
        if (item.type === 'image' && item.index !== undefined && images[item.index]) {
          const isGrid = item.width && item.height && layout.layoutStyle !== 'scrapbook' && layout.layoutStyle !== 'polaroid';
          const isPolaroid = layout.layoutStyle === 'polaroid' || (!isGrid && !layout.layoutStyle);
          const isScrapbook = layout.layoutStyle === 'scrapbook';
          
          let containerClasses = "absolute will-change-transform ";
          let imageClasses = "block ";
          
          if (isGrid) {
            containerClasses += "overflow-hidden";
            imageClasses += "w-full h-full object-cover";
          } else if (isPolaroid) {
            containerClasses += "shadow-xl bg-white p-3 sm:p-4 pb-8 sm:pb-12 border border-stone-100";
            imageClasses += "max-w-[140px] max-h-[140px] sm:max-w-[220px] sm:max-h-[220px] rounded-[2px]";
          } else if (isScrapbook) {
            containerClasses += "shadow-lg p-2 bg-white border border-stone-200 rounded-[4px]";
            imageClasses += "max-w-[150px] max-h-[150px] sm:max-w-[240px] sm:max-h-[240px] rounded-[2px]";
          }

          return (
            <motion.div
              key={i}
              initial={{ opacity: 0, scale: 0.8, rotate: item.rotation - 10 }}
              animate={{ opacity: 1, scale: item.scale, rotate: item.rotation }}
              transition={{ delay: i * 0.1, type: 'spring', stiffness: 200, damping: 20 }}
              className={containerClasses}
              style={{
                left: `${(item.x / 800) * 100}%`,
                top: `${(item.y / 800) * 100}%`,
                width: isGrid ? `${(item.width! / 800) * 100}%` : undefined,
                height: isGrid ? `${(item.height! / 800) * 100}%` : undefined,
                x: '-50%',
                y: '-50%',
                zIndex: item.zIndex
              }}
            >
              {isPolaroid && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 w-20 h-6 bg-stone-200/50 backdrop-blur-sm shadow-sm" style={{ transform: `rotate(${i % 2 === 0 ? '3deg' : '-4deg'})` }}></div>
              )}
              <img
                src={images[item.index]}
                alt="Memory"
                className={imageClasses}
                crossOrigin="anonymous"
              />
            </motion.div>
          );
        } else if (item.type === 'doodle' && (item.doodleName || item.emoji)) {
          const DoodleComponent = item.doodleName ? DOODLES[item.doodleName] : null;
          return (
            <motion.div
              key={i}
              initial={{ opacity: 0, scale: 0 }}
              animate={{ opacity: 1, scale: item.scale, rotate: item.rotation }}
              transition={{ delay: layout.items.length * 0.05 + i * 0.1, type: 'spring' }}
              className="absolute select-none overflow-visible mix-blend-multiply"
              style={{
                left: `${(item.x / 800) * 100}%`,
                top: `${(item.y / 800) * 100}%`,
                x: '-50%',
                y: '-50%',
                zIndex: item.zIndex
              }}
            >
              {DoodleComponent ? <DoodleComponent color={item.color} /> : <span className="text-4xl sm:text-6xl">{item.emoji}</span>}
            </motion.div>
          );
        }
        return null;
      })}
    </div>
  );
}
