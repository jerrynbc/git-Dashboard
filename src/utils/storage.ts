import api from '../services/api';

export interface SnapshotData {
  id: string;
  timestamp: number;
  date: string;
  stargazers_count: number;
  forks_count: number;
  open_issues_count: number;
  watchers_count: number;
  totalDownloads: number;
}

export async function getSnapshots(projectId: number): Promise<SnapshotData[]> {
  try {
    const snapshots = await api.getSnapshots(projectId);
    return snapshots.map((s: any, index: number) => ({
      id: s.id?.toString() || index.toString(),
      timestamp: new Date(s.created_at).getTime(),
      date: s.created_at,
      stargazers_count: s.stargazers_count,
      forks_count: s.forks_count,
      open_issues_count: s.open_issues_count,
      watchers_count: s.watchers_count,
      totalDownloads: s.total_downloads || 0,
    }));
  } catch (error) {
    console.error('Error fetching snapshots:', error);
    return [];
  }
}

export async function saveSnapshot(projectId: number, data: Omit<SnapshotData, 'id' | 'timestamp' | 'date'>): Promise<SnapshotData | null> {
  try {
    await api.triggerCollection(projectId);
    const snapshots = await getSnapshots(projectId);
    return snapshots[0] || null;
  } catch (error) {
    console.error('Error saving snapshot:', error);
    return null;
  }
}

export function formatSnapshotDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString('zh-CN', {
    month: 'short',
    day: 'numeric',
  });
}
