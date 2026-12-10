import React from 'react';

export default function SakhiLogo({ showSubtitle = false, size = 'md' }) {
  const iconBox =
    size === 'sm'
      ? 'w-9 h-9 rounded-xl'
      : size === 'lg'
        ? 'w-12 h-12 rounded-2xl'
        : 'w-10 h-10 rounded-2xl';

  const titleSize =
    size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-2xl' : 'text-xl';

  return (
    <div className="inline-flex items-center space-x-3 select-none group">
      <div
        className={`${iconBox} bg-gradient-to-br from-purple-600 via-fuchsia-500 to-pink-400 border border-purple-200 flex items-center justify-center shadow-md shadow-purple-200/70 group-hover:scale-105 transition-transform duration-200`}
      >
        <svg
          viewBox="0 0 36 36"
          className="w-6 h-6"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M18 6C15.2 10.2 14.5 14.6 18 19.5C21.5 14.6 20.8 10.2 18 6Z"
            fill="#FFFFFF"
          />
          <path
            d="M10.5 11.5C9.5 15.8 11.8 19.8 17.5 21.2C15.8 16.2 13.7 13.2 10.5 11.5Z"
            fill="#FCE7F3"
          />
          <path
            d="M25.5 11.5C26.5 15.8 24.2 19.8 18.5 21.2C20.2 16.2 22.3 13.2 25.5 11.5Z"
            fill="#FCE7F3"
          />
          <path
            d="M9.5 22.5C12.2 26.2 15.1 28.4 18 29.8C20.9 28.4 23.8 26.2 26.5 22.5C23.5 24.3 20.7 25 18 25C15.3 25 12.5 24.3 9.5 22.5Z"
            fill="#FFFFFF"
            fillOpacity="0.9"
          />
        </svg>
      </div>

      <div className="leading-none">
        <div className="flex items-center space-x-1.5">
          <span
            className={`${titleSize} font-serif font-bold tracking-wide bg-gradient-to-r from-purple-800 via-purple-700 to-pink-600 bg-clip-text text-transparent`}
          >
            Sakhi
          </span>
          <span className="text-[10px] px-2 py-0.5 font-bold bg-purple-100 text-purple-700 rounded-full border border-purple-200 tracking-wide">
            HEALTH
          </span>
        </div>
        {showSubtitle && (
          <p className="text-[10px] text-slate-500 font-medium mt-1">
            Your Personal Women’s Health Companion
          </p>
        )}
      </div>
    </div>
  );
}
