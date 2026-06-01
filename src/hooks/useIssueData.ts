import { useState, useEffect, useCallback } from 'react';
import api from '../services/api';

export interface Issue {
  number: number;
  title: string;
  state: 'open' | 'closed';
  created_at: string;
  closed_at: string | null;
  labels: string;
  user_login: string;
  user_avatar: string;
  comments_count: number;
}

export interface IssueAnalysis {
  openCount: number;
  closedCount: number;
  totalCount: number;
  avgResolutionTime: number;
  recentIssues: Issue[];
  labelDistribution: Record<string, number>;
}

export function useIssueData(projectId: number | null) {
  const [issues, setIssues] = useState<Issue[]>([]);
  const [analysis, setAnalysis] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchIssues = useCallback(async () => {
    if (!projectId) {
      setLoading(false);
      return;
    }
    
    setLoading(true);
    setError(null);
    try {
      const [openIssues, closedIssues, stats] = await Promise.all([
        api.getIssues(projectId, { state: 'open', limit: 50 }),
        api.getIssues(projectId, { state: 'closed', limit: 50 }),
        api.getIssueStats(projectId),
      ]);

      const allIssues = [...openIssues, ...closedIssues];
      
      const labelDistribution: Record<string, number> = {};
      allIssues.forEach(issue => {
        const labels = JSON.parse(issue.labels || '[]');
        labels.forEach((label: any) => {
          labelDistribution[label.name] = (labelDistribution[label.name] || 0) + 1;
        });
      });

      let totalResolutionTime = 0;
      let resolvedCount = 0;
      closedIssues.forEach((issue: Issue) => {
        if (issue.closed_at) {
          const created = new Date(issue.created_at);
          const closed = new Date(issue.closed_at);
          totalResolutionTime += closed.getTime() - created.getTime();
          resolvedCount++;
        }
      });

      const avgResolutionTime = resolvedCount > 0 
        ? totalResolutionTime / resolvedCount / (1000 * 60 * 60 * 24)
        : 0;

      const recentIssues = allIssues
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
        .slice(0, 10);

      setIssues(allIssues);
      setAnalysis({
        openCount: stats.open || 0,
        closedCount: stats.closed || 0,
        totalCount: stats.total || 0,
        avgResolutionTime,
        recentIssues,
        labelDistribution,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch issues');
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    fetchIssues();
  }, [fetchIssues]);

  return { issues, analysis, loading, error, refetch: fetchIssues };
}
