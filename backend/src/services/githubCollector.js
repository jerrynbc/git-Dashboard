const axios = require('axios');
const {
  getProjects,
  getProjectById,
  getProjectByOwnerRepo,
  insertProject,
  insertSnapshot,
  insertIssue,
  insertPR,
  insertCommit,
  insertRelease,
  insertReleaseDownload,
  insertContributor
} = require('../database');

const GITHUB_API = 'https://api.github.com';

const githubClient = axios.create({
  baseURL: GITHUB_API,
  headers: {
    'Accept': 'application/vnd.github.v3+json',
    ...(process.env.GITHUB_TOKEN && { 'Authorization': `token ${process.env.GITHUB_TOKEN}` })
  }
});

async function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function fetchWithRetry(url, retries = 3) {
  for (let i = 0; i < retries; i++) {
    try {
      const response = await githubClient.get(url);
      return response.data;
    } catch (error) {
      if (i === retries - 1) throw error;
      console.log(`Retry ${i + 1}/${retries} for ${url}`);
      await sleep(1000 * (i + 1));
    }
  }
}

async function fetchProjectData(project) {
  const { id, owner, repo } = project;
  console.log(`\n🔄 Collecting data for ${owner}/${repo}...`);
  
  try {
    const repoInfo = await fetchWithRetry(`/repos/${owner}/${repo}`);
    
    const issueStats = await fetchIssues(id, owner, repo);
    const prStats = await fetchPRs(id, owner, repo);
    await fetchCommits(id, owner, repo);
    await fetchReleases(id, owner, repo);
    await fetchContributors(id, owner, repo);
    const totalDownloads = await calculateTotalDownloads(id, owner, repo);
    
    insertSnapshot(
      id,
      repoInfo.stargazers_count,
      repoInfo.forks_count,
      repoInfo.open_issues_count,
      repoInfo.watchers_count,
      totalDownloads,
      prStats.openCount,
      prStats.mergedCount,
      prStats.closedCount,
      prStats.avgMergeTime,
      prStats.rejectionRate,
      issueStats.openCount,
      issueStats.closedCount,
      issueStats.avgResolutionTime,
      issueStats.resolutionRate,
      0,
      0
    );
    
    console.log(`✅ ${owner}/${repo} data collected successfully`);
    return { success: true, repo: `${owner}/${repo}` };
  } catch (error) {
    console.error(`❌ Failed to collect data for ${owner}/${repo}:`, error.message);
    return { success: false, repo: `${owner}/${repo}`, error: error.message };
  }
}

async function fetchIssues(projectId, owner, repo) {
  console.log(`  - Fetching issues...`);
  const allIssues = [];
  
  const states = ['open', 'closed'];
  for (const state of states) {
    let page = 1;
    while (page <= 5) {
      try {
        const issues = await fetchWithRetry(
          `/repos/${owner}/${repo}/issues?state=${state}&per_page=100&page=${page}`
        );
        const filteredIssues = issues.filter(issue => !issue.pull_request);
        allIssues.push(...filteredIssues);
        if (issues.length < 100) break;
        page++;
        await sleep(100);
      } catch (error) {
        console.error(`    Error fetching ${state} issues page ${page}:`, error.message);
        break;
      }
    }
  }

  let totalResolutionTime = 0;
  let resolvedCount = 0;

  for (const issue of allIssues) {
    if (issue.state === 'closed' && issue.closed_at) {
      const created = new Date(issue.created_at);
      const closed = new Date(issue.closed_at);
      totalResolutionTime += closed.getTime() - created.getTime();
      resolvedCount++;
    }

    insertIssue(
      projectId,
      issue.number,
      issue.title,
      issue.state,
      issue.created_at,
      issue.closed_at,
      issue.user?.login,
      issue.user?.avatar_url,
      JSON.stringify(issue.labels || []),
      issue.comments
    );
  }

  const openCount = allIssues.filter(i => i.state === 'open').length;
  const closedCount = allIssues.filter(i => i.state === 'closed').length;
  const avgResolutionTime = resolvedCount > 0 
    ? (totalResolutionTime / resolvedCount) / (1000 * 60 * 60 * 24)
    : 0;
  const resolutionRate = allIssues.length > 0 
    ? (closedCount / allIssues.length) * 100
    : 0;

  return { openCount, closedCount, avgResolutionTime, resolutionRate };
}

async function fetchPRs(projectId, owner, repo) {
  console.log(`  - Fetching PRs...`);
  const allPRs = [];
  
  const states = ['open', 'closed'];
  for (const state of states) {
    let page = 1;
    while (page <= 5) {
      try {
        const prs = await fetchWithRetry(
          `/repos/${owner}/${repo}/pulls?state=${state}&per_page=100&page=${page}`
        );
        allPRs.push(...prs);
        if (prs.length < 100) break;
        page++;
        await sleep(100);
      } catch (error) {
        console.error(`    Error fetching ${state} PRs page ${page}:`, error.message);
        break;
      }
    }
  }

  let totalMergeTime = 0;
  let mergedCount = 0;
  let closedCount = 0;

  for (const pr of allPRs) {
    const state = pr.merged_at ? 'merged' : pr.state;
    
    if (state === 'merged' && pr.created_at && pr.merged_at) {
      const created = new Date(pr.created_at);
      const merged = new Date(pr.merged_at);
      totalMergeTime += merged.getTime() - created.getTime();
      mergedCount++;
    } else if (state === 'closed' && !pr.merged_at) {
      closedCount++;
    }

    insertPR(
      projectId,
      pr.number,
      pr.title,
      state,
      pr.created_at,
      pr.merged_at,
      pr.closed_at,
      pr.user?.login,
      pr.user?.avatar_url,
      pr.additions || 0,
      pr.deletions || 0,
      pr.changed_files || 0,
      pr.review_comments || 0
    );
  }

  const openCount = allPRs.filter(pr => !pr.merged_at && pr.state === 'open').length;
  const avgMergeTime = mergedCount > 0 ? (totalMergeTime / mergedCount) / (1000 * 60 * 60) : 0;
  const rejectionRate = allPRs.length > 0 ? (closedCount / allPRs.length) * 100 : 0;

  return { openCount, mergedCount, closedCount, avgMergeTime, rejectionRate };
}

async function fetchCommits(projectId, owner, repo) {
  console.log(`  - Fetching commits...`);
  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  
  try {
    const commits = await fetchWithRetry(
      `/repos/${owner}/${repo}/commits?since=${thirtyDaysAgo.toISOString()}&per_page=100`
    );

    for (const commit of commits) {
      insertCommit(
        projectId,
        commit.sha,
        commit.commit?.message,
        commit.commit?.author?.name,
        commit.commit?.author?.email,
        commit.commit?.author?.date,
        commit.commit?.committer?.name,
        commit.commit?.committer?.email,
        commit.commit?.committer?.date
      );
    }
  } catch (error) {
    console.error(`    Error fetching commits:`, error.message);
  }
}

async function fetchReleases(projectId, owner, repo) {
  console.log(`  - Fetching releases...`);
  try {
    const releases = await fetchWithRetry(
      `/repos/${owner}/${repo}/releases?per_page=10`
    );

    for (const release of releases) {
      insertRelease(
        projectId,
        release.tag_name,
        release.name || release.tag_name,
        release.body,
        release.published_at
      );

      if (release.assets) {
        for (const asset of release.assets) {
          insertReleaseDownload(
            projectId,
            release.tag_name,
            asset.name,
            asset.download_count
          );
        }
      }
    }
  } catch (error) {
    console.error(`    Error fetching releases:`, error.message);
  }
}

async function fetchContributors(projectId, owner, repo) {
  console.log(`  - Fetching contributors...`);
  try {
    const contributors = await fetchWithRetry(
      `/repos/${owner}/${repo}/contributors?per_page=20`
    );

    for (const contributor of contributors) {
      insertContributor(
        projectId,
        contributor.login,
        contributor.avatar_url,
        contributor.html_url,
        contributor.contributions
      );
    }
  } catch (error) {
    console.error(`    Error fetching contributors:`, error.message);
  }
}

async function calculateTotalDownloads(projectId, owner, repo) {
  console.log(`  - Calculating downloads...`);
  try {
    const releases = await fetchWithRetry(
      `/repos/${owner}/${repo}/releases?per_page=30`
    );

    let total = 0;
    for (const release of releases) {
      if (release.assets) {
        for (const asset of release.assets) {
          total += asset.download_count;
          insertReleaseDownload(
            projectId,
            release.tag_name,
            asset.name,
            asset.download_count
          );
        }
      }
    }
    return total;
  } catch (error) {
    console.error(`    Error calculating downloads:`, error.message);
    return 0;
  }
}

async function collectAllData() {
  console.log('\n========================================');
  console.log('⏰ Starting data collection for all projects');
  console.log('========================================');
  
  const startTime = Date.now();
  const projects = getProjects();
  const enabledProjects = projects.filter(p => p.enabled);
  
  console.log(`\nFound ${enabledProjects.length} enabled project(s):`);
  enabledProjects.forEach(p => console.log(`  - ${p.owner}/${p.repo}`));
  
  const results = [];
  
  for (const project of enabledProjects) {
    const result = await fetchProjectData(project);
    results.push(result);
  }
  
  const duration = ((Date.now() - startTime) / 1000).toFixed(2);
  const successCount = results.filter(r => r.success).length;
  
  console.log(`\n========================================`);
  console.log(`✅ Data collection complete in ${duration}s`);
  console.log(`   Success: ${successCount}/${enabledProjects.length}`);
  console.log('========================================');
  
  return { 
    success: successCount === enabledProjects.length, 
    duration, 
    results 
  };
}

async function collectSingleProject(projectId) {
  const project = getProjectById(projectId);
  if (!project) {
    throw new Error(`Project ${projectId} not found`);
  }
  return await fetchProjectData(project);
}

async function addProject(owner, repo, displayName, description) {
  const existing = getProjectByOwnerRepo(owner, repo);
  if (existing) {
    return existing;
  }
  
  insertProject(owner, repo, displayName || repo, description || '');
  const newProject = getProjectByOwnerRepo(owner, repo);
  
  if (newProject) {
    await fetchProjectData(newProject);
  }
  
  return newProject;
}

if (require.main === module) {
  collectAllData()
    .then(result => {
      console.log('Result:', result);
      process.exit(result.success ? 0 : 1);
    })
    .catch(error => {
      console.error('Fatal error:', error);
      process.exit(1);
    });
}

module.exports = { 
  collectAllData, 
  collectSingleProject,
  addProject,
  fetchProjectData
};
