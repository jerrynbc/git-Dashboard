import { ReactNode } from 'react';
import { useTheme } from '../hooks/useTheme';

interface StatCardProps {
  title: string;
  value: string | number;
  icon: ReactNode;
  trend?: {
    value: number;
    isUp: boolean;
  };
  color: 'blue' | 'green' | 'purple' | 'orange';
}

const colorClasses = {
  blue: 'from-blue-500 to-blue-600',
  green: 'from-green-500 to-green-600',
  purple: 'from-purple-500 to-purple-600',
  orange: 'from-orange-500 to-orange-600',
};

const bgColorClasses = {
  blue: { light: 'bg-blue-50', dark: 'bg-blue-900/30' },
  green: { light: 'bg-green-50', dark: 'bg-green-900/30' },
  purple: { light: 'bg-purple-50', dark: 'bg-purple-900/30' },
  orange: { light: 'bg-orange-50', dark: 'bg-orange-900/30' },
};

const iconBgClasses = {
  blue: { light: 'bg-blue-100 text-blue-600', dark: 'bg-blue-800/50 text-blue-400' },
  green: { light: 'bg-green-100 text-green-600', dark: 'bg-green-800/50 text-green-400' },
  purple: { light: 'bg-purple-100 text-purple-600', dark: 'bg-purple-800/50 text-purple-400' },
  orange: { light: 'bg-orange-100 text-orange-600', dark: 'bg-orange-800/50 text-orange-400' },
};

export function StatCard({ title, value, icon, trend, color }: StatCardProps) {
  const { isDark } = useTheme();
  
  return (
    <div className={`relative overflow-hidden rounded-2xl ${bgColorClasses[color][isDark ? 'dark' : 'light']} p-6 shadow-sm transition-all duration-300 hover:shadow-lg hover:-translate-y-1`}>
      <div className="absolute top-0 right-0 w-32 h-32 opacity-10">
        <svg viewBox="0 0 120 120" className="w-full h-full">
          <defs>
            <linearGradient id={`gradient-${color}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" className={`stop-color-${color}-400`} />
              <stop offset="100%" className={`stop-color-${color}-600`} />
            </linearGradient>
          </defs>
          <circle cx="60" cy="60" r="50" fill={`url(#gradient-${color})`} />
        </svg>
      </div>
      
      <div className="relative z-10">
        <div className={`inline-flex p-3 rounded-xl ${iconBgClasses[color][isDark ? 'dark' : 'light']} mb-4`}>
          {icon}
        </div>
        <p className={`text-sm font-medium mb-1 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>{title}</p>
        <div className="flex items-baseline gap-2">
          <span className={`text-3xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>{value}</span>
          {trend && (
            <span className={`inline-flex items-center text-sm font-medium ${trend.isUp ? 'text-green-500' : 'text-red-500'}`}>
              {trend.isUp ? '↑' : '↓'} {Math.abs(trend.value)}%
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
