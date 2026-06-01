const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

const DB_PATH = process.env.DB_PATH || path.join(__dirname, '../../data/dashboard.db');

let db = null;

async function initDB() {
  const SQL = await initSqlJs();
  
  db = new SQL.Database();
  
  db.run(`
    CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      owner TEXT NOT NULL,
      repo TEXT NOT NULL,
      display_name TEXT,
      description TEXT,
      enabled INTEGER DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      UNIQUE(owner, repo)
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS snapshots (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER NOT NULL,
      created_at TEXT DEFAULT (datetime('now')),
      stargazers_count INTEGER,
      forks_count INTEGER,
      open_issues_count INTEGER,
      watchers_count INTEGER,
      total_downloads INTEGER,
      pr_open_count INTEGER,
      pr_merged_count INTEGER,
      pr_closed_count INTEGER,
      pr_avg_merge_time REAL,
      pr_rejection_rate REAL,
      issue_open_count INTEGER,
      issue_closed_count INTEGER,
      issue_avg_resolution_time REAL,
      issue_resolution_rate REAL,
      contributors_count INTEGER,
      releases_count INTEGER,
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS issues (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER NOT NULL,
      number INTEGER NOT NULL,
      title TEXT,
      state TEXT,
      created_at TEXT,
      closed_at TEXT,
      user_login TEXT,
      user_avatar TEXT,
      labels TEXT,
      comments_count INTEGER,
      fetched_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
      UNIQUE(project_id, number)
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS pull_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER NOT NULL,
      number INTEGER NOT NULL,
      title TEXT,
      state TEXT,
      created_at TEXT,
      merged_at TEXT,
      closed_at TEXT,
      user_login TEXT,
      user_avatar TEXT,
      additions INTEGER,
      deletions INTEGER,
      changed_files INTEGER,
      reviews_count INTEGER,
      fetched_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
      UNIQUE(project_id, number)
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS commits (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER NOT NULL,
      sha TEXT NOT NULL,
      message TEXT,
      author_name TEXT,
      author_email TEXT,
      author_date TEXT,
      committer_name TEXT,
      committer_email TEXT,
      committer_date TEXT,
      fetched_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
      UNIQUE(project_id, sha)
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS releases (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER NOT NULL,
      tag_name TEXT NOT NULL,
      name TEXT,
      body TEXT,
      published_at TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
      UNIQUE(project_id, tag_name)
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS release_downloads (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER NOT NULL,
      release_tag TEXT NOT NULL,
      asset_name TEXT NOT NULL,
      download_count INTEGER,
      fetched_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
      UNIQUE(project_id, release_tag, asset_name)
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS contributors (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER NOT NULL,
      login TEXT NOT NULL,
      avatar_url TEXT,
      html_url TEXT,
      contributions INTEGER,
      fetched_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
      UNIQUE(project_id, login)
    )
  `);

  const DEFAULT_PROJECTS = [
    { owner: 'chaitin', repo: 'chaitin-cli', display_name: 'Chaitin CLI', description: 'Chaitin 统一命令行工具' },
  ];

  for (const proj of DEFAULT_PROJECTS) {
    db.run(
      'INSERT OR IGNORE INTO projects (owner, repo, display_name, description) VALUES (?, ?, ?, ?)',
      [proj.owner, proj.repo, proj.display_name, proj.description]
    );
  }

  saveDB();
}

function saveDB() {
  if (!db) return;
  const data = db.export();
  const buffer = Buffer.from(data);
  
  const dir = path.dirname(DB_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  
  fs.writeFileSync(DB_PATH, buffer);
}

function run(query, params = []) {
  db.run(query, params);
  saveDB();
}

function all(query, params = []) {
  const stmt = db.prepare(query);
  stmt.bind(params);
  const results = [];
  while (stmt.step()) {
    results.push(stmt.getAsObject());
  }
  stmt.free();
  return results;
}

function get(query, params = []) {
  const results = all(query, params);
  return results[0] || null;
}

function getProjects() {
  return all('SELECT * FROM projects ORDER BY created_at DESC');
}

function getProjectById(id) {
  return get('SELECT * FROM projects WHERE id = ?', [id]);
}

function getProjectByOwnerRepo(owner, repo) {
  return get('SELECT * FROM projects WHERE owner = ? AND repo = ?', [owner, repo]);
}

function insertProject(owner, repo, displayName, description) {
  run(
    'INSERT OR IGNORE INTO projects (owner, repo, display_name, description) VALUES (?, ?, ?, ?)',
    [owner, repo, displayName || repo, description || '']
  );
  return getProjectByOwnerRepo(owner, repo);
}

function updateProject(displayName, description, enabled, id) {
  run(
    "UPDATE projects SET display_name = ?, description = ?, enabled = ?, updated_at = datetime('now') WHERE id = ?",
    [displayName, description, enabled, id]
  );
  return getProjectById(id);
}

function deleteProject(id) {
  run('DELETE FROM projects WHERE id = ?', [id]);
}

function insertSnapshot(projectId, stargazersCount, forksCount, openIssuesCount, watchersCount,
  totalDownloads, prOpenCount, prMergedCount, prClosedCount, prAvgMergeTime, prRejectionRate,
  issueOpenCount, issueClosedCount, issueAvgResolutionTime, issueResolutionRate,
  contributorsCount, releasesCount) {
  run(
    `INSERT INTO snapshots (
      project_id, stargazers_count, forks_count, open_issues_count, watchers_count,
      total_downloads, pr_open_count, pr_merged_count, pr_closed_count,
      pr_avg_merge_time, pr_rejection_rate, issue_open_count, issue_closed_count,
      issue_avg_resolution_time, issue_resolution_rate, contributors_count, releases_count
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [projectId, stargazersCount, forksCount, openIssuesCount, watchersCount,
      totalDownloads, prOpenCount, prMergedCount, prClosedCount, prAvgMergeTime, prRejectionRate,
      issueOpenCount, issueClosedCount, issueAvgResolutionTime, issueResolutionRate,
      contributorsCount, releasesCount]
  );
}

function insertIssue(projectId, number, title, state, createdAt, closedAt,
  userLogin, userAvatar, labels, commentsCount) {
  run(
    `INSERT OR REPLACE INTO issues (
      project_id, number, title, state, created_at, closed_at,
      user_login, user_avatar, labels, comments_count
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [projectId, number, title, state, createdAt, closedAt,
      userLogin, userAvatar, labels, commentsCount]
  );
}

function insertPR(projectId, number, title, state, createdAt, mergedAt, closedAt,
  userLogin, userAvatar, additions, deletions, changedFiles, reviewsCount) {
  run(
    `INSERT OR REPLACE INTO pull_requests (
      project_id, number, title, state, created_at, merged_at, closed_at,
      user_login, user_avatar, additions, deletions, changed_files, reviews_count
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [projectId, number, title, state, createdAt, mergedAt, closedAt,
      userLogin, userAvatar, additions, deletions, changedFiles, reviewsCount]
  );
}

function insertCommit(projectId, sha, message, authorName, authorEmail, authorDate,
  committerName, committerEmail, committerDate) {
  run(
    `INSERT OR IGNORE INTO commits (
      project_id, sha, message, author_name, author_email, author_date,
      committer_name, committer_email, committer_date
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [projectId, sha, message, authorName, authorEmail, authorDate,
      committerName, committerEmail, committerDate]
  );
}

function insertRelease(projectId, tagName, name, body, publishedAt) {
  run(
    `INSERT OR REPLACE INTO releases (project_id, tag_name, name, body, published_at)
     VALUES (?, ?, ?, ?, ?)`,
    [projectId, tagName, name, body, publishedAt]
  );
}

function insertReleaseDownload(projectId, releaseTag, assetName, downloadCount) {
  run(
    `INSERT OR REPLACE INTO release_downloads (project_id, release_tag, asset_name, download_count)
     VALUES (?, ?, ?, ?)`,
    [projectId, releaseTag, assetName, downloadCount]
  );
}

function insertContributor(projectId, login, avatarUrl, htmlUrl, contributions) {
  run(
    `INSERT OR REPLACE INTO contributors (project_id, login, avatar_url, html_url, contributions)
     VALUES (?, ?, ?, ?, ?)`,
    [projectId, login, avatarUrl, htmlUrl, contributions]
  );
}

function getProjectSnapshots(projectId, limit = 100) {
  return all(
    `SELECT * FROM snapshots WHERE project_id = ? ORDER BY created_at DESC LIMIT ?`,
    [projectId, limit]
  );
}

function getLatestSnapshot(projectId) {
  return get(
    `SELECT * FROM snapshots WHERE project_id = ? ORDER BY created_at DESC LIMIT 1`,
    [projectId]
  );
}

function getIssues(projectId, state, limit = 50) {
  let query = 'SELECT * FROM issues WHERE project_id = ?';
  const params = [projectId];
  
  if (state) {
    query += ' AND state = ?';
    params.push(state);
  }
  
  query += ' ORDER BY created_at DESC LIMIT ?';
  params.push(limit);
  
  return all(query, params);
}

function getIssueStats(projectId) {
  return get(
    `SELECT 
      COUNT(*) as total,
      SUM(CASE WHEN state = 'open' THEN 1 ELSE 0 END) as open,
      SUM(CASE WHEN state = 'closed' THEN 1 ELSE 0 END) as closed
    FROM issues WHERE project_id = ?`,
    [projectId]
  );
}

function getPRs(projectId, state, limit = 50) {
  let query = 'SELECT * FROM pull_requests WHERE project_id = ?';
  const params = [projectId];
  
  if (state) {
    query += ' AND state = ?';
    params.push(state);
  }
  
  query += ' ORDER BY created_at DESC LIMIT ?';
  params.push(limit);
  
  return all(query, params);
}

function getPRStats(projectId) {
  return get(
    `SELECT 
      COUNT(*) as total,
      SUM(CASE WHEN state = 'open' THEN 1 ELSE 0 END) as open,
      SUM(CASE WHEN state = 'merged' THEN 1 ELSE 0 END) as merged,
      SUM(CASE WHEN state = 'closed' AND merged_at IS NULL THEN 1 ELSE 0 END) as closed
    FROM pull_requests WHERE project_id = ?`,
    [projectId]
  );
}

function getCommits(projectId, limit = 50) {
  return all(
    `SELECT * FROM commits WHERE project_id = ? ORDER BY author_date DESC LIMIT ?`,
    [projectId, limit]
  );
}

function getCommitHeatmap(projectId) {
  const commits = all(
    `SELECT author_date FROM commits WHERE project_id = ? AND author_date >= datetime('now', '-7 days')`,
    [projectId]
  );
  
  const heatmap = Array(7).fill(null).map(() => Array(24).fill(0));
  
  commits.forEach(commit => {
    if (commit.author_date) {
      const date = new Date(commit.author_date);
      const dayOfWeek = date.getDay();
      const hour = date.getHours();
      heatmap[dayOfWeek][hour]++;
    }
  });
  
  return heatmap;
}

function getReleases(projectId) {
  return all(
    `SELECT r.*, 
      (SELECT SUM(download_count) FROM release_downloads 
       WHERE project_id = ? AND release_tag = r.tag_name) as total_downloads
    FROM releases r
    WHERE r.project_id = ?
    ORDER BY published_at DESC
    LIMIT 20`,
    [projectId, projectId]
  );
}

function getReleaseDownloads(projectId, tag) {
  return all(
    `SELECT * FROM release_downloads WHERE project_id = ? AND release_tag = ?`,
    [projectId, tag]
  );
}

function getContributors(projectId) {
  return all(
    `SELECT * FROM contributors WHERE project_id = ? ORDER BY contributions DESC LIMIT 20`,
    [projectId]
  );
}

module.exports = {
  initDB,
  saveDB,
  getProjects,
  getProjectById,
  getProjectByOwnerRepo,
  insertProject,
  updateProject,
  deleteProject,
  insertSnapshot,
  insertIssue,
  insertPR,
  insertCommit,
  insertRelease,
  insertReleaseDownload,
  insertContributor,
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
};
