import { useState, useEffect, useCallback } from 'react';
import api from '../services/api';

export interface PR {
  number: number;
  title: string;
  state: 'open' | 'closed' | 'merged';
  created_at: string;
  merged_at: string | null;
  closed_at: string | null;
  user_login: string;
  user_avatar: string;
  additions: number;
  deletions: number;
  changed_files: number;
  reviews_count: number;
}

export interface PRAnalysis {
  total: number;
  open: number;
  merged: number;
  closed: number;
  avgMergeTime: number;
  rejectionRate: number;
  recentPRs: PR[];
}

export function usePRData(projectId: number | null) {
  const [prs, setPrs] = useState<PR[]>([]);
  const [analysis, setAnalysis] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchPRs = useCallback(async () => {
    if (!projectId) {
      setLoading(false);
      return;
    }
    
    setLoading(true);
    setError(null);
    try {
      const [allPRs, stats] = await Promise.all([
        api.getPullRequests(projectId, { limit: 50 }),
        api.getPRStats(projectId),
      ]);

      let totalMergeTime = 0;
      let mergedCount = 0;
      
      allPRs.forEach((pr: PR) => {
        if (pr.state === 'merged' && pr.created_at && pr.merged_at) {
          const created = new Date(pr.created_at);
          const merged = new Date(pr.merged_at);
          totalMergeTime += merged.getTime() - created.getTime();
          mergedCount++;
        }
      });

      const avgMergeTime = mergedCount > 0 
        ? totalMergeTime / mergedCount / (1000 * 60 * 60)
        : 0;

      const rejectionRate = stats.total > 0 
        ? (stats.closed / stats.total) * 100 
        : 0;

      const recentPRs = allPRs
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
        .slice(0, 10);

      setPrs(allPRs);
      setAnalysis({
        total: stats.total || 0,
        open: stats.open || 0,
        merged: stats.merged || 0,
        closed: stats.closed || 0,
        avgMergeTime,
        rejectionRate,
        recentPRs,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch PR data');
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    fetchPRs();
  }, [fetchPRs]);

  return { prs, analysis, loading, error, refetch: fetchPRs };
}
