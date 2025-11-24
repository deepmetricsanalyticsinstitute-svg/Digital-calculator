import React from 'react';

interface CalculatorButtonProps {
  onClick: () => void;
  children: React.ReactNode;
  variant?: 'dark' | 'light' | 'operator' | 'dark-gray';
  className?: string;
  theme?: 'dark' | 'light';
}

const CalculatorButton: React.FC<CalculatorButtonProps> = ({
  onClick,
  children,
  variant = 'dark',
  className = '',
  theme = 'dark',
}) => {
  const baseClasses =
    'rounded-full text-3xl sm:text-4xl aspect-square flex items-center justify-center transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-opacity-50';

  const focusRing = theme === 'dark' ? 'focus:ring-gray-400' : 'focus:ring-gray-500';

  const variants = {
    dark: {
      dark: 'bg-gray-700 text-white hover:bg-gray-600 active:bg-gray-500',
      light: 'bg-gray-200 text-gray-900 hover:bg-gray-300 active:bg-gray-400',
    },
    light: {
      dark: 'bg-gray-400 text-black hover:bg-gray-300 active:bg-gray-200',
      light: 'bg-gray-300 text-gray-900 hover:bg-gray-400 active:bg-gray-500',
    },
    operator: {
      dark: 'bg-orange-500 text-white hover:bg-orange-400 active:bg-orange-300',
      light: 'bg-orange-500 text-white hover:bg-orange-600 active:bg-orange-700',
    },
    'dark-gray': {
      dark: 'bg-gray-500 text-white hover:bg-gray-400 active:bg-gray-300',
      light: 'bg-gray-100 text-gray-900 hover:bg-gray-200 active:bg-gray-300',
    },
  };

  const variantClass = variants[variant][theme];

  const combinedClasses = `${baseClasses} ${focusRing} ${variantClass} ${className}`;

  return (
    <button className={combinedClasses} onClick={onClick}>
      {children}
    </button>
  );
};

export default CalculatorButton;