import checkbox from '@inquirer/checkbox';
import confirm from '@inquirer/confirm';
import chalk from 'chalk';
import { execSync, spawn } from 'child_process';
import { Command } from 'commander';
import * as fs from 'fs';
import { readFile, writeFile } from 'fs/promises';
import { join } from 'path';

interface OutdatedPackage {
  name: string;
  current: string;
  latest: string;
  type: 'dependencies' | 'devDependencies';
  workspace: string;
}

interface PackageJson {
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  [key: string]: any;
}

async function getOutdatedPackages(): Promise<OutdatedPackage[]> {
  try {
    const result = execSync('pnpm outdated --format json', { encoding: 'utf8' });
    const outdated = JSON.parse(result);

    const packages: OutdatedPackage[] = [];

    // Process outdated packages from all workspaces
    for (const [workspace, deps] of Object.entries(outdated)) {
      for (const [name, info] of Object.entries(deps as any)) {
        const pkgInfo = info as any;
        packages.push({
          name,
          current: pkgInfo.current,
          latest: pkgInfo.latest,
          type: pkgInfo.type || 'dependencies',
          workspace: workspace === '.' ? 'root' : workspace,
        });
      }
    }

    return packages;
  } catch (error) {
    console.log(chalk.yellow('No outdated packages found or error checking outdated packages'));
    return [];
  }
}

async function updatePackageJson(packagePath: string, updates: OutdatedPackage[]): Promise<void> {
  const packageJsonPath = join(packagePath, 'package.json');

  if (!fs.existsSync(packageJsonPath)) {
    return;
  }

  const content = await readFile(packageJsonPath, 'utf8');
  const pkg = JSON.parse(content) as PackageJson;

  let updated = false;

  for (const update of updates) {
    const deps = pkg[update.type];
    if (deps && deps[update.name]) {
      deps[update.name] = `^${update.latest}`;
      updated = true;
    }
  }

  if (updated) {
    await writeFile(packageJsonPath, JSON.stringify(pkg, null, 2) + '\n');
    console.log(chalk.green(`✅ Updated ${packageJsonPath}`));
  }
}

async function runPnpmInstall(): Promise<void> {
  return new Promise((resolve, reject) => {
    console.log(chalk.blue('\n📦 Installing updated dependencies...'));

    const install = spawn('pnpm', ['install'], {
      stdio: 'inherit',
      cwd: process.cwd(),
    });

    install.on('close', (code) => {
      if (code === 0) {
        console.log(chalk.green('✅ Dependencies installed successfully'));
        resolve();
      } else {
        reject(new Error(`pnpm install failed with code ${code}`));
      }
    });

    install.on('error', reject);
  });
}

async function rebuildPackages(): Promise<void> {
  return new Promise((resolve, reject) => {
    console.log(chalk.blue('\n🔨 Rebuilding packages...'));

    const build = spawn('pnpm', ['run', 'build'], {
      stdio: 'inherit',
      cwd: process.cwd(),
    });

    build.on('close', (code) => {
      if (code === 0) {
        console.log(chalk.green('✅ Packages rebuilt successfully'));
        resolve();
      } else {
        reject(new Error(`Build failed with code ${code}`));
      }
    });

    build.on('error', reject);
  });
}

function displayOutdatedPackages(packages: OutdatedPackage[]): void {
  if (packages.length === 0) {
    console.log(chalk.green('🎉 All packages are up to date!'));
    return;
  }

  console.log(chalk.blue('\n📋 Outdated packages found:\n'));

  const table = packages.map(pkg => ({
    Package: pkg.name,
    Current: pkg.current,
    Latest: pkg.latest,
    Type: pkg.type,
    Workspace: pkg.workspace,
  }));

  console.table(table);
}

async function performUpgrade(selectedPackages: OutdatedPackage[]): Promise<void> {
  if (selectedPackages.length === 0) {
    console.log(chalk.yellow('No packages selected for upgrade'));
    return;
  }

  console.log(chalk.blue(`\n🔄 Upgrading ${selectedPackages.length} package(s)...`));

  // Group packages by workspace
  const workspaceUpdates = new Map<string, OutdatedPackage[]>();

  for (const pkg of selectedPackages) {
    const workspacePath = pkg.workspace === 'root' ? '.' : pkg.workspace;
    if (!workspaceUpdates.has(workspacePath)) {
      workspaceUpdates.set(workspacePath, []);
    }
    workspaceUpdates.get(workspacePath)!.push(pkg);
  }

  // Update package.json files
  for (const [workspace, updates] of workspaceUpdates) {
    await updatePackageJson(workspace, updates);
  }

  // Install updated dependencies
  await runPnpmInstall();

  // Rebuild packages
  await rebuildPackages();

  console.log(chalk.green('\n🎉 Upgrade completed successfully!'));
}

export const upgradeCommand = new Command('upgrade')
  .description('Upgrade dependencies to their latest versions')
  .option('-y, --yes', 'Skip confirmation and upgrade all packages')
  .option('--deps-only', 'Only upgrade regular dependencies')
  .option('--dev-deps-only', 'Only upgrade dev dependencies')
  .action(async (options) => {
    try {
      console.log(chalk.blue.bold('🚀 Baze Package Upgrade Tool\n'));

      // Check for outdated packages
      console.log(chalk.cyan('Checking for outdated packages...'));
      const outdatedPackages = await getOutdatedPackages();

      // Filter packages based on options
      let filteredPackages = outdatedPackages;
      if (options.depsOnly) {
        filteredPackages = outdatedPackages.filter(pkg => pkg.type === 'dependencies');
      } else if (options.devDepsOnly) {
        filteredPackages = outdatedPackages.filter(pkg => pkg.type === 'devDependencies');
      }

      if (filteredPackages.length === 0) {
        displayOutdatedPackages(outdatedPackages);
        return;
      }

      displayOutdatedPackages(filteredPackages);

      let selectedPackages: OutdatedPackage[];

      if (options.yes) {
        // Upgrade all packages without confirmation
        selectedPackages = filteredPackages;
      } else {
        // Interactive selection
        const choices = filteredPackages.map(pkg => ({
          name: `${pkg.name} (${pkg.current} → ${pkg.latest}) [${pkg.workspace}]`,
          value: pkg,
          checked: false,
        }));

        const answers = await checkbox({
          message: 'Select packages to upgrade:',
          choices,
          pageSize: 15,
        });

        if (answers.length === 0) {
          console.log(chalk.yellow('No packages selected. Upgrade cancelled.'));
          return;
        }

        selectedPackages = answers;
      }

      // Confirm upgrade
      const confirmUpgrade = await confirm({
        message: `Upgrade ${selectedPackages.length} package(s)?`,
        default: true,
      });

      if (!confirmUpgrade) {
        console.log(chalk.yellow('Upgrade cancelled.'));
        return;
      }

      // Perform the upgrade
      await performUpgrade(selectedPackages);

    } catch (error) {
      console.error(chalk.red('Error during upgrade:'), error);
      process.exit(1);
    }
  });
