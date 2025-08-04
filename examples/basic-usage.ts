/**
 * Basic usage example for Azure Blob Storage Provider
 *
 * This example demonstrates basic file operations using the Azure Blob Storage provider.
 * Make sure to set your Azure Storage connection string and container name.
 */

import { AzureBlobStorageProvider } from '../src/index';

async function basicExample() {
  // Create provider instance
  // Replace with your actual Azure Storage connection string and container name
  const provider = new AzureBlobStorageProvider({
    connectionString: process.env.AZURE_STORAGE_CONNECTION_STRING || 'your-connection-string-here',
    containerName: process.env.AZURE_STORAGE_CONTAINER_NAME || 'example-container',
  });

  try {
    console.log('🚀 Starting Azure Blob Storage example...\n');

    // 1. Store some text data
    console.log('📝 Storing text file...');
    const textData = Buffer.from('Hello from Azure Blob Storage!\nThis is a test file.', 'utf-8');
    await provider.put('examples/hello.txt', textData);
    console.log('✅ Text file stored successfully');

    // 2. Store some JSON data
    console.log('\n📋 Storing JSON file...');
    const jsonData = Buffer.from(
      JSON.stringify(
        {
          message: 'Hello from JSON',
          timestamp: new Date().toISOString(),
          version: '1.0.0',
        },
        null,
        2
      ),
      'utf-8'
    );
    await provider.put('examples/data.json', jsonData);
    console.log('✅ JSON file stored successfully');

    // 3. List files in the examples directory
    console.log('\n📂 Listing files in examples/ directory...');
    const files = await provider.list('examples/');
    console.log('📄 Found files:', files);

    // 4. Retrieve and display the text file
    console.log('\n📖 Retrieving text file...');
    const retrievedText = await provider.get('examples/hello.txt');
    console.log('📄 Text file content:');
    console.log(retrievedText.toString('utf-8'));

    // 5. Retrieve and parse the JSON file
    console.log('\n📖 Retrieving JSON file...');
    const retrievedJson = await provider.get('examples/data.json');
    const parsedJson = JSON.parse(retrievedJson.toString('utf-8'));
    console.log('📄 JSON file content:');
    console.log(JSON.stringify(parsedJson, null, 2));

    // 6. List all files in root
    console.log('\n📂 Listing all files in root...');
    const allFiles = await provider.list('');
    console.log('📄 All files:', allFiles.slice(0, 10)); // Show first 10 files

    // 7. Clean up - delete the example files
    console.log('\n🧹 Cleaning up example files...');
    await provider.delete('examples/hello.txt');
    console.log('✅ Deleted hello.txt');

    await provider.delete('examples/data.json');
    console.log('✅ Deleted data.json');

    console.log('\n🎉 Example completed successfully!');
  } catch (error) {
    console.error('❌ Error:', error instanceof Error ? error.message : 'Unknown error');

    if (error instanceof Error && error.message.includes('Connection string')) {
      console.log('\n💡 Tip: Make sure to set the AZURE_STORAGE_CONNECTION_STRING environment variable');
      console.log('   Example: export AZURE_STORAGE_CONNECTION_STRING="DefaultEndpointsProtocol=https;..."');
    }
  }
}

// Run the example if this file is executed directly
if (require.main === module) {
  basicExample().catch(console.error);
}

export { basicExample };
