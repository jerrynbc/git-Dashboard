import { CheckCircle, AlertTriangle, XCircle, Activity } from 'lucide-react';
import { useTheme } from '../hooks/useTheme';

export type StatusLevel = 'success' | 'warning' | 'error';

export interface StatusIndicatorProps {
  label: string;
  value: string | number;
  status: StatusLevel;
  description?: string;
}

export function StatusIndicator({ label, value, status, description }: StatusIndicatorProps) {
  const { isDark } = useTheme();

  const statusConfig = {
    success: {
      icon: CheckCircle,
      bg: isDark ? 'bg-green-900/30' : 'bg-green-50',
      iconColor: 'text-green-500',
      valueColor: 'text-green-500',
      glow: 'shadow-green-500/50',
      text: '正常',
    },
    warning: {
      icon: AlertTriangle,
      bg: isDark ? 'bg-yellow-900/30' : 'bg-yellow-50',
      iconColor: 'text-yellow-500',
      valueColor: 'text-yellow-500',
      glow: 'shadow-yellow-500/50',
      text: '警告',
    },
    error: {
      icon: XCircle,
      bg: isDark ? 'bg-red-900/30' : 'bg-red-50',
      iconColor: 'text-red-500',
      valueColor: 'text-red-500',
      glow: 'shadow-red-500/50',
      text: '异常',
    },
  };

  const config = statusConfig[status];
  const Icon = config.icon;

  return (
    <div className={`flex items-center gap-3 p-3 rounded-xl ${config.bg} ${status !== 'success' ? 'shadow-lg ' + config.glow : ''}`}>
      <div className={`p-2 rounded-lg ${isDark ? 'bg-gray-700/50' : 'bg-white/50'}`}>
        <Icon className={`w-5 h-5 ${config.iconColor}`} />
      </div>
      <div className="flex-1">
        <p className={`text-sm font-medium ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>{label}</p>
        <p className={`text-lg font-bold ${config.valueColor}`}>{value}</p>
        {description && (
          <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>{description}</p>
        )}
      </div>
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
        isDark ? 'bg-gray-700' : 'bg-white'
      } ${config.iconColor}`}>
        {config.text}
      </span>
    </div>
  );
}

export interface HealthScoreProps {
  score: number;
}

export function HealthScore({ score }: HealthScoreProps) {
  const { isDark } = useTheme();
  
  let status: StatusLevel;
  let color;
  
  if (score >= 80) {
    status = 'success';
    color = 'from-green-500 to-emerald-600';
  } else if (score >= 60) {
    status = 'warning';
    color = 'from-yellow-500 to-orange-500';
  } else {
    status = 'error';
    color = 'from-red-500 to-rose-600';
  }

  return (
    <div className={`rounded-2xl p-6 shadow-sm ${isDark ? 'bg-gray-800' : 'bg-white'}`}>
      <div className="flex items-center gap-3 mb-4">
        <Activity className="w-5 h-5 text-purple-500" />
        <h3 className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>项目健康度</h3>
      </div>
      
      <div className="flex items-center justify-center">
        <div className={`relative w-32 h-32 rounded-full bg-gradient-to-br ${color} flex items-center justify-center shadow-lg`}>
          <div className={`absolute inset-2 rounded-full ${isDark ? 'bg-gray-800' : 'bg-white'} flex items-center justify-center`}>
            <div className="text-center">
              <p className="text-3xl font-bold text-gray-900">{score}</p>
              <p className="text-xs text-gray-500">分</p>
            </div>
          </div>
        </div>
      </div>
      
      <p className={`text-center mt-4 text-sm ${
        status === 'success' ? 'text-green-500' : 
        status === 'warning' ? 'text-yellow-500' : 'text-red-500'
      }`}>
        {status === 'success' ? '项目状态优秀，继续保持！' : 
         status === 'warning' ? '项目需要关注，建议优化某些指标' : '项目状态较差，需要立即关注'}
      </p>
    </div>
  );
}
