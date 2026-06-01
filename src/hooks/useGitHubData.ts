import { useState, useEffect, useCallback } from 'react';
import api from '../services/api';

export interface Contributor {
  login: string;
  avatar_url: string;
  html_url: string;
  contributions: number;
}

export interface ReleaseData {
  id: number;
  tag_name: string;
  name: string;
  body: string;
  published_at: string;
  total_downloads?: number;
  assets?: {
    name: string;
    download_count: number;
  }[];
}

export function useGitHubData(projectId: number | null) {
  const [repo, setRepo] = useState<any>(null);
  const [releases, setReleases] = useState<any[]>([]);
  const [contributors, setContributors] = useState<any[]>([]);
  const [totalDownloads, setTotalDownloads] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    if (!projectId) {
      setLoading(false);
      return;
    }
    
    setLoading(true);
    setError(null);
    
    try {
      const overview = await api.getOverview(projectId);
      const releasesData = await api.getReleases(projectId);
      const contributorsData = await api.getContributors(projectId);

      if (overview.snapshot) {
        const snapshot = overview.snapshot;
        setRepo({
          stargazers_count: snapshot.stargazers_count,
          forks_count: snapshot.forks_count,
          open_issues_count: snapshot.open_issues_count,
          watchers_count: snapshot.watchers_count,
        });
        setTotalDownloads(snapshot.total_downloads || 0);
      }

      setReleases(releasesData);
      setContributors(contributorsData);
    } catch (err) {
      console.error('Error fetching data:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch data');
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return {
    repo,
    releases,
    contributors,
    totalDownloads,
    loading,
    error,
    refetch: fetchData,
  };
}
