const express = require('express');
const cors = require('cors');
const {
  getProjects,
  getProjectById,
  getProjectByOwnerRepo,
  insertProject,
  updateProject,
  deleteProject,
  getProjectSnapshots,
  getLatestSnapshot,
  getIssues,
  getIssueStats,
  getPRs,
  getPRStats,
  getCommits,
  getCommitHeatmap,
  getReleases,
  getReleaseDownloads,
  getContributors
} = require('./database');
const { 
  collectAllData, 
  collectSingleProject,
  addProject
} = require('./services/githubCollector');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.get('/api/projects', (req, res) => {
  try {
    const projects = getProjects();
    res.json(projects);
  } catch (error) {
    console.error('Error fetching projects:', error);
    res.status(500).json({ error: 'Failed to fetch projects' });
  }
});

app.get('/api/projects/:id', (req, res) => {
  try {
    const project = getProjectById(parseInt(req.params.id));
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }
    res.json(project);
  } catch (error) {
    console.error('Error fetching project:', error);
    res.status(500).json({ error: 'Failed to fetch project' });
  }
});

app.post('/api/projects', async (req, res) => {
  try {
    const { owner, repo, display_name, description } = req.body;
    if (!owner || !repo) {
      return res.status(400).json({ error: 'Owner and repo are required' });
    }
    
    const project = await addProject(owner, repo, display_name, description);
    res.json(project);
  } catch (error) {
    console.error('Error adding project:', error);
    res.status(500).json({ error: 'Failed to add project' });
  }
});

app.put('/api/projects/:id', (req, res) => {
  try {
    const { display_name, description, enabled } = req.body;
    const project = updateProject(display_name, description, enabled ? 1 : 0, parseInt(req.params.id));
    res.json(project);
  } catch (error) {
    console.error('Error updating project:', error);
    res.status(500).json({ error: 'Failed to update project' });
  }
});

app.delete('/api/projects/:id', (req, res) => {
  try {
    deleteProject(parseInt(req.params.id));
    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting project:', error);
    res.status(500).json({ error: 'Failed to delete project' });
  }
});

app.get('/api/projects/:projectId/snapshots', (req, res) => {
  try {
    const { projectId } = req.params;
    const snapshots = getProjectSnapshots(parseInt(projectId));
    res.json(snapshots);
  } catch (error) {
    console.error('Error fetching snapshots:', error);
    res.status(500).json({ error: 'Failed to fetch snapshots' });
  }
});

app.get('/api/projects/:projectId/snapshots/latest', (req, res) => {
  try {
    const { projectId } = req.params;
    const snapshot = getLatestSnapshot(parseInt(projectId));
    res.json(snapshot || null);
  } catch (error) {
    console.error('Error fetching latest snapshot:', error);
    res.status(500).json({ error: 'Failed to fetch latest snapshot' });
  }
});

app.get('/api/projects/:projectId/issues', (req, res) => {
  try {
    const { projectId } = req.params;
    const { state, limit = 50 } = req.query;
    const issues = getIssues(parseInt(projectId), state, parseInt(limit));
    res.json(issues);
  } catch (error) {
    console.error('Error fetching issues:', error);
    res.status(500).json({ error: 'Failed to fetch issues' });
  }
});

app.get('/api/projects/:projectId/issues/stats', (req, res) => {
  try {
    const { projectId } = req.params;
    const stats = getIssueStats(parseInt(projectId));
    res.json(stats);
  } catch (error) {
    console.error('Error fetching issue stats:', error);
    res.status(500).json({ error: 'Failed to fetch issue stats' });
  }
});

app.get('/api/projects/:projectId/pull-requests', (req, res) => {
  try {
    const { projectId } = req.params;
    const { state, limit = 50 } = req.query;
    const prs = getPRs(parseInt(projectId), state, parseInt(limit));
    res.json(prs);
  } catch (error) {
    console.error('Error fetching PRs:', error);
    res.status(500).json({ error: 'Failed to fetch pull requests' });
  }
});

app.get('/api/projects/:projectId/pull-requests/stats', (req, res) => {
  try {
    const { projectId } = req.params;
    const stats = getPRStats(parseInt(projectId));
    res.json(stats);
  } catch (error) {
    console.error('Error fetching PR stats:', error);
    res.status(500).json({ error: 'Failed to fetch PR stats' });
  }
});

app.get('/api/projects/:projectId/commits', (req, res) => {
  try {
    const { projectId } = req.params;
    const { limit = 50 } = req.query;
    const commits = getCommits(parseInt(projectId), parseInt(limit));
    res.json(commits);
  } catch (error) {
    console.error('Error fetching commits:', error);
    res.status(500).json({ error: 'Failed to fetch commits' });
  }
});

app.get('/api/projects/:projectId/commits/heatmap', (req, res) => {
  try {
    const { projectId } = req.params;
    const heatmap = getCommitHeatmap(parseInt(projectId));
    res.json(heatmap);
  } catch (error) {
    console.error('Error fetching commit heatmap:', error);
    res.status(500).json({ error: 'Failed to fetch commit heatmap' });
  }
});

app.get('/api/projects/:projectId/releases', (req, res) => {
  try {
    const { projectId } = req.params;
    const releases = getReleases(parseInt(projectId));
    res.json(releases);
  } catch (error) {
    console.error('Error fetching releases:', error);
    res.status(500).json({ error: 'Failed to fetch releases' });
  }
});

app.get('/api/projects/:projectId/releases/:tag/downloads', (req, res) => {
  try {
    const { projectId, tag } = req.params;
    const downloads = getReleaseDownloads(parseInt(projectId), tag);
    res.json(downloads);
  } catch (error) {
    console.error('Error fetching release downloads:', error);
    res.status(500).json({ error: 'Failed to fetch release downloads' });
  }
});

app.get('/api/projects/:projectId/contributors', (req, res) => {
  try {
    const { projectId } = req.params;
    const contributors = getContributors(parseInt(projectId));
    res.json(contributors);
  } catch (error) {
    console.error('Error fetching contributors:', error);
    res.status(500).json({ error: 'Failed to fetch contributors' });
  }
});

app.get('/api/projects/:projectId/stats/overview', (req, res) => {
  try {
    const { projectId } = req.params;
    const project = getProjectById(parseInt(projectId));
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }
    
    const snapshot = getLatestSnapshot(parseInt(projectId));
    const issueStats = getIssueStats(parseInt(projectId));
    const prStats = getPRStats(parseInt(projectId));
    const contributors = getContributors(parseInt(projectId));
    const releases = getReleases(parseInt(projectId));
    
    res.json({
      project,
      snapshot,
      issues: issueStats,
      pullRequests: prStats,
      contributorsCount: contributors.length,
      releasesCount: releases.length
    });
  } catch (error) {
    console.error('Error fetching stats overview:', error);
    res.status(500).json({ error: 'Failed to fetch stats overview' });
  }
});

app.post('/api/collect', async (req, res) => {
  try {
    const result = await collectAllData();
    res.json(result);
  } catch (error) {
    console.error('Error collecting data:', error);
    res.status(500).json({ error: 'Failed to collect data' });
  }
});

app.post('/api/projects/:projectId/collect', async (req, res) => {
  try {
    const { projectId } = req.params;
    const result = await collectSingleProject(parseInt(projectId));
    res.json(result);
  } catch (error) {
    console.error('Error collecting project data:', error);
    res.status(500).json({ error: 'Failed to collect project data' });
  }
});

async function startServer() {
  const { initDB } = require('./database');
  await initDB();
  console.log('✅ Database initialized');
  
  if (process.env.ENABLE_CRON !== 'false') {
    require('./cron/scheduler');
  }
  
  app.listen(PORT, () => {
    console.log(`\n🚀 Server running on port ${PORT}`);
    console.log(`📊 API available at http://localhost:${PORT}/api\n`);
  });
}

startServer().catch(error => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
