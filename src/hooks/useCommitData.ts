import { useState, useEffect, useCallback } from 'react';
import api from '../services/api';

export function useCommitData(projectId: number | null) {
  const [heatmapData, setHeatmapData] = useState<number[][]>([]);
  const [totalCommits, setTotalCommits] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCommits = useCallback(async () => {
    if (!projectId) {
      setLoading(false);
      return;
    }
    
    setLoading(true);
    setError(null);
    try {
      const heatmap = await api.getCommitHeatmap(projectId);
      const commits = await api.getCommits(projectId, { limit: 100 });
      
      setHeatmapData(heatmap);
      setTotalCommits(commits.length);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch commit data');
      const mockData: number[][] = Array(7).fill(null).map(() => 
        Array(24).fill(0).map(() => Math.floor(Math.random() * 8))
      );
      setHeatmapData(mockData);
      setTotalCommits(mockData.flat().reduce((a, b) => a + b, 0));
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    fetchCommits();
  }, [fetchCommits]);

  return { heatmapData, totalCommits, loading, error, refetch: fetchCommits };
}
