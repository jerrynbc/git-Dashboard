const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

interface FetchOptions {
  method?: string;
  body?: string;
  headers?: Record<string, string>;
}

async function fetchAPI(endpoint: string, options: FetchOptions = {}) {
  const url = `${API_BASE_URL}${endpoint}`;
  
  try {
    const response = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error(`API Error (${endpoint}):`, error);
    throw error;
  }
}

export const api = {
  getProjects: () => fetchAPI('/projects'),
  getProject: (id) => fetchAPI(`/projects/${id}`),
  addProject: (data) => fetchAPI('/projects', { method: 'POST', body: JSON.stringify(data) }),
  updateProject: (id, data) => fetchAPI(`/projects/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteProject: (id) => fetchAPI(`/projects/${id}`, { method: 'DELETE' }),
  
  getOverview: (projectId) => fetchAPI(`/projects/${projectId}/stats/overview`),
  
  getSnapshots: (projectId) => fetchAPI(`/projects/${projectId}/snapshots`),
  getLatestSnapshot: (projectId) => fetchAPI(`/projects/${projectId}/snapshots/latest`),
  
  getIssues: (projectId, params = {}) => {
    const query = new URLSearchParams(params).toString();
    return fetchAPI(`/projects/${projectId}/issues${query ? '?' + query : ''}`);
  },
  getIssueStats: (projectId) => fetchAPI(`/projects/${projectId}/issues/stats`),
  
  getPullRequests: (projectId, params = {}) => {
    const query = new URLSearchParams(params).toString();
    return fetchAPI(`/projects/${projectId}/pull-requests${query ? '?' + query : ''}`);
  },
  getPRStats: (projectId) => fetchAPI(`/projects/${projectId}/pull-requests/stats`),
  
  getCommits: (projectId, params = {}) => {
    const query = new URLSearchParams(params).toString();
    return fetchAPI(`/projects/${projectId}/commits${query ? '?' + query : ''}`);
  },
  getCommitHeatmap: (projectId) => fetchAPI(`/projects/${projectId}/commits/heatmap`),
  
  getReleases: (projectId) => fetchAPI(`/projects/${projectId}/releases`),
  getReleaseDownloads: (projectId, tag) => fetchAPI(`/projects/${projectId}/releases/${tag}/downloads`),
  
  getContributors: (projectId) => fetchAPI(`/projects/${projectId}/contributors`),
  
  triggerCollection: (projectId) => fetchAPI(`/projects/${projectId}/collect`, { method: 'POST' }),
  triggerAllCollection: () => fetchAPI('/collect', { method: 'POST' }),
  
  health: () => fetchAPI('/health'),
};

export default api;
