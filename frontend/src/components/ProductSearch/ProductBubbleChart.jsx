import React, { useState } from 'react';
import { useTheme } from '../../contexts/ThemeContext';
import { motion } from 'framer-motion';

const ProductBubbleChart = ({ product, index, onSelect, isSelected, onClick }) => {
  const { isDark } = useTheme();
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  
  // Determine bubble size based on relevance score
  const getBubbleSize = () => {
    const score = product.relevanceScore || 80;
    if (product.bubbleSize === 'large' || score >= 90) return { class: 'w-44 h-44 md:w-52 md:h-52', pixels: 176 };
    if (product.bubbleSize === 'medium' || score >= 80) return { class: 'w-36 h-36 md:w-44 md:h-44', pixels: 144 };
    return { class: 'w-28 h-28 md:w-36 md:h-36', pixels: 112 };
  };
  
  // Get border color and width based on match percentage
  const getBorderStyle = () => {
    const score = product.relevanceScore || 80;
    if (score >= 90) {
      return {
        color: 'border-green-500',
        ring: 'ring-green-500/50',
        width: 'border-4'
      };
    }
    if (score >= 80) {
      return {
        color: 'border-blue-500',
        ring: 'ring-blue-500/50',
        width: 'border-[3px]'
      };
    }
    return {
      color: 'border-cyan-500',
      ring: 'ring-cyan-500/50',
      width: 'border-2'
    };
  };

  // Color palette for bubbles - varied and vibrant
  const getColorGradient = () => {
    const colors = [
      'from-purple-400/30 to-pink-500/30 ring-purple-400/50',
      'from-blue-400/30 to-cyan-500/30 ring-blue-400/50',
      'from-green-400/30 to-emerald-500/30 ring-green-400/50',
      'from-orange-400/30 to-red-500/30 ring-orange-400/50',
      'from-indigo-400/30 to-purple-500/30 ring-indigo-400/50',
      'from-teal-400/30 to-blue-500/30 ring-teal-400/50',
      'from-rose-400/30 to-pink-500/30 ring-rose-400/50',
      'from-cyan-400/30 to-blue-600/30 ring-cyan-400/50',
      'from-amber-400/30 to-orange-500/30 ring-amber-400/50',
      'from-lime-400/30 to-green-500/30 ring-lime-400/50',
      'from-fuchsia-400/30 to-purple-600/30 ring-fuchsia-400/50',
      'from-sky-400/30 to-indigo-500/30 ring-sky-400/50',
    ];
    return colors[index % colors.length];
  };

  // Spread bubbles evenly across entire canvas - high scores more prominent
  const getInitialPosition = () => {
    const score = product.relevanceScore || 80;
    
    // High match products (90%+) - top half, well-spaced
    if (score >= 90) {
      const positions = [
        { x: 0, y: -220 },        // Top center
        { x: -280, y: -180 },     // Top left
        { x: 280, y: -180 },      // Top right
        { x: -380, y: -100 },     // Far left high
        { x: 380, y: -100 },      // Far right high
        { x: -180, y: -200 },     // Upper left
        { x: 180, y: -200 },      // Upper right
      ];
      return positions[index % positions.length];
    }
    
    // Medium match (80-89%) - middle area, spread wide
    if (score >= 80) {
      const positions = [
        { x: -350, y: 0 },        // Far left center
        { x: 350, y: 0 },         // Far right center
        { x: -400, y: 80 },       // Far left lower
        { x: 400, y: 80 },        // Far right lower
        { x: 0, y: -80 },         // Center high
        { x: -240, y: 40 },       // Mid left
        { x: 240, y: 40 },        // Mid right
        { x: -120, y: -20 },      // Upper mid left
        { x: 120, y: -20 },       // Upper mid right
      ];
      return positions[index % positions.length];
    }
    
    // Lower match (70-79%) - bottom and sides
    const positions = [
      { x: -380, y: 180 },      // Far left bottom
      { x: 380, y: 180 },       // Far right bottom
      { x: 0, y: 220 },         // Bottom center
      { x: -240, y: 200 },      // Lower left
      { x: 240, y: 200 },       // Lower right
      { x: -350, y: -200 },     // Far upper left
      { x: 350, y: -200 },      // Far upper right
      { x: -160, y: 120 },      // Mid lower left
      { x: 160, y: 120 },       // Mid lower right
    ];
    return positions[index % positions.length];
  };

  const initialPos = getInitialPosition();
  const bubbleSize = getBubbleSize();
  const borderStyle = getBorderStyle();

  // Handle tap (click without drag)
  const handleTap = (e) => {
    console.log('Bubble tapped:', product.name);
    if (onClick && !isDragging) {
      onClick();
    }
  };

  return (
    <motion.div
      drag
      dragMomentum={false}
      dragElastic={0.1}
      dragTransition={{ bounceStiffness: 300, bounceDamping: 20 }}
      dragConstraints={{
        top: -380,
        left: -480,
        right: 480,
        bottom: 380,
      }}
      onDragStart={(event, info) => {
        setIsDragging(true);
        setDragStart({ x: info.point.x, y: info.point.y });
      }}
      onDragEnd={(event, info) => {
        const dragDistance = Math.sqrt(
          Math.pow(info.point.x - dragStart.x, 2) + 
          Math.pow(info.point.y - dragStart.y, 2)
        );
        
        // Reset dragging state after a short delay
        setTimeout(() => setIsDragging(false), 200);
      }}
      onTap={handleTap}
      initial={{ 
        scale: 0, 
        opacity: 0,
      }}
      animate={{ 
        scale: 1, 
        opacity: 1,
        x: initialPos.x,
        y: initialPos.y
      }}
      whileHover={{ 
        scale: 1.1,
        transition: { duration: 0.2 }
      }}
      whileDrag={{
        scale: 1.15,
        zIndex: 1000,
        cursor: 'grabbing'
      }}
      transition={{
        type: "spring",
        stiffness: 200,
        damping: 25,
        delay: index * 0.04
      }}
      className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 cursor-grab"
      style={{ 
        zIndex: isSelected ? 100 : 10,
      }}
    >
      <div
        className={`
          ${bubbleSize.class}
          bg-gradient-to-br ${isDark ? getColorGradient() : 'from-white to-gray-50'}
          ${isSelected ? 'ring-4 ring-offset-2 ' + borderStyle.ring : 'ring-2 ' + borderStyle.ring}
          rounded-full cursor-pointer
          flex flex-col items-center justify-center p-4
          backdrop-blur-md
          shadow-xl hover:shadow-2xl
          transition-all duration-300
          relative overflow-visible
          group
          ${borderStyle.width} ${borderStyle.color}
        `}
      >
        {/* Animated glow effect */}
        <div className={`
          absolute inset-0 rounded-full overflow-hidden
          bg-gradient-to-br from-cyan-400/0 to-blue-500/0
          group-hover:from-cyan-400/20 group-hover:to-blue-500/20
          transition-all duration-500
        `} />

        {/* Floating particles */}
        <div className="absolute inset-0 overflow-hidden rounded-full">
          {[...Array(3)].map((_, i) => (
            <motion.div
              key={i}
              className="absolute w-1 h-1 bg-cyan-400 rounded-full"
              animate={{
                y: [0, -20, 0],
                x: [0, i % 2 === 0 ? 10 : -10, 0],
                opacity: [0, 1, 0]
              }}
              transition={{
                duration: 2 + i,
                repeat: Infinity,
                delay: i * 0.5
              }}
              style={{
                left: `${30 + i * 20}%`,
                top: '50%'
              }}
            />
          ))}
        </div>

        {/* Product logo and name */}
        <div className="relative z-10 flex flex-col items-center justify-center gap-2 w-full">
          {/* Logo container with proper sizing */}
          <div className="flex items-center justify-center w-full">
            {product.logo ? (
              <div className="relative w-16 h-16 md:w-20 md:h-20 bg-white/80 dark:bg-gray-800/80 rounded-xl p-2 shadow-md">
                <img
                  src={product.logo}
                  alt={product.name}
                  className="w-full h-full object-contain"
                  onError={(e) => {
                    e.target.parentElement.innerHTML = `
                      <div class="w-full h-full bg-gradient-to-br from-cyan-500 to-blue-600 rounded-lg flex items-center justify-center">
                        <svg class="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                        </svg>
                      </div>
                    `;
                  }}
                />
              </div>
            ) : (
              <div className="w-16 h-16 md:w-20 md:h-20 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-xl flex items-center justify-center shadow-md">
                <svg className="w-8 h-8 md:w-10 md:h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
              </div>
            )}
          </div>

          {/* Product name */}
          <div className="text-center px-2 w-full">
            <p className={`
              text-xs md:text-sm font-bold
              ${isDark ? 'text-white drop-shadow-lg' : 'text-gray-900'}
              line-clamp-2
              leading-tight
            `}>
              {product.name}
            </p>
          </div>
        </div>

        {/* Relevance score badge - Prominent Badge Bubble */}
        {product.relevanceScore && (
          <motion.div
            initial={{ scale: 0, rotate: -180 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ delay: 0.2, type: "spring", bounce: 0.6 }}
            className={`
              absolute -top-4 -right-4 z-50
              w-16 h-16 rounded-full
              ${product.relevanceScore >= 90 ? 'bg-gradient-to-br from-green-400 to-emerald-600' : 
                product.relevanceScore >= 80 ? 'bg-gradient-to-br from-blue-400 to-indigo-600' : 
                'bg-gradient-to-br from-cyan-400 to-blue-600'}
              text-white font-black
              shadow-2xl border-4 border-white
              flex flex-col items-center justify-center
              group-hover:scale-110 transition-transform duration-300
              pointer-events-none
            `}
          >
            <div className="flex flex-col items-center">
              <span className="text-xl leading-none">{product.relevanceScore}</span>
              <span className="text-[10px] font-bold leading-none mt-0.5">MATCH</span>
            </div>
            {/* Pulsing ring */}
            <motion.div
              animate={{
                scale: [1, 1.4, 1],
                opacity: [0.5, 0, 0.5]
              }}
              transition={{
                duration: 2,
                repeat: Infinity,
                ease: "easeInOut"
              }}
              className={`
                absolute inset-0 rounded-full pointer-events-none
                ${product.relevanceScore >= 90 ? 'bg-green-400' : 
                  product.relevanceScore >= 80 ? 'bg-blue-400' : 
                  'bg-cyan-400'}
              `}
            />
          </motion.div>
        )}

        {/* Selected checkmark */}
        {isSelected && (
          <motion.div
            initial={{ scale: 0, rotate: -180 }}
            animate={{ scale: 1, rotate: 0 }}
            className="absolute -bottom-2 -right-2 w-8 h-8 bg-green-500 rounded-full flex items-center justify-center shadow-lg"
          >
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
            </svg>
          </motion.div>
        )}
      </div>
    </motion.div>
  );
};

export default ProductBubbleChart;
