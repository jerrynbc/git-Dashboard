import { useState, useEffect, useCallback } from 'react';
import api from '../services/api';

export interface Project {
  id: number;
  owner: string;
  repo: string;
  display_name: string;
  description: string;
  enabled: number;
  created_at: string;
  updated_at: string;
}

export function useProjects() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);

  const fetchProjects = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getProjects();
      setProjects(data);
      if (data.length > 0 && !selectedProject) {
        setSelectedProject(data[0]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch projects');
    } finally {
      setLoading(false);
    }
  }, [selectedProject]);

  const addProject = useCallback(async (owner: string, repo: string, displayName?: string, description?: string) => {
    try {
      const project = await api.addProject({ owner, repo, display_name: displayName, description });
      await fetchProjects();
      return project;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add project');
      throw err;
    }
  }, [fetchProjects]);

  const updateProject = useCallback(async (id: number, data: Partial<Project>) => {
    try {
      const project = await api.updateProject(id, data);
      await fetchProjects();
      if (selectedProject?.id === id) {
        setSelectedProject(project);
      }
      return project;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update project');
      throw err;
    }
  }, [fetchProjects, selectedProject]);

  const deleteProject = useCallback(async (id: number) => {
    try {
      await api.deleteProject(id);
      if (selectedProject?.id === id) {
        setSelectedProject(null);
      }
      await fetchProjects();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete project');
      throw err;
    }
  }, [fetchProjects, selectedProject]);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  return {
    projects,
    selectedProject,
    setSelectedProject,
    loading,
    error,
    addProject,
    updateProject,
    deleteProject,
    refresh: fetchProjects,
  };
}
