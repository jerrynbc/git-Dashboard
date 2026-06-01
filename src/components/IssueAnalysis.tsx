import { MessageSquare, Clock, CheckCircle } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { IssueAnalysis as IssueAnalysisType } from '../hooks/useIssueData';
import { useTheme } from '../hooks/useTheme';

interface IssueAnalysisProps {
  analysis: IssueAnalysisType | null;
  loading: boolean;
}

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ef4444'];

function CustomTooltip({ active, payload, isDark }: any) {
  if (active && payload && payload.length) {
    return (
      <div className={`p-3 rounded-lg shadow-lg border ${
        isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'
      }`}>
        <p className={`text-sm font-semibold ${isDark ? 'text-white' : ''}`}>{payload[0].name}</p>
        <p className={`text-sm ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>{payload[0].value} 个 Issue</p>
      </div>
    );
  }
  return null;
}

export function IssueAnalysis({ analysis, loading }: IssueAnalysisProps) {
  const { isDark } = useTheme();
  
  if (loading) {
    return (
      <div className={`rounded-2xl p-6 shadow-sm ${isDark ? 'bg-gray-800' : 'bg-white'}`}>
        <h3 className={`text-lg font-semibold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>Issue 分析</h3>
        <div className="animate-pulse space-y-4">
          <div className={`h-24 rounded-xl ${isDark ? 'bg-gray-700' : 'bg-gray-100'}`}></div>
          <div className={`h-40 rounded-xl ${isDark ? 'bg-gray-700' : 'bg-gray-100'}`}></div>
        </div>
      </div>
    );
  }

  if (!analysis) return null;

  // Prepare label distribution chart data
  const labelData = Object.entries(analysis.labelDistribution)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 5);

  const totalIssues = analysis.openCount + analysis.closedCount;
  const resolutionRate = totalIssues > 0 ? (analysis.closedCount / totalIssues * 100).toFixed(1) : '0';

  return (
    <div className={`rounded-2xl p-6 shadow-sm ${isDark ? 'bg-gray-800' : 'bg-white'}`}>
      <h3 className={`text-lg font-semibold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>Issue 分析</h3>
      
      {/* Summary Stats */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className={`text-center p-4 rounded-xl ${isDark ? 'bg-blue-900/30' : 'bg-blue-50'}`}>
          <div className="text-2xl font-bold text-blue-500">{analysis.openCount}</div>
          <div className={`text-sm flex items-center justify-center gap-1 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
            <MessageSquare className="w-4 h-4" />
            开放中
          </div>
        </div>
        <div className={`text-center p-4 rounded-xl ${isDark ? 'bg-green-900/30' : 'bg-green-50'}`}>
          <div className="text-2xl font-bold text-green-500">{analysis.closedCount}</div>
          <div className={`text-sm flex items-center justify-center gap-1 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
            <CheckCircle className="w-4 h-4" />
            已关闭
          </div>
        </div>
        <div className={`text-center p-4 rounded-xl ${isDark ? 'bg-purple-900/30' : 'bg-purple-50'}`}>
          <div className="text-2xl font-bold text-purple-500">{resolutionRate}%</div>
          <div className={`text-sm flex items-center justify-center gap-1 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
            <Clock className="w-4 h-4" />
            解决率
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Label Distribution */}
        <div>
          <h4 className={`text-sm font-semibold mb-3 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>标签分布</h4>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie
                data={labelData}
                cx="50%"
                cy="50%"
                innerRadius={40}
                outerRadius={70}
                paddingAngle={5}
                dataKey="value"
              >
                {labelData.map((_, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip isDark={isDark} />} />
              <Legend wrapperStyle={{ color: isDark ? '#e5e7eb' : '#374151' }} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Average Resolution Time */}
        <div>
          <h4 className={`text-sm font-semibold mb-3 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>关键指标</h4>
          <div className="space-y-3">
            <div className={`p-4 rounded-xl ${isDark ? 'bg-gray-700' : 'bg-gray-50'}`}>
              <p className={`text-sm mb-1 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>平均解决时间</p>
              <p className={`text-xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                {analysis.averageResolutionTime !== undefined ? analysis.averageResolutionTime.toFixed(1) : '0'} 天
              </p>
            </div>
            <div className={`p-4 rounded-xl ${isDark ? 'bg-gray-700' : 'bg-gray-50'}`}>
              <p className={`text-sm mb-1 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>最近 Issue</p>
              <div className="space-y-2">
                {analysis.recentIssues.slice(0, 3).map(issue => (
                  <div key={issue.number} className="text-sm">
                    <a
                      href={`https://github.com/chaitin/chaitin-cli/issues/${issue.number}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs ${
                        issue.state === 'open' 
                          ? 'bg-blue-100 text-blue-700' 
                          : 'bg-green-100 text-green-700'
                      }`}
                    >
                      #{issue.number} {issue.title.substring(0, 20)}...
                    </a>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
