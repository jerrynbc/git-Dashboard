import { ReleaseData } from '../hooks/useGitHubData';
import { useTheme } from '../hooks/useTheme';

interface ReleaseHistoryProps {
  releases: ReleaseData[];
}

function formatDate(dateStr: string) {
  const date = new Date(dateStr);
  return date.toLocaleDateString('zh-CN', {
    month: 'short',
    day: 'numeric',
  });
}

export function ReleaseHistory({ releases }: ReleaseHistoryProps) {
  const { isDark } = useTheme();
  
  return (
    <div className={`rounded-2xl p-6 shadow-sm ${isDark ? 'bg-gray-800' : 'bg-white'}`}>
      <h3 className={`text-lg font-semibold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>最近发布</h3>
      <div className="space-y-4">
        {releases.map((release) => {
          const assets = release.assets || [];
          const totalDownloads = release.total_downloads || assets.reduce((sum, asset) => sum + (asset.download_count || 0), 0);
          return (
            <div
              key={release.tag_name}
              className={`flex items-start gap-4 p-4 rounded-xl ${
                isDark 
                  ? 'bg-gradient-to-r from-gray-700 to-gray-800 border border-gray-700' 
                  : 'bg-gradient-to-r from-gray-50 to-white border border-gray-100'
              }`}
            >
              <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
                <span className="text-white text-xs font-bold">v</span>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>{release.tag_name}</span>
                  <span className="text-xs px-2 py-0.5 bg-green-100 text-green-700 rounded-full">
                    已发布
                  </span>
                </div>
                <p className={`text-sm mb-2 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{formatDate(release.published_at)}</p>
                <div className="flex flex-wrap gap-2">
                  {assets.slice(0, 3).map((asset, index) => (
                    <span
                      key={index}
                      className={`text-xs px-2 py-1 rounded-md ${
                        isDark ? 'bg-gray-700 text-gray-300' : 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      {asset.name?.split('_')[2] || asset.name}: {asset.download_count || 0}
                    </span>
                  ))}
                  {assets.length > 3 && (
                    <span className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>+{assets.length - 3} more</span>
                  )}
                </div>
              </div>
              <div className="flex-shrink-0 text-right">
                <p className={`text-lg font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>{totalDownloads}</p>
                <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>下载量</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
