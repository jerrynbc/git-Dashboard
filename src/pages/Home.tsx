import { Star, Eye, GitBranch, AlertCircle, Download, RefreshCw, Clock, TrendingUp, Sun, Moon, Save, Database, Timer, CheckCircle2, MessageSquare, GitPullRequest, Activity, Plus, Folder, Settings, Trash2 } from 'lucide-react';
import { useGitHubData } from '../hooks/useGitHubData';
import { useIssueData } from '../hooks/useIssueData';
import { usePRData } from '../hooks/usePRData';
import { useCommitData } from '../hooks/useCommitData';
import { useProjects } from '../hooks/useProjects';
import { useTheme } from '../hooks/useTheme';
import { saveSnapshot, getSnapshots } from '../utils/storage';
import { StatCard } from '../components/StatCard';
import { ContributorsList } from '../components/ContributorsList';
import { ReleaseHistory } from '../components/ReleaseHistory';
import { TrendChart } from '../components/TrendChart';
import { IssueAnalysis } from '../components/IssueAnalysis';
import { PRAnalysis } from '../components/PRAnalysis';
import { CommitHeatmap } from '../components/CommitHeatmap';
import { StatusIndicator, HealthScore } from '../components/StatusIndicator';
import { useState, useEffect, useCallback } from 'react';
import { SnapshotData } from '../utils/storage';

export default function Home() {
  const { theme, toggleTheme, isDark } = useTheme();
  const { 
    projects, 
    selectedProject, 
    setSelectedProject, 
    loading: projectsLoading,
    error: projectsError,
    addProject,
    updateProject,
    deleteProject,
    refresh: refreshProjects
  } = useProjects();
  
  const projectId = selectedProject?.id || null;
  const { repo, releases, contributors, totalDownloads, loading: dataLoading, error: dataError, refetch: refetchData } = useGitHubData(projectId);
  const { analysis: issueAnalysis, loading: issueLoading, refetch: refetchIssues } = useIssueData(projectId);
  const { analysis: prAnalysis, loading: prLoading, refetch: refetchPRs } = usePRData(projectId);
  const { heatmapData, loading: commitLoading } = useCommitData(projectId);
  
  const [snapshots, setSnapshots] = useState<SnapshotData[]>([]);
  const [showAddProject, setShowAddProject] = useState(false);
  const [newProjectOwner, setNewProjectOwner] = useState('');
  const [newProjectRepo, setNewProjectRepo] = useState('');
  const [newProjectDisplayName, setNewProjectDisplayName] = useState('');
  
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [autoRefreshInterval, setAutoRefreshInterval] = useState(5);
  const [lastRefresh, setLastRefresh] = useState(new Date());

  useEffect(() => {
    if (!projectId) return;
    const loadSnapshots = async () => {
      const data = await getSnapshots(projectId);
      setSnapshots(data);
    };
    loadSnapshots();
  }, [projectId, repo, totalDownloads]);

  useEffect(() => {
    if (!autoRefresh || !projectId) return;
    
    const interval = setInterval(() => {
      handleRefresh();
    }, autoRefreshInterval * 60 * 1000);

    return () => clearInterval(interval);
  }, [autoRefresh, autoRefreshInterval, projectId]);

  const handleRefresh = useCallback(() => {
    refetchData();
    refetchIssues();
    refetchPRs();
    setLastRefresh(new Date());
  }, [refetchData, refetchIssues, refetchPRs]);

  const handleSaveSnapshot = async () => {
    if (!repo || !projectId) return;
    const snapshot = await saveSnapshot(projectId, {
      stargazers_count: repo.stargazers_count,
      forks_count: repo.forks_count,
      open_issues_count: repo.open_issues_count,
      watchers_count: repo.watchers_count,
      totalDownloads,
    });
    if (snapshot) {
      setSnapshots(prev => [snapshot, ...prev]);
      alert(`已保存数据快照！\n时间: ${new Date(snapshot.timestamp).toLocaleString('zh-CN')}`);
    }
  };

  const handleAddProject = async () => {
    if (!newProjectOwner && !newProjectRepo) {
      alert('请填写项目所有者和仓库名，或输入完整的 GitHub URL');
      return;
    }
    
    let owner = newProjectOwner;
    let repo = newProjectRepo;
    
    if (newProjectRepo.includes('github.com')) {
      const urlMatch = newProjectRepo.match(/github\.com\/([^\/]+)\/([^\/\?#]+)/);
      if (urlMatch) {
        owner = urlMatch[1];
        repo = urlMatch[2];
      } else {
        alert('无法解析 GitHub URL，请检查格式');
        return;
      }
    }
    
    if (!owner || !repo) {
      alert('请填写项目所有者和仓库名');
      return;
    }
    
    try {
      await addProject(owner, repo, newProjectDisplayName || repo);
      setShowAddProject(false);
      setNewProjectOwner('');
      setNewProjectRepo('');
      setNewProjectDisplayName('');
    } catch (error) {
      alert('添加项目失败: ' + (error as Error).message);
    }
  };

  const handleDeleteProject = async (projectId: number) => {
    if (projects.length <= 1) {
      alert('至少需要保留一个项目');
      return;
    }
    
    if (!confirm('确定要删除这个项目吗？所有相关数据将被删除。')) {
      return;
    }
    
    try {
      await deleteProject(projectId);
    } catch (error) {
      alert('删除失败: ' + (error as Error).message);
    }
  };

  const calculateTrend = (current: number, key: keyof SnapshotData = 'stargazers_count') => {
    if (snapshots.length < 2) return { value: 0, isUp: true };
    const first = snapshots[0][key] as number;
    const last = snapshots[snapshots.length - 1][key] as number;
    const change = current - first;
    const percent = first > 0 ? ((change / first) * 100).toFixed(1) : '0';
    return { value: parseFloat(percent), isUp: change >= 0 };
  };

  const totalIssues = issueAnalysis ? issueAnalysis.openCount + issueAnalysis.closedCount : 0;
  const resolutionRate = totalIssues > 0 ? ((issueAnalysis?.closedCount || 0) / totalIssues * 100).toFixed(1) : '0';
  const avgResolutionTime = issueAnalysis?.avgResolutionTime || 0;

  const getIssueResolutionStatus = () => {
    const rate = parseFloat(resolutionRate);
    if (rate >= 90) return 'success';
    if (rate >= 70) return 'warning';
    return 'error';
  };

  const getResolutionTimeStatus = () => {
    if (avgResolutionTime < 3) return 'success';
    if (avgResolutionTime < 7) return 'warning';
    return 'error';
  };

  const getPRRejectionStatus = () => {
    const rate = prAnalysis?.rejectionRate || 0;
    if (rate < 10) return 'success';
    if (rate < 20) return 'warning';
    return 'error';
  };

  const calculateHealthScore = () => {
    if (!repo || !issueAnalysis || !prAnalysis) return 0;
    let score = 0;
    const weight = { stars: 20, resolution: 25, prRejection: 20, activity: 15, releases: 20 };
    
    if (repo.stargazers_count) {
      score += Math.min(repo.stargazers_count / 100 * weight.stars, weight.stars);
    }
    
    const resRate = parseFloat(resolutionRate);
    score += (resRate / 100) * weight.resolution;
    
    const prRej = prAnalysis.rejectionRate || 100;
    score += Math.max((100 - prRej) / 100 * weight.prRejection, 0);
    
    if (releases.length >= 3) score += weight.activity;
    else if (releases.length >= 1) score += weight.activity * 0.5;
    
    if (contributors.length >= 5) score += weight.releases;
    else if (contributors.length >= 2) score += weight.releases * 0.5;
    
    return Math.round(score);
  };

  const loading = projectsLoading || dataLoading;
  const error = projectsError || dataError;

  if (loading) {
    return (
      <div className={`min-h-screen flex items-center justify-center ${isDark ? 'bg-gray-900' : 'bg-gradient-to-br from-slate-50 to-slate-100'}`}>
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-blue-500 border-t-transparent mb-4"></div>
          <p className={`${isDark ? 'text-gray-300' : 'text-gray-600'}`}>正在获取数据...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`min-h-screen flex items-center justify-center ${isDark ? 'bg-gray-900' : 'bg-gradient-to-br from-slate-50 to-slate-100'}`}>
        <div className="text-center">
          <AlertCircle className={`w-12 h-12 mx-auto mb-4 ${isDark ? 'text-red-400' : 'text-red-500'}`} />
          <p className={`mb-4 ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>获取数据失败: {error}</p>
          <button
            onClick={() => { refreshProjects(); handleRefresh(); }}
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            重试
          </button>
        </div>
      </div>
    );
  }

  if (projects.length === 0 && !showAddProject) {
    return (
      <div className={`min-h-screen flex items-center justify-center ${isDark ? 'bg-gray-900' : 'bg-gradient-to-br from-slate-50 to-slate-100'}`}>
        <div className="text-center">
          <Folder className={`w-16 h-16 mx-auto mb-4 ${isDark ? 'text-gray-500' : 'text-gray-400'}`} />
          <h2 className={`text-xl font-semibold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>还没有项目</h2>
          <p className={`mb-4 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>添加一个 GitHub 项目开始监控吧</p>
          <button
            onClick={() => setShowAddProject(true)}
            className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-lg hover:from-blue-600 hover:to-purple-700 transition-all"
          >
            <Plus className="w-5 h-5" />
            添加项目
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen ${isDark ? 'bg-gray-900 text-white' : 'bg-gradient-to-br from-slate-50 to-slate-100 text-gray-900'}`}>
      {/* 添加项目模态框 */}
      {showAddProject && (
        <div className="fixed inset-0 flex items-center justify-center z-50 bg-black/50">
          <div className={`p-6 rounded-xl shadow-2xl w-full max-w-md ${isDark ? 'bg-gray-800 border border-gray-700' : 'bg-white'}`}>
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <Plus className="w-5 h-5" />
              添加新项目
            </h2>
            <div className="space-y-4">
              <div>
                <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                  所有者/组织
                </label>
                <input
                  type="text"
                  value={newProjectOwner}
                  onChange={(e) => setNewProjectOwner(e.target.value)}
                  placeholder="例如: chaitin"
                  className={`w-full px-4 py-2 rounded-lg border ${isDark ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                />
              </div>
              <div>
                <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                  仓库名
                </label>
                <input
                  type="text"
                  value={newProjectRepo}
                  onChange={(e) => setNewProjectRepo(e.target.value)}
                  placeholder="例如: chaitin-cli"
                  className={`w-full px-4 py-2 rounded-lg border ${isDark ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                />
              </div>
              <div>
                <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                  显示名称 (可选)
                </label>
                <input
                  type="text"
                  value={newProjectDisplayName}
                  onChange={(e) => setNewProjectDisplayName(e.target.value)}
                  placeholder="例如: Chaitin CLI"
                  className={`w-full px-4 py-2 rounded-lg border ${isDark ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                />
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowAddProject(false)}
                className={`flex-1 px-4 py-2 rounded-lg ${isDark ? 'bg-gray-700 hover:bg-gray-600' : 'bg-gray-100 hover:bg-gray-200'} transition-colors`}
              >
                取消
              </button>
              <button
                onClick={handleAddProject}
                className="flex-1 px-4 py-2 rounded-lg bg-gradient-to-r from-blue-500 to-purple-600 text-white hover:from-blue-600 hover:to-purple-700 transition-all"
              >
                添加
              </button>
            </div>
          </div>
        </div>
      )}

      <header className={`${isDark ? 'bg-gray-800/80 border-gray-700' : 'bg-white/80 border-gray-200'} backdrop-blur-lg border-b sticky top-0 z-40`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-4 flex-1">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
                <span className="text-white font-bold text-lg">C</span>
              </div>
              
              {/* 项目选择器 */}
              <div className="flex items-center gap-2">
                <div className="relative">
                  <select
                    value={selectedProject?.id || ''}
                    onChange={(e) => {
                      const project = projects.find(p => p.id === parseInt(e.target.value));
                      setSelectedProject(project || null);
                    }}
                    className={`appearance-none px-4 py-2 pr-10 rounded-lg bg-gradient-to-r from-blue-500/10 to-purple-600/10 border ${isDark ? 'border-blue-400/20 text-white' : 'border-blue-200 text-gray-900'} font-semibold cursor-pointer hover:from-blue-500/20 hover:to-purple-600/20 transition-all`}
                  >
                    {projects.map(project => (
                      <option key={project.id} value={project.id}>
                        {project.display_name || `${project.owner}/${project.repo}`}
                      </option>
                    ))}
                  </select>
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                    <div className={`w-2 h-2 border-l border-b transform rotate-[-45deg] ${isDark ? 'border-white' : 'border-gray-600'}`}></div>
                  </div>
                </div>
                
                {projects.length > 1 && selectedProject && (
                  <button
                    onClick={() => handleDeleteProject(selectedProject.id)}
                    className={`p-2 rounded-lg transition-colors ${
                      isDark 
                        ? 'text-red-400 hover:text-red-300 hover:bg-red-900/30' 
                        : 'text-red-500 hover:text-red-600 hover:bg-red-50'
                    }`}
                    title="删除项目"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
              
              <div className="hidden sm:block">
                <h1 className="text-xl font-bold">
                  {selectedProject?.display_name || `${selectedProject?.owner}/${selectedProject?.repo}`}
                </h1>
                {selectedProject && (
                  <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    {selectedProject.description || '项目数据看板'}
                  </p>
                )}
              </div>
            </div>
            
            <div className="flex items-center gap-3 flex-wrap">
              <button
                onClick={() => setShowAddProject(true)}
                className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg transition-colors ${isDark ? 'text-gray-300 hover:text-white hover:bg-gray-700' : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'}`}
                title="添加项目"
              >
                <Plus className="w-4 h-4" />
                <span className="hidden sm:inline">添加项目</span>
              </button>
              
              <button
                onClick={handleSaveSnapshot}
                className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg transition-colors ${isDark ? 'text-gray-300 hover:text-white hover:bg-gray-700' : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'}`}
                title="保存当前数据快照"
              >
                <Save className="w-4 h-4" />
                <span className="hidden sm:inline">快照</span>
              </button>
              
              <div className={`flex items-center gap-2 px-3 py-2 rounded-lg ${isDark ? 'bg-gray-700/50' : 'bg-gray-100'}`}>
                <Timer className="w-4 h-4" />
                <select
                  value={autoRefreshInterval}
                  onChange={(e) => setAutoRefreshInterval(Number(e.target.value))}
                  className={`bg-transparent border-none outline-none text-sm ${isDark ? 'text-gray-300' : 'text-gray-600'}`}
                  disabled={!autoRefresh}
                >
                  <option value={1}>1分钟</option>
                  <option value={5}>5分钟</option>
                  <option value={15}>15分钟</option>
                  <option value={30}>30分钟</option>
                  <option value={60}>60分钟</option>
                </select>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoRefresh}
                    onChange={(e) => setAutoRefresh(e.target.checked)}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>自动刷新</span>
                </label>
              </div>

              <span className={`text-sm flex items-center gap-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                <Clock className="w-4 h-4" />
                {lastRefresh.toLocaleTimeString('zh-CN')}
              </span>

              <button
                onClick={handleRefresh}
                className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg transition-colors ${isDark ? 'text-gray-300 hover:text-white hover:bg-gray-700' : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'}`}
              >
                <RefreshCw className="w-4 h-4" />
                刷新
              </button>

              <button
                onClick={toggleTheme}
                className={`p-2 rounded-lg transition-colors ${isDark ? 'text-gray-300 hover:text-white hover:bg-gray-700' : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'}`}
                title="切换主题"
              >
                {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {selectedProject && (
          <>
            <div className="mb-8">
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-full">
                <TrendingUp className="w-4 h-4" />
                <span className="text-sm font-medium">项目数据看板</span>
                {snapshots.length > 0 && (
                  <span className="text-xs bg-white/20 px-2 py-0.5 rounded-full ml-2">
                    <Database className="w-3 h-3 inline mr-1" />
                    {snapshots.length} 条历史数据
                  </span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              <StatCard
                title="Star 数"
                value={repo?.stargazers_count || 0}
                icon={<Star className="w-6 h-6" />}
                color="blue"
                trend={snapshots.length > 1 ? calculateTrend(repo?.stargazers_count || 0, 'stargazers_count') : undefined}
              />
              <StatCard
                title="关注者"
                value={repo?.watchers_count || 0}
                icon={<Eye className="w-6 h-6" />}
                color="green"
              />
              <StatCard
                title="Fork 数"
                value={repo?.forks_count || 0}
                icon={<GitBranch className="w-6 h-6" />}
                color="purple"
                trend={snapshots.length > 1 ? calculateTrend(repo?.forks_count || 0, 'forks_count') : undefined}
              />
              <StatCard
                title="总下载量"
                value={totalDownloads}
                icon={<Download className="w-6 h-6" />}
                color="orange"
                trend={snapshots.length > 1 ? calculateTrend(totalDownloads, 'totalDownloads') : undefined}
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
              <div className="lg:col-span-2">
                <div className={`rounded-xl p-6 shadow-sm ${isDark ? 'bg-gray-800' : 'bg-white'}`}>
                  <h3 className={`text-lg font-semibold mb-4 flex items-center gap-2`}>
                    <Activity className="w-5 h-5" />
                    项目健康度与状态
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <StatusIndicator
                      label="Issue 解决率"
                      value={`${resolutionRate}%`}
                      status={getIssueResolutionStatus()}
                      description="目标: >= 90%"
                    />
                    <StatusIndicator
                      label="平均解决时间"
                      value={`${avgResolutionTime.toFixed(1)} 天`}
                      status={getResolutionTimeStatus()}
                      description="目标: < 3 天"
                    />
                    <StatusIndicator
                      label="PR 拒绝率"
                      value={`${prAnalysis?.rejectionRate.toFixed(1) || '0'}%`}
                      status={getPRRejectionStatus()}
                      description="目标: < 10%"
                    />
                    <StatusIndicator
                      label="最近版本发布"
                      value={`${releases.length} 个`}
                      status={releases.length >= 3 ? 'success' : releases.length >= 1 ? 'warning' : 'error'}
                      description="过去 30 天"
                    />
                  </div>
                </div>
              </div>
              <HealthScore score={calculateHealthScore()} />
            </div>

            <div className={`rounded-xl p-6 mb-6 shadow-sm ${isDark ? 'bg-gray-800' : 'bg-white'}`}>
              <h3 className={`text-lg font-semibold mb-4 flex items-center gap-2`}>
                <MessageSquare className="w-5 h-5" />
                项目概览
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
                <div className={`text-center p-4 rounded-xl ${isDark ? 'bg-gray-700' : 'bg-gray-50'}`}>
                  <p className="text-2xl font-bold">{totalIssues}</p>
                  <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Issue 总数</p>
                </div>
                <div className={`text-center p-4 rounded-xl ${isDark ? 'bg-blue-900/30' : 'bg-blue-50'}`}>
                  <p className="text-2xl font-bold text-blue-500">{issueAnalysis?.openCount || 0}</p>
                  <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>开放 Issue</p>
                </div>
                <div className={`text-center p-4 rounded-xl ${isDark ? 'bg-green-900/30' : 'bg-green-50'}`}>
                  <p className="text-2xl font-bold text-green-500">{issueAnalysis?.closedCount || 0}</p>
                  <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>已关闭 Issue</p>
                </div>
                <div className={`text-center p-4 rounded-xl ${isDark ? 'bg-purple-900/30' : 'bg-purple-50'}`}>
                  <p className="text-2xl font-bold text-purple-500">{resolutionRate}%</p>
                  <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>解决率</p>
                </div>
                <div className={`text-center p-4 rounded-xl ${isDark ? 'bg-cyan-900/30' : 'bg-cyan-50'}`}>
                  <p className="text-2xl font-bold text-cyan-500">{contributors.length}</p>
                  <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>贡献者数量</p>
                </div>
                <div className={`text-center p-4 rounded-xl ${isDark ? 'bg-orange-900/30' : 'bg-orange-50'}`}>
                  <p className="text-2xl font-bold text-orange-500">{releases.length}</p>
                  <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>最近版本</p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
              <div className="lg:col-span-2">
                <TrendChart snapshots={snapshots} title="增长趋势" />
              </div>
              <div>
                <CommitHeatmap data={heatmapData} />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
              <div className="lg:col-span-2">
                <IssueAnalysis analysis={issueAnalysis} loading={issueLoading} />
              </div>
              <div>
                <ContributorsList contributors={contributors} />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2">
                <PRAnalysis analysis={prAnalysis} loading={prLoading} />
              </div>
              <div>
                <ReleaseHistory releases={releases} />
              </div>
            </div>
          </>
        )}
      </main>

      {selectedProject && (
        <footer className={`border-t ${isDark ? 'border-gray-700 bg-gray-800/50' : 'border-gray-200 bg-white/50'} mt-12`}>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            <div className="flex flex-col md:flex-row items-center justify-between gap-4">
              <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                数据来源: 后端 API (SQLite) | 最后更新: {new Date().toLocaleString('zh-CN')}
              </p>
              <a
                href={`https://github.com/${selectedProject.owner}/${selectedProject.repo}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-blue-500 hover:text-blue-600"
              >
                查看 GitHub 仓库 →
              </a>
            </div>
          </div>
        </footer>
      )}
    </div>
  );
}
