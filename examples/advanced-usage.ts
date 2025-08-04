/**
 * Advanced usage example for Azure Blob Storage Provider
 *
 * This example demonstrates advanced scenarios like batch operations,
 * error handling, and file management patterns.
 */

import { AzureBlobStorageProvider } from '../src/index';
import { StorageProvider } from 'aab_node_storage_core';

async function advancedExample() {
  // Create provider instance
  const provider: StorageProvider = new AzureBlobStorageProvider({
    connectionString: process.env.AZURE_STORAGE_CONNECTION_STRING || 'your-connection-string-here',
    containerName: process.env.AZURE_STORAGE_CONTAINER_NAME || 'advanced-example',
  });

  try {
    console.log('🚀 Starting advanced Azure Blob Storage example...\n');

    // 1. Batch file upload
    console.log('📦 Batch file upload...');
    const files = [
      { path: 'documents/readme.md', content: '# Project Documentation\n\nThis is the main readme file.' },
      { path: 'documents/changelog.md', content: '# Changelog\n\n## v1.0.0\n- Initial release' },
      { path: 'config/app.json', content: JSON.stringify({ name: 'MyApp', version: '1.0.0' }) },
      { path: 'config/database.json', content: JSON.stringify({ host: 'localhost', port: 5432 }) },
      {
        path: 'logs/app.log',
        content: '2025-01-01 00:00:00 - Application started\n2025-01-01 00:01:00 - User logged in',
      },
    ];

    for (const file of files) {
      const data = Buffer.from(file.content, 'utf-8');
      await provider.put(file.path, data);
      console.log(`✅ Uploaded: ${file.path}`);
    }

    // 2. Directory-based file listing
    console.log('\n📂 Listing files by directory...');
    const directories = ['documents/', 'config/', 'logs/'];

    for (const dir of directories) {
      const dirFiles = await provider.list(dir);
      console.log(`📁 ${dir}: [${dirFiles.join(', ')}]`);
    }

    // 3. File content modification
    console.log('\n✏️ Modifying existing file...');
    const configContent = await provider.get('config/app.json');
    const config = JSON.parse(configContent.toString('utf-8'));
    config.lastModified = new Date().toISOString();
    config.version = '1.0.1';

    const updatedConfig = Buffer.from(JSON.stringify(config, null, 2), 'utf-8');
    await provider.put('config/app.json', updatedConfig);
    console.log('✅ Updated app.json with new version and timestamp');

    // 4. File backup scenario
    console.log('\n💾 Creating backup copies...');
    const backupTimestamp = new Date().toISOString().replace(/[:.]/g, '-');

    for (const file of ['config/app.json', 'config/database.json']) {
      const content = await provider.get(file);
      const backupPath = `backups/${backupTimestamp}/${file}`;
      await provider.put(backupPath, content);
      console.log(`✅ Backed up: ${file} → ${backupPath}`);
    }

    // 5. Error handling examples
    console.log('\n⚠️  Testing error handling...');

    // Test file not found
    try {
      await provider.get('non-existent-file.txt');
    } catch (error) {
      console.log(`✅ Correctly handled missing file: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }

    // Test empty path
    try {
      await provider.put('', Buffer.from('test'));
    } catch (error) {
      console.log(`✅ Correctly handled empty path: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }

    // 6. File statistics and analysis
    console.log('\n📊 File analysis...');
    const allFiles = await provider.list('');
    const fileSizes: { [key: string]: number } = {};

    console.log(`📈 Total files: ${allFiles.length}`);

    // Get sizes of first few files as example
    for (const file of allFiles.slice(0, 5)) {
      try {
        const content = await provider.get(file);
        fileSizes[file] = content.length;
      } catch (error) {
        console.log(`⚠️  Could not get size for ${file}`);
      }
    }

    console.log('📏 File sizes (first 5 files):');
    Object.entries(fileSizes).forEach(([file, size]) => {
      console.log(`   ${file}: ${size} bytes`);
    });

    // 7. Selective cleanup
    console.log('\n🧹 Selective cleanup...');

    // Delete log files
    const logFiles = await provider.list('logs/');
    for (const logFile of logFiles) {
      await provider.delete(`logs/${logFile}`);
      console.log(`✅ Deleted log file: logs/${logFile}`);
    }

    // Keep config and documents, just show what would be deleted
    const configFiles = await provider.list('config/');
    const docFiles = await provider.list('documents/');

    console.log(`ℹ️  Keeping ${configFiles.length} config files and ${docFiles.length} document files`);
    console.log('ℹ️  (Use provider.delete() to remove them if needed)');

    console.log('\n🎉 Advanced example completed successfully!');
  } catch (error) {
    console.error('❌ Error in advanced example:', error instanceof Error ? error.message : 'Unknown error');

    if (error instanceof Error && error.message.includes('Connection string')) {
      console.log('\n💡 Tip: Set environment variables:');
      console.log('   export AZURE_STORAGE_CONNECTION_STRING="your-connection-string"');
      console.log('   export AZURE_STORAGE_CONTAINER_NAME="your-container-name"');
    }
  }
}

// Helper function for file synchronization between two providers
async function syncFiles(sourceProvider: StorageProvider, targetProvider: StorageProvider, pathPrefix = '') {
  console.log(`🔄 Syncing files from source to target${pathPrefix ? ` (prefix: ${pathPrefix})` : ''}...`);

  try {
    const files = await sourceProvider.list(pathPrefix);

    for (const file of files) {
      const fullPath = pathPrefix ? `${pathPrefix}${file}` : file;
      const content = await sourceProvider.get(fullPath);
      await targetProvider.put(fullPath, content);
      console.log(`✅ Synced: ${fullPath}`);
    }

    console.log(`🎉 Sync completed: ${files.length} files`);
  } catch (error) {
    console.error('❌ Sync failed:', error instanceof Error ? error.message : 'Unknown error');
  }
}

// Run the example if this file is executed directly
if (require.main === module) {
  advancedExample().catch(console.error);
}

export { advancedExample, syncFiles };
