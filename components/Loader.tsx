import React from 'react';

export const Loader: React.FC<{ text?: string }> = ({ text = "思考中..." }) => {
  return (
    <div className="flex flex-col items-center justify-center p-8 space-y-4">
      <div className="relative w-10 h-10">
        <div className="absolute top-0 left-0 w-full h-full border-4 border-gray-200 rounded-full"></div>
        <div className="absolute top-0 left-0 w-full h-full border-4 border-[#07C160] rounded-full border-t-transparent animate-spin"></div>
      </div>
      <p className="text-gray-500 text-sm font-medium animate-pulse">{text}</p>
    </div>
  );
};