import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.join(__dirname, '..');
const packageJsonPath = path.join(rootDir, 'package.json');
const changelogPath = path.join(rootDir, 'CHANGELOG.md');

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

      // Move current Unreleased content to the new version
      changelog = changelog.replace(
        unreleasedHeader,
        `${unreleasedHeader}\n\n${newEntryHeader}`
      );
      
      await fs.writeFile(changelogPath, changelog);
      console.log(`Updated CHANGELOG.md for version ${version}`);
    } else {
      // If no [Unreleased] section, just prepend the new version
      const newEntry = `\n## [${version}] - ${date}\n`;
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
