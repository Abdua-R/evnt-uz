import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost';
  children: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  children,
  className = '',
  ...props
}) => {
  const baseStyle = "relative py-3 rounded-xl font-semibold transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed overflow-hidden inline-flex items-center justify-center gap-2 active:scale-[0.98]";

  let variantStyle = "";

  switch (variant) {
    case 'primary':
      variantStyle = "bg-transparent text-[#FF0000] border-2 border-[#FF0000] hover:bg-[#FF0000] hover:text-white shadow-sm hover:shadow-lg hover:shadow-red-500/30";
      break;
    case 'secondary':
      variantStyle = "bg-gray-100 text-gray-700 border border-gray-300 hover:bg-gray-200 hover:border-gray-400";
      break;
    case 'outline':
      variantStyle = "bg-transparent border border-gray-200 text-gray-700 hover:border-gray-300 hover:bg-gray-50";
      break;
    case 'ghost':
      variantStyle = "bg-transparent text-gray-600 hover:text-[#FF0000] hover:bg-[#FF0000]/5";
      break;
  }

  return (
    <>
      <button
        className={`glow-button ${baseStyle} ${variantStyle} ${className}`}
        {...props}
      >
        {children}
      </button>
      <style>{`
        .glow-button::before {
          content: '';
          display: block;
          width: 0px;
          height: 86%;
          position: absolute;
          top: 7%;
          left: 0%;
          opacity: 0;
          background: #fff;
          box-shadow: 0 0 50px 30px #fff;
          transform: skewX(-20deg);
        }

        .glow-button:hover::before {
          animation: buttonShine 0.5s linear;
        }

        @keyframes buttonShine {
          from {
            opacity: 0;
            left: 0%;
          }
          50% {
            opacity: 1;
          }
          to {
            opacity: 0;
            left: 100%;
          }
        }
      `}</style>
    </>
  );
};
