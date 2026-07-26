import React from 'react';

interface ScholarIconProps {
  className?: string;
}

/**
 * ScholarIcon: Traditional Ottoman / Enderun Scholar (Sarıklı Âlim) Icon
 */
export const ScholarIcon: React.FC<ScholarIconProps> = ({ className = 'w-6 h-6' }) => {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Upper Turban Dome / Kavuk Tepesi */}
      <path
        d="M8.5 7.5C8.5 5 10 3.2 12 3.2C14 3.2 15.5 5 15.5 7.5H8.5Z"
        fill="currentColor"
        opacity="0.9"
      />
      {/* Turban Main Wrap / Sarık Kıvrımı */}
      <path
        d="M5 8.8C5 7.2 8.1 6.3 12 6.3C15.9 6.3 19 7.2 19 8.8C19 10.4 15.9 11.2 12 11.2C8.1 11.2 5 10.4 5 8.8Z"
        fill="currentColor"
      />
      {/* Turban Layer Wrap Accents */}
      <path
        d="M6.8 8.5C9.2 9.7 14.8 9.7 17.2 8.5"
        stroke="currentColor"
        strokeWidth="0.8"
        strokeLinecap="round"
        fill="none"
        opacity="0.3"
      />
      {/* Face & Head / Yüz ve Çehre */}
      <path
        d="M8.2 11.2V12.2C8.2 14.3 9.9 16 12 16C14.1 16 15.8 14.3 15.8 12.2V11.2H8.2Z"
        fill="currentColor"
        opacity="0.8"
      />
      {/* Scholar Beard / Sakallı Âlim Görünümü */}
      <path
        d="M8.2 12.8C8.4 16.2 10 18.8 12 20.2C14 18.8 15.6 16.2 15.8 12.8C14.6 14.6 13.4 15.3 12 15.3C10.6 15.3 9.4 14.6 8.2 12.8Z"
        fill="currentColor"
      />
      {/* Robe / Cübbe ve Yaka */}
      <path
        d="M3.5 21.2C4.2 18.2 7 16.6 9.5 16.3C10.5 17.5 11.2 18 12 18C12.8 18 13.5 17.5 14.5 16.3C17 16.6 19.8 18.2 20.5 21.2H3.5Z"
        fill="currentColor"
      />
    </svg>
  );
};
