
import React from 'react';

const FlameBackground = () => {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none opacity-20">
      <div className="flame-container">
        {/* Multiple flame elements for a more natural look */}
        <div className="flame flame-1"></div>
        <div className="flame flame-2"></div>
        <div className="flame flame-3"></div>
        <div className="flame flame-4"></div>
        <div className="flame flame-5"></div>
      </div>
      
      <style jsx>{`
        .flame-container {
          position: absolute;
          bottom: -50px;
          left: 0;
          right: 0;
          height: 100%;
          display: flex;
          justify-content: space-around;
          align-items: flex-end;
        }
        
        .flame {
          width: 40px;
          height: 80px;
          background: linear-gradient(
            45deg,
            hsl(var(--primary)) 0%,
            hsl(var(--accent)) 30%,
            transparent 70%
          );
          border-radius: 50% 50% 50% 50% / 60% 60% 40% 40%;
          animation: flicker 2s ease-in-out infinite alternate;
          transform-origin: bottom center;
          filter: blur(1px);
        }
        
        .flame-1 {
          animation-delay: 0s;
          animation-duration: 2.5s;
          left: 10%;
        }
        
        .flame-2 {
          animation-delay: 0.5s;
          animation-duration: 2s;
          left: 30%;
          height: 90px;
        }
        
        .flame-3 {
          animation-delay: 1s;
          animation-duration: 2.2s;
          left: 50%;
          height: 70px;
        }
        
        .flame-4 {
          animation-delay: 1.5s;
          animation-duration: 2.8s;
          left: 70%;
          height: 85px;
        }
        
        .flame-5 {
          animation-delay: 0.8s;
          animation-duration: 2.3s;
          left: 90%;
          height: 75px;
        }
        
        @keyframes flicker {
          0% {
            transform: scaleY(1) skewX(0deg);
            opacity: 0.6;
          }
          25% {
            transform: scaleY(1.1) skewX(2deg);
            opacity: 0.8;
          }
          50% {
            transform: scaleY(0.9) skewX(-1deg);
            opacity: 0.7;
          }
          75% {
            transform: scaleY(1.05) skewX(1deg);
            opacity: 0.9;
          }
          100% {
            transform: scaleY(0.95) skewX(-2deg);
            opacity: 0.5;
          }
        }
        
        @media (max-width: 768px) {
          .flame {
            width: 30px;
            height: 60px;
          }
        }
      `}</style>
    </div>
  );
};

export default FlameBackground;
