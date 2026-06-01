import { Contributor } from '../hooks/useGitHubData';
import { useTheme } from '../hooks/useTheme';

interface ContributorsListProps {
  contributors: Contributor[];
}

export function ContributorsList({ contributors }: ContributorsListProps) {
  const { isDark } = useTheme();
  
  return (
    <div className={`rounded-2xl p-6 shadow-sm ${isDark ? 'bg-gray-800' : 'bg-white'}`}>
      <h3 className={`text-lg font-semibold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>核心贡献者</h3>
      <div className="space-y-3">
        {contributors.map((contributor, index) => (
          <div
            key={contributor.login}
            className={`flex items-center gap-4 p-3 rounded-xl transition-colors ${isDark ? 'hover:bg-gray-700' : 'hover:bg-gray-50'}`}
          >
            <div className="flex-shrink-0">
              <div className="w-10 h-10 rounded-full overflow-hidden bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center">
                <img
                  src={contributor.avatar_url}
                  alt={contributor.login}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = '';
                  }}
                />
              </div>
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className={`font-medium truncate ${isDark ? 'text-white' : 'text-gray-900'}`}>{contributor.login}</span>
                {index === 0 && (
                  <span className="inline-flex items-center px-2 py-0.5 text-xs font-medium bg-yellow-100 text-yellow-800 rounded-full">
                    核心
                  </span>
                )}
              </div>
              <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{contributor.contributions} 次贡献</p>
            </div>
            <div className="flex-shrink-0">
              <div className={`w-24 rounded-full h-2 overflow-hidden ${isDark ? 'bg-gray-700' : 'bg-gray-100'}`}>
                <div
                  className="h-full bg-gradient-to-r from-blue-500 to-purple-500 rounded-full transition-all duration-500"
                  style={{ width: `${Math.min((contributor.contributions / contributors[0]?.contributions) * 100, 100)}%` }}
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
