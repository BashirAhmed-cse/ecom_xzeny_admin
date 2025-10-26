import React from 'react'

function ActionButton({
  icon,
  text,
  danger,
  onClick,
}: {
  icon: JSX.Element;
  text: string;
  danger?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center w-full text-left px-4 py-3 text-sm transition-colors ${
        danger
          ? "text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20"
          : "text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700/50"
      }`}
    >
      <span className="mr-3 flex-shrink-0">{icon}</span>
      {text}
    </button>
  );
}

export default ActionButton
