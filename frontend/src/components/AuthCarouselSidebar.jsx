import React, { useState, useEffect } from 'react';

const AuthCarouselSidebar = () => {
  const [currentSlide, setCurrentSlide] = useState(0);

  // Carousel content for all 3 pages
  const carouselData = [
    {
      title: (
        <>
          Master your<br />
          <span style={{ color: '#00E6E3' }} className="animate-glow">Professional</span><br />
          integrity
        </>
      ),
      description: "Connect with thousands of security professionals and discover the perfect cybersecurity solutions for your organization with AI-powered intelligence.",
      features: [
        "Personalized product recommendations",
        "Interactive security mindmaps", 
        "Enterprise-grade compliance insights"
      ]
    },
    {
      title: (
        <>
          Join the<br />
          <span style={{ color: '#00E6E3' }} className="animate-glow">Professional</span><br />
          revolution
        </>
      ),
      description: "Connect with thousands of security professionals and discover the perfect cybersecurity solutions for your organization with AI-powered intelligence.",
      features: [
        "AI-powered threat detection",
        "Real-time security monitoring", 
        "Advanced compliance automation"
      ]
    },
    {
      title: (
        <>
          Verify <br />
          <span style={{ color: '#00E6E3' }} className="animate-glow">professional</span><br />
          standards
        </>
      ),
      description: "We've sent a verification code to your email address. Enter the code below to confirm your account and complete the registration process.",
      features: [
        "6-digit verification code sent",
        "Secure email verification", 
        "Code expires in 10 minutes"
      ]
    }
  ];

  // Auto-rotate carousel every 6 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % carouselData.length);
    }, 6000);

    return () => clearInterval(interval);
  }, [carouselData.length]);

  const currentContent = carouselData[currentSlide];

  return (
    <div 
      className="relative overflow-hidden w-full lg:w-[536px] lg:sticky lg:top-0 lg:h-screen h-auto min-h-[400px] lg:min-h-screen" 
      style={{ 
        background: '#071437',
        flexShrink: 0
      }}
    >
      {/* Animated Background */}
      <div className="absolute inset-0 overflow-hidden">
        {/* Animated Waves */}
        <div className="absolute inset-0">
          <svg className="absolute inset-0 w-full h-full" viewBox="0 0 400 400" preserveAspectRatio="xMidYMid slice">
            <defs>
              <linearGradient id="wave-gradient-carousel" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#00E6E3" stopOpacity="0.1"/>
                <stop offset="50%" stopColor="#0099CC" stopOpacity="0.05"/>
                <stop offset="100%" stopColor="#071437" stopOpacity="0"/>
              </linearGradient>
            </defs>
            <path d="M0,200 Q100,150 200,200 T400,200 L400,400 L0,400 Z" fill="url(#wave-gradient-carousel)">
              <animateTransform attributeName="transform" type="translate" values="0,0;-50,10;0,0" dur="8s" repeatCount="indefinite"/>
            </path>
            <path d="M0,250 Q150,200 300,250 T600,250 L600,400 L0,400 Z" fill="url(#wave-gradient-carousel)" opacity="0.7">
              <animateTransform attributeName="transform" type="translate" values="0,0;30,-15;0,0" dur="12s" repeatCount="indefinite"/>
            </path>
          </svg>
        </div>
        
        {/* Animated Points */}
        {[...Array(15)].map((_, i) => (
          <div
            key={i}
            className="absolute w-1 h-1 bg-cyan-400 rounded-full opacity-60"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              animation: `float-${i % 3} ${3 + Math.random() * 4}s infinite ease-in-out`
            }}
          />
        ))}
        
        {/* Larger Glowing Points */}
        {[...Array(8)].map((_, i) => (
          <div
            key={`glow-${i}`}
            className="absolute w-2 h-2 rounded-full"
            style={{
              left: `${10 + Math.random() * 80}%`,
              top: `${10 + Math.random() * 80}%`,
              background: 'radial-gradient(circle, #00E6E3 0%, transparent 70%)',
              animation: `glow-pulse ${2 + Math.random() * 3}s infinite ease-in-out alternate`
            }}
          />
        ))}
      </div>
      
      <style >{`
        @keyframes float-0 {
          0%, 100% { transform: translate(0, 0) rotate(0deg); }
          33% { transform: translate(30px, -30px) rotate(120deg); }
          66% { transform: translate(-20px, 20px) rotate(240deg); }
        }
        @keyframes float-1 {
          0%, 100% { transform: translate(0, 0) rotate(0deg); }
          50% { transform: translate(-25px, -40px) rotate(180deg); }
        }
        @keyframes float-2 {
          0%, 100% { transform: translate(0, 0) rotate(0deg); }
          25% { transform: translate(20px, 30px) rotate(90deg); }
          75% { transform: translate(-30px, -10px) rotate(270deg); }
        }
        @keyframes glow-pulse {
          0% { opacity: 0.4; transform: scale(1); }
          100% { opacity: 0.8; transform: scale(1.5); }
        }
        @keyframes lightning {
          0%, 100% { opacity: 0.6; transform: scale(1); filter: drop-shadow(0 0 20px #00E6E3); }
          50% { opacity: 1; transform: scale(1.05); filter: drop-shadow(0 0 40px #00E6E3) drop-shadow(0 0 60px #0099CC); }
        }
        @keyframes lightning-float {
          0%, 100% { 
            opacity: 0.6; 
            transform: scale(1) translateY(0px); 
            filter: drop-shadow(0 0 20px #00E6E3); 
          }
          50% { 
            opacity: 1; 
            transform: scale(1.05) translateY(-8px); 
            filter: drop-shadow(0 0 40px #00E6E3) drop-shadow(0 0 60px #0099CC); 
          }
        }
        @keyframes fade-in {
          0% { opacity: 0; transform: translateY(-20px); }
          100% { opacity: 1; transform: translateY(0); }
        }
        @keyframes slide-up {
          0% { opacity: 0; transform: translateY(30px); }
          100% { opacity: 0.9; transform: translateY(0); }
        }
        @keyframes slide-in {
          0% { opacity: 0; transform: translateX(-30px); }
          100% { opacity: 1; transform: translateX(0); }
        }
        @keyframes glow {
          0%, 100% { text-shadow: 0 0 20px #00E6E3; }
          50% { text-shadow: 0 0 30px #00E6E3, 0 0 40px #00E6E3; }
        }
        @keyframes slide-in-content {
          0% { opacity: 0; transform: translateX(30px); }
          100% { opacity: 1; transform: translateX(0); }
        }
        .animate-fade-in { animation: fade-in 1s ease-out; }
        .animate-slide-up { animation: slide-up 1s ease-out 0.3s both; }
        .animate-slide-in { animation: slide-in 0.8s ease-out both; }
        .animate-glow { animation: glow 2s ease-in-out infinite; }
        .animate-slide-in-content { animation: slide-in-content 0.5s ease-out both; }
        
        /* Responsive text scaling */
        @media (max-width: 1024px) {
          .responsive-title {
            font-size: calc(1.5rem + 1vw);
          }
          .responsive-text {
            font-size: calc(0.875rem + 0.3vw);
          }
        }
      `}</style>

      {/* Content */}
      <div className="relative z-10 flex flex-col h-full text-white w-full px-4 sm:px-6 lg:px-8 py-4 sm:py-6 lg:py-8">
        {/* Logo */}
        <div className="flex items-center mb-4 lg:mb-6">
          <img 
            src="/logo.png" 
            alt="SamurAI Logo" 
            className="h-6 sm:h-8 lg:h-10 w-auto max-w-[200px] sm:max-w-[220px] lg:max-w-[273px]"
          />
        </div>

        {/* Carousel Content with smooth transitions */}
        <div key={currentSlide} className="flex flex-col space-y-3 lg:space-y-6 mt-6 lg:mt-12 animate-slide-in-content">
          <div className="space-y-3 lg:space-y-6">
            <h1 
              className="responsive-title font-bold leading-tight animate-fade-in"
              style={{
                fontFamily: 'Poppins, sans-serif',
                color: '#FFF',
                fontSize: 'clamp(1.5rem, 4vw, 2.5rem)'
              }}
            >
              {currentContent.title}
            </h1>
            
            <p className="text-white responsive-text leading-relaxed opacity-90 animate-slide-up"
               style={{ fontSize: 'clamp(0.875rem, 2vw, 1rem)' }}>
              {currentContent.description}
            </p>
          </div>

          {/* Features */}
          <div className="space-y-2 lg:space-y-4 mt-4">
            {currentContent.features.map((feature, index) => (
              <div key={`${currentSlide}-${index}`} className="flex items-start space-x-3 lg:space-x-4 animate-slide-in" style={{ animationDelay: `${index * 0.1}s` }}>
                <div className="w-4 h-4 lg:w-5 lg:h-5 mt-1 bg-[#00D4D4] rounded-full flex items-center justify-center flex-shrink-0 animate-pulse">
                  <svg className="w-2 h-2 lg:w-3 lg:h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                </div>
                <span className="text-white font-medium responsive-text flex-1" style={{ fontSize: 'clamp(0.75rem, 1.8vw, 0.9rem)' }}>
                  {feature}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Carousel Indicators */}
        <div className="absolute bottom-4 left-4 lg:left-8 flex space-x-2 mt-4">
          {carouselData.map((_, index) => (
            <button
              key={index}
              onClick={() => setCurrentSlide(index)}
              className={`w-2 h-2 rounded-full transition-all duration-300 ${
                index === currentSlide ? 'bg-[#00E6E3] w-6' : 'bg-white/40 hover:bg-white/60'
              }`}
            />
          ))}
        </div>

        {/* Lock Image - Positioned appropriately for all screen sizes */}
        <div className="absolute top-4 right-4 lg:top-8 lg:right-8 xl:bottom-12 xl:left-1/2 xl:right-auto xl:top-auto xl:transform xl:-translate-x-1/2">
          <div className="relative">
            <img 
              src="/lock.png" 
              alt="Security Lock" 
              className="w-12 h-12 sm:w-16 sm:h-16 lg:w-24 lg:h-24 xl:w-32 xl:h-32 2xl:w-40 2xl:h-40"
              style={{
                animation: 'lightning-float 3s infinite ease-in-out',
                maxWidth: '100%',
                height: 'auto'
              }}
            />
            {/* Lightning effect overlay */}
            <div className="absolute inset-0 bg-gradient-radial from-cyan-400/20 via-transparent to-transparent animate-ping" style={{ animationDuration: '2s' }}></div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuthCarouselSidebar;