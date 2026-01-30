import React from 'react';
import { useTheme } from '../../contexts/ThemeContext';

const ProductSelectionConfirmDialog = ({ isOpen, onClose, onConfirm, newProductName }) => {
  const { isDark } = useTheme();

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black bg-opacity-60 z-[60] flex items-center justify-center p-4"
        onClick={onClose}
      >
        {/* Dialog */}
        <div 
          className={`relative w-full max-w-2xl rounded-2xl shadow-2xl p-8 ${
            isDark ? 'bg-gray-800 border-2 border-cyan-500' : 'bg-white border-2 border-gray-200'
          }`}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Close Button */}
          <button
            onClick={onClose}
            className={`absolute top-6 right-6 w-12 h-12 rounded-xl flex items-center justify-center transition-colors ${
              isDark ? 'border-2 border-gray-600 hover:border-gray-500 text-gray-400' : 'border-2 border-gray-300 hover:border-gray-400 text-gray-600'
            }`}
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>

          {/* Warning Icon */}
          <div className="flex justify-center mb-6">
            <div className="relative">
              {/* Outer glow circle */}
              <div className="absolute inset-0 bg-cyan-500 opacity-20 rounded-full blur-2xl scale-150"></div>
              
              {/* Middle circle */}
              <div className={`relative w-24 h-24 rounded-full flex items-center justify-center ${
                isDark ? 'bg-cyan-900/30' : 'bg-cyan-100'
              }`}>
                {/* Inner circle with icon */}
                <div className="w-16 h-16 bg-cyan-500 rounded-full flex items-center justify-center shadow-lg">
                  <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                </div>
              </div>
            </div>
          </div>

          {/* Message */}
          <div className="text-center mb-8">
            <h2 className={`text-2xl font-bold mb-3 ${isDark ? 'text-white' : 'text-gray-900'}`}>
              You can only choose one product per category.
            </h2>
            <p className={`text-lg ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
              The previous selection will be replaced.
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-4 justify-center">
            <button
              onClick={onClose}
              className={`px-8 py-3 rounded-xl text-base font-semibold border-2 transition-colors ${
                isDark 
                  ? 'border-gray-600 text-gray-300 hover:bg-gray-700' 
                  : 'border-gray-300 text-gray-700 hover:bg-gray-50'
              }`}
            >
              Cancel
            </button>
            <button
              onClick={onConfirm}
              className="px-8 py-3 rounded-xl text-base font-semibold bg-cyan-500 hover:bg-cyan-600 text-white transition-colors shadow-lg"
            >
              Confirm
            </button>
          </div>
        </div>
      </div>
    </>
  );
};

export default ProductSelectionConfirmDialog;
