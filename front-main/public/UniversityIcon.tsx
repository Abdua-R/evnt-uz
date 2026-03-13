import React from 'react';

interface UniversityIconProps {
  size?: number;
  className?: string;
}

export const UniversityIcon: React.FC<UniversityIconProps> = ({ size = 24, className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    {/* Graduation cap */}
    <path d="M12 2 L7.5 4.5 L12 7 L16.5 4.5 Z" />
    <path d="M16.5 4.5 L16.5 6.5" />

    {/* Roof / Pediment */}
    <path d="M4 9 L12 5.5 L20 9 L4 9 Z" />

    {/* Columns */}
    <line x1="7" y1="9" x2="7" y2="17" />
    <line x1="10" y1="9" x2="10" y2="17" />
    <line x1="14" y1="9" x2="14" y2="17" />
    <line x1="17" y1="9" x2="17" y2="17" />

    {/* Base / Steps */}
    <rect x="3" y="17" width="18" height="1.5" rx="0.5" />
    <rect x="2" y="19.5" width="20" height="1.5" rx="0.5" />
  </svg>
);
