import React from 'react';

interface CompletarBoxProps {
  label: string;
  className?: string;
}

export const CompletarBox: React.FC<CompletarBoxProps> = ({
  label,
  className = '',
}) => {
  return (
    <span
      className={`inline-flex items-center justify-center rounded-md border-2 border-dashed border-[#1F4036] bg-[#F8F4E4] px-3 py-1.5 text-[17px] font-bold text-[#1A2B26] ${className}`}
    >
      [COMPLETAR] {label}
    </span>
  );
};
