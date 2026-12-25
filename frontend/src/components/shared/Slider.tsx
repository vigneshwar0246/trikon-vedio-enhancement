import React from 'react';
import clsx from 'clsx';

interface SliderProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type' | 'onChange'> {
  label?: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
}

export const Slider: React.FC<SliderProps> = ({
  label,
  value,
  onChange,
  min = 0,
  max = 100,
  step = 1,
  unit,
  ...props
}) => {
  return (
    <div className="flex flex-col gap-2">
      {label && (
        <div className="flex justify-between items-baseline">
          <label className="text-body font-body font-medium text-studio-text-primary">
            {label}
          </label>
          <span className="text-mono-sm text-studio-text-secondary font-mono">
            {value}{unit || ''}
          </span>
        </div>
      )}
      <div className="relative">
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className={clsx(
            'w-full h-2 bg-studio-bg-primary border-3 border-studio-border appearance-none cursor-pointer',
            'rounded-sm'
          )}
          style={{
            background: `linear-gradient(to right, #101010 0%, #101010 ${
              ((value - min) / (max - min)) * 100
            }%, #F7F7F5 ${((value - min) / (max - min)) * 100}%, #F7F7F5 100%)`
          }}
          {...props}
        />
      </div>
    </div>
  );
};
