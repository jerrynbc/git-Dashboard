import { GitPullRequest, Clock, CheckCircle, XCircle, AlertCircle } from 'lucide-react';
import { PRAnalysis as PRAnalysisType } from '../hooks/usePRData';
import { useTheme } from '../hooks/useTheme';

interface PRAnalysisProps {
  analysis: PRAnalysisType | null;
  loading: boolean;
}

export function PRAnalysis({ analysis, loading }: PRAnalysisProps) {
  const { isDark } = useTheme();

  if (loading) {
    return (
      <div className={`rounded-2xl p-6 shadow-sm ${isDark ? 'bg-gray-800' : 'bg-white'}`}>
        <h3 className={`text-lg font-semibold mb-4 flex items-center gap-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
          <GitPullRequest className="w-5 h-5" />
          PR 分析
        </h3>
        <div className="animate-pulse space-y-4">
          <div className="grid grid-cols-4 gap-4">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className={`h-20 rounded-xl ${isDark ? 'bg-gray-700' : 'bg-gray-100'}`} />
            ))}
          </div>
          <div className={`h-40 rounded-xl ${isDark ? 'bg-gray-700' : 'bg-gray-100'}`} />
        </div>
      </div>
    );
  }

  if (!analysis) return null;

  const formatTime = (hours: number | undefined) => {
    if (hours === undefined || hours === null || hours < 0) return '0 分钟';
    if (hours < 1) return `${Math.round(hours * 60)} 分钟`;
    if (hours < 24) return `${hours.toFixed(1)} 小时`;
    return `${(hours / 24).toFixed(1)} 天`;
  };

  const getRejectionStatus = () => {
    const rate = analysis.rejectionRate ?? 0;
    if (rate < 10) return { color: 'text-green-500', bg: 'bg-green-100', text: '优秀' };
    if (rate < 20) return { color: 'text-yellow-500', bg: 'bg-yellow-100', text: '良好' };
    return { color: 'text-red-500', bg: 'bg-red-100', text: '需关注' };
  };

  const rejectionStatus = getRejectionStatus();

  return (
    <div className={`rounded-2xl p-6 shadow-sm ${isDark ? 'bg-gray-800' : 'bg-white'}`}>
      <h3 className={`text-lg font-semibold mb-4 flex items-center gap-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
        <GitPullRequest className="w-5 h-5" />
        PR 分析
      </h3>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className={`text-center p-4 rounded-xl ${isDark ? 'bg-gray-700' : 'bg-gray-50'}`}>
          <p className="text-2xl font-bold">{analysis.total}</p>
          <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>PR 总数</p>
        </div>
        <div className={`text-center p-4 rounded-xl ${isDark ? 'bg-blue-900/30' : 'bg-blue-50'}`}>
          <p className="text-2xl font-bold text-blue-500">{analysis.open}</p>
          <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>进行中</p>
        </div>
        <div className={`text-center p-4 rounded-xl ${isDark ? 'bg-green-900/30' : 'bg-green-50'}`}>
          <p className="text-2xl font-bold text-green-500">{analysis.merged}</p>
          <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>已合并</p>
        </div>
        <div className={`text-center p-4 rounded-xl ${isDark ? 'bg-red-900/30' : 'bg-red-50'}`}>
          <p className="text-2xl font-bold text-red-500">{analysis.closed}</p>
          <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>已关闭</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className={`p-4 rounded-xl ${isDark ? 'bg-gray-700' : 'bg-gray-50'}`}>
          <div className="flex items-center gap-2 mb-2">
            <Clock className="w-5 h-5 text-blue-500" />
            <span className={`text-sm font-medium ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>平均合并时间</span>
          </div>
          <p className="text-xl font-bold">{formatTime(analysis.averageMergeTime)}</p>
        </div>

        <div className={`p-4 rounded-xl ${isDark ? 'bg-gray-700' : 'bg-gray-50'}`}>
          <div className="flex items-center gap-2 mb-2">
            <AlertCircle className={`w-5 h-5 ${rejectionStatus.color}`} />
            <span className={`text-sm font-medium ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>拒绝率</span>
          </div>
          <div className="flex items-center gap-3">
            <p className="text-xl font-bold">{analysis.rejectionRate.toFixed(1)}%</p>
            <span className={`px-2 py-1 rounded-full text-xs font-medium ${rejectionStatus.bg} ${rejectionStatus.color}`}>
              {rejectionStatus.text}
            </span>
          </div>
        </div>
      </div>

      {analysis.recentPRs.length > 0 && (
        <div className={`mt-6 p-4 rounded-xl ${isDark ? 'bg-gray-700' : 'bg-gray-50'}`}>
          <h4 className={`text-sm font-semibold mb-3 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>最近 PR</h4>
          <div className="space-y-2">
            {analysis.recentPRs.slice(0, 5).map(pr => (
              <div key={pr.number} className="flex items-center gap-3">
                <span className={`w-2 h-2 rounded-full ${
                  pr.state === 'merged' ? 'bg-green-500' : 
                  pr.state === 'open' ? 'bg-blue-500' : 'bg-gray-400'
                }`} />
                <a
                  href={`https://github.com/chaitin/chaitin-cli/pull/${pr.number}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`text-sm flex-1 truncate ${isDark ? 'text-gray-300 hover:text-white' : 'text-gray-700 hover:text-blue-600'}`}
                >
                  #{pr.number} {pr.title}
                </a>
                <span className={`text-xs ${
                  pr.state === 'merged' ? 'text-green-500' :
                  pr.state === 'open' ? 'text-blue-500' : 'text-gray-500'
                }`}>
                  {pr.state === 'merged' ? '已合并' : pr.state === 'open' ? '进行中' : '已关闭'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
