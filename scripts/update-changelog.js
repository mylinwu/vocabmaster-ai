import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { execSync } from 'child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.join(__dirname, '..');
const packageJsonPath = path.join(rootDir, 'package.json');
const changelogPath = path.join(rootDir, 'CHANGELOG.md');

function getGitCommits() {
  try {
    let lastTag = '';
    try {
      // Try to get the latest tag
      // stdio: 'ignore' prevents output to console on error
      lastTag = execSync('git describe --tags --abbrev=0', { stdio: ['pipe', 'pipe', 'ignore'] }).toString().trim();
    } catch (e) {
      // No tags found
    }

    const range = lastTag ? `${lastTag}..HEAD` : 'HEAD';
    // Get commits with format: - commit message
    const logs = execSync(`git log ${range} --pretty=format:"- %s"`, { encoding: 'utf-8' }).trim();
    return logs;
  } catch (e) {
    console.warn('Warning: Could not fetch git commits.', e.message);
    return '- No changes detected or git not available.';
  }
}

async function updateChangelog() {
  try {
    // 1. Read package.json
    const packageJsonContent = await fs.readFile(packageJsonPath, 'utf-8');
    const packageJson = JSON.parse(packageJsonContent);
    
    // 2. Handle version bumping
    const args = process.argv.slice(2);
    const bumpType = args[0]; // 'major', 'minor', 'patch'
    
    if (bumpType) {
      const [major, minor, patch] = packageJson.version.split('.').map(Number);
      if (bumpType === 'major') packageJson.version = `${major + 1}.0.0`;
      else if (bumpType === 'minor') packageJson.version = `${major}.${minor + 1}.0`;
      else if (bumpType === 'patch') packageJson.version = `${major}.${minor}.${patch + 1}`;
      else {
          console.error('Invalid bump type. Use "major", "minor", or "patch".');
          console.log('Usage: node scripts/update-changelog.js [major|minor|patch]');
          process.exit(1);
      }
      
      await fs.writeFile(packageJsonPath, JSON.stringify(packageJson, null, 2) + '\n');
      console.log(`Bumped version to ${packageJson.version}`);
    }

    const version = packageJson.version;
    const date = new Date().toISOString().split('T')[0];
    const commits = getGitCommits();

    // 3. Read and Update CHANGELOG.md
    let changelog = await fs.readFile(changelogPath, 'utf-8');
    const unreleasedHeader = '## [Unreleased]';
    
    if (changelog.includes(unreleasedHeader)) {
      const newEntryHeader = `## [${version}] - ${date}`;
      
      // Check if this version already exists to avoid duplicates
      if (changelog.includes(`[${version}]`)) {
        console.log(`Version ${version} already exists in CHANGELOG.md. Skipping changelog update.`);
        return;
      }

      // Insert new version and commits below [Unreleased]
      // If [Unreleased] has content, it will be pushed down. 
      // We assume [Unreleased] is usually empty in this workflow, or its content belongs to this release.
      // But since we are fetching git commits, let's prepend them to the new section.
      
      // However, standard keep-a-changelog flow: 
      // [Unreleased] contains changes since last release.
      // When releasing, we rename [Unreleased] to [Version] and create a new empty [Unreleased].
      // BUT, if the user hasn't been maintaining [Unreleased] manually, we need to inject commits.
      
      // Hybrid approach: 
      // 1. Keep existing content under [Unreleased] (if any) and move it to [Version].
      // 2. ALSO inject git commits if the section was empty? 
      // Let's just inject the git commits under the new version header.
      
      changelog = changelog.replace(
        unreleasedHeader,
        `${unreleasedHeader}\n\n${newEntryHeader}\n\n${commits}`
      );
      
      await fs.writeFile(changelogPath, changelog);
      console.log(`Updated CHANGELOG.md for version ${version}`);
    } else {
      // If no [Unreleased] section, just prepend the new version
      const newEntry = `\n## [${version}] - ${date}\n\n${commits}\n`;
      const insertPosition = changelog.indexOf('# Changelog') + '# Changelog'.length;
      
      if (insertPosition !== -1) {
         changelog = changelog.slice(0, insertPosition) + '\n\n' + unreleasedHeader + '\n' + newEntry + changelog.slice(insertPosition);
      } else {
         changelog = '# Changelog\n\n' + unreleasedHeader + '\n' + newEntry + changelog;
      }
      
      await fs.writeFile(changelogPath, changelog);
      console.log(`Created [Unreleased] and updated CHANGELOG.md for version ${version}`);
    }
  } catch (error) {
    console.error('Error updating changelog:', error);
    process.exit(1);
  }
}

updateChangelog();
