import { useTheme } from '../hooks/useTheme';

interface CommitHeatmapProps {
  data: number[][]; // 7 rows (days) x 24 columns (hours)
}

export function CommitHeatmap({ data }: CommitHeatmapProps) {
  const { isDark } = useTheme();
  
  const days = ['日', '一', '二', '三', '四', '五', '六'];
  const hours = ['0', '6', '12', '18'];

  const getIntensityColor = (count: number) => {
    if (count === 0) return isDark ? 'bg-gray-700' : 'bg-gray-100';
    if (count <= 2) return isDark ? 'bg-green-900/60' : 'bg-green-200';
    if (count <= 5) return isDark ? 'bg-green-700/80' : 'bg-green-400';
    if (count <= 10) return 'bg-green-500';
    return 'bg-green-400';
  };

  const totalCommits = data.flat().reduce((sum, val) => sum + val, 0);
  const maxCommits = Math.max(...data.flat(), 1);

  return (
    <div className={`rounded-2xl p-6 shadow-sm ${isDark ? 'bg-gray-800' : 'bg-white'}`}>
      <div className="flex items-center justify-between mb-4">
        <h3 className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>提交热力图</h3>
        <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
          最近 7 天: {totalCommits} 次提交
        </span>
      </div>

      <div className="flex gap-1">
        <div className="flex flex-col gap-1 mr-2">
          {days.map((day, index) => (
            <div 
              key={day} 
              className={`h-3 flex items-center justify-center text-xs ${
                isDark ? 'text-gray-500' : 'text-gray-400'
              }`}
            >
              {day}
            </div>
          ))}
        </div>
        
        <div className="flex gap-0.5">
          {data.map((dayData, dayIndex) => (
            <div key={dayIndex} className="flex flex-col gap-0.5">
              {dayData.map((count, hourIndex) => (
                <div
                  key={hourIndex}
                  className={`w-3 h-3 rounded-sm ${getIntensityColor(count)} transition-all duration-200 hover:scale-150 hover:z-10 cursor-pointer`}
                  title={`${days[dayIndex]} ${hourIndex}:00 - ${hourIndex + 1}:00: ${count} 次提交`}
                />
              ))}
            </div>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-end gap-2 mt-4">
        {hours.map(hour => (
          <span key={hour} className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
            {hour}:00
          </span>
        ))}
      </div>

      <div className="flex items-center justify-end gap-2 mt-2">
        <span className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>少</span>
        <div className={`w-3 h-3 rounded-sm ${isDark ? 'bg-gray-700' : 'bg-gray-100'}`} />
        <div className={`w-3 h-3 rounded-sm ${isDark ? 'bg-green-900/60' : 'bg-green-200'}`} />
        <div className={`w-3 h-3 rounded-sm ${isDark ? 'bg-green-700/80' : 'bg-green-400'}`} />
        <div className="w-3 h-3 rounded-sm bg-green-500" />
        <div className="w-3 h-3 rounded-sm bg-green-400" />
        <span className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>多</span>
      </div>
    </div>
  );
}
