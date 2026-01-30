import React, { useEffect, useRef } from 'react';

const MagicCursor = () => {
  const cursorRef = useRef(null);
  const trailsRef = useRef([]);
  const lastTrailTime = useRef(0);

  useEffect(() => {
    let trails = [];

    const createBlueTrail = (x, y) => {
      const trail = document.createElement('div');
      trail.className = 'magic-blue-trail';
      trail.style.cssText = `
        position: fixed;
        left: ${x - 6}px;
        top: ${y - 6}px;
        width: 12px;
        height: 12px;
        background: radial-gradient(circle, rgba(59, 130, 246, 0.8) 0%, rgba(59, 130, 246, 0.4) 50%, transparent 100%);
        border-radius: 50%;
        pointer-events: none;
        z-index: 9998;
        animation: blueTrailFade 0.8s ease-out forwards;
        transform: scale(1);
        box-shadow: 0 0 10px rgba(59, 130, 246, 0.6), 0 0 20px rgba(59, 130, 246, 0.3);
      `;
      
      document.body.appendChild(trail);
      trails.push(trail);

      // Random sparkle effect
      if (Math.random() > 0.7) {
        const sparkle = document.createElement('div');
        sparkle.className = 'magic-sparkle';
        sparkle.style.cssText = `
          position: fixed;
          left: ${x + (Math.random() - 0.5) * 20}px;
          top: ${y + (Math.random() - 0.5) * 20}px;
          width: 3px;
          height: 3px;
          background: rgba(96, 165, 250, 1);
          border-radius: 50%;
          pointer-events: none;
          z-index: 9997;
          animation: sparkleAnimation 0.6s ease-out forwards;
        `;
        document.body.appendChild(sparkle);
        
        setTimeout(() => {
          if (sparkle.parentNode) {
            sparkle.parentNode.removeChild(sparkle);
          }
        }, 600);
      }

      // Remove trail after animation
      setTimeout(() => {
        if (trail.parentNode) {
          trail.parentNode.removeChild(trail);
        }
        trails = trails.filter(t => t !== trail);
      }, 800);

      // Limit trails for performance
      if (trails.length > 20) {
        const oldTrail = trails.shift();
        if (oldTrail && oldTrail.parentNode) {
          oldTrail.parentNode.removeChild(oldTrail);
        }
      }
    };

    const handleMouseMove = (e) => {
      if (cursorRef.current) {
        cursorRef.current.style.left = `${e.clientX}px`;
        cursorRef.current.style.top = `${e.clientY}px`;
      }

      // Create blue trail effect
      const now = Date.now();
      if (now - lastTrailTime.current > 30) { // Trail every 30ms for smooth effect
        createBlueTrail(e.clientX, e.clientY);
        lastTrailTime.current = now;
      }
    };

    const handleMouseDown = () => {
      if (cursorRef.current) {
        cursorRef.current.classList.add('click');
        // Create burst effect on click
        for (let i = 0; i < 8; i++) {
          setTimeout(() => {
            const rect = cursorRef.current.getBoundingClientRect();
            createBlueTrail(
              rect.left + rect.width / 2 + (Math.random() - 0.5) * 30,
              rect.top + rect.height / 2 + (Math.random() - 0.5) * 30
            );
          }, i * 20);
        }
      }
    };

    const handleMouseUp = () => {
      if (cursorRef.current) {
        cursorRef.current.classList.remove('click');
      }
    };

    document.addEventListener('mousemove', handleMouseMove, { passive: true });
    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('mouseup', handleMouseUp);

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('mouseup', handleMouseUp);
      
      // Clean up remaining trails
      trails.forEach(trail => {
        if (trail.parentNode) {
          trail.parentNode.removeChild(trail);
        }
      });
    };
  }, []);

  return (
    <div 
      ref={cursorRef}
      className="magic-cursor"
      style={{
        position: 'fixed',
        pointerEvents: 'none',
        zIndex: 9999,
        left: 0,
        top: 0,
        transform: 'translate(-50%, -50%)'
      }}
    />
  );
};

export default MagicCursor;
