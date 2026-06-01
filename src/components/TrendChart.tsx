import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { SnapshotData, formatSnapshotDate } from '../utils/storage';
import { useTheme } from '../hooks/useTheme';

interface TrendChartProps {
  snapshots: SnapshotData[];
  title: string;
}

function CustomTooltip({ active, payload, label, isDark }: any) {
  if (active && payload && payload.length) {
    return (
      <div className={`p-3 rounded-lg shadow-lg border ${
        isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'
      }`}>
        <p className={`text-sm font-semibold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>{label}</p>
        {payload.map((entry: any, index: number) => (
          <p key={index} className="text-sm" style={{ color: entry.color }}>
            {entry.name}: {entry.value}
          </p>
        ))}
      </div>
    );
  }
  return null;
}

export function TrendChart({ snapshots, title }: TrendChartProps) {
  const { isDark } = useTheme();
  
  const chartData = snapshots.map(snapshot => ({
    date: formatSnapshotDate(snapshot.date),
    Star: snapshot.stargazers_count,
    Fork: snapshot.forks_count,
    Downloads: snapshot.totalDownloads,
  }));

  if (chartData.length === 0) {
    return (
      <div className={`rounded-2xl p-6 shadow-sm ${isDark ? 'bg-gray-800' : 'bg-white'}`}>
        <h3 className={`text-lg font-semibold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>{title}</h3>
        <div className={`text-center py-12 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
          <p>暂无历史数据</p>
          <p className="text-sm mt-2">持续使用看板，将自动保存历史记录</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`rounded-2xl p-6 shadow-sm ${isDark ? 'bg-gray-800' : 'bg-white'}`}>
      <h3 className={`text-lg font-semibold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>{title}</h3>
      <ResponsiveContainer width="100%" height={300}>
        <AreaChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="colorStar" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8} />
              <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="colorFork" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.8} />
              <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="colorDownloads" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.8} />
              <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#374151' : '#e5e7eb'} />
          <XAxis dataKey="date" stroke={isDark ? '#9ca3af' : '#6b7280'} />
          <YAxis stroke={isDark ? '#9ca3af' : '#6b7280'} />
          <Tooltip content={<CustomTooltip isDark={isDark} />} />
          <Legend wrapperStyle={{ color: isDark ? '#e5e7eb' : '#374151' }} />
          <Area type="monotone" dataKey="Star" stroke="#3b82f6" fillOpacity={1} fill="url(#colorStar)" />
          <Area type="monotone" dataKey="Fork" stroke="#8b5cf6" fillOpacity={1} fill="url(#colorFork)" />
          <Area type="monotone" dataKey="Downloads" stroke="#f59e0b" fillOpacity={1} fill="url(#colorDownloads)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
