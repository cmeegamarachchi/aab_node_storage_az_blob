import { AzureBlobStorageProvider } from '../AzureBlobStorageProvider';

describe('AzureBlobStorageProvider', () => {
  const mockConfig = {
    connectionString:
      'DefaultEndpointsProtocol=https;AccountName=teststorage;AccountKey=testkey==;EndpointSuffix=core.windows.net',
    containerName: 'test-container',
  };

  describe('constructor', () => {
    it('should create an instance with valid config', () => {
      const provider = new AzureBlobStorageProvider(mockConfig);
      expect(provider).toBeInstanceOf(AzureBlobStorageProvider);
    });

    it('should throw error when connection string is missing', () => {
      expect(() => {
        new AzureBlobStorageProvider({
          connectionString: '',
          containerName: 'test-container',
        });
      }).toThrow('Connection string is required');
    });

    it('should throw error when container name is missing', () => {
      expect(() => {
        new AzureBlobStorageProvider({
          connectionString: mockConfig.connectionString,
          containerName: '',
        });
      }).toThrow('Container name is required');
    });
  });

  describe('normalizePath', () => {
    let provider: AzureBlobStorageProvider;

    beforeEach(() => {
      provider = new AzureBlobStorageProvider(mockConfig);
    });

    it('should remove leading slashes', () => {
      // Access private method through type assertion for testing
      const normalizedPath = (provider as any).normalizePath('/path/to/file.txt');
      expect(normalizedPath).toBe('path/to/file.txt');
    });

    it('should convert backslashes to forward slashes', () => {
      const normalizedPath = (provider as any).normalizePath('path\\to\\file.txt');
      expect(normalizedPath).toBe('path/to/file.txt');
    });

    it('should handle mixed slashes', () => {
      const normalizedPath = (provider as any).normalizePath('/path\\to/file.txt');
      expect(normalizedPath).toBe('path/to/file.txt');
    });
  });
});

// Note: Integration tests would require actual Azure Storage credentials
// and should be run separately from unit tests
describe('AzureBlobStorageProvider Integration Tests', () => {
  // These tests would require real Azure Storage credentials
  // and should be skipped unless AZURE_STORAGE_CONNECTION_STRING is set

  const connectionString = process.env.AZURE_STORAGE_CONNECTION_STRING;
  const containerName = process.env.AZURE_STORAGE_CONTAINER_NAME || 'test-container';

  // Skip integration tests if no connection string is provided
  const describeOrSkip = connectionString ? describe : describe.skip;

  describeOrSkip('with real Azure Storage', () => {
    let provider: AzureBlobStorageProvider;
    const testData = Buffer.from('Hello, Azure Blob Storage!', 'utf-8');
    const testPath = `test-files/test-${Date.now()}.txt`;

    beforeEach(() => {
      provider = new AzureBlobStorageProvider({
        connectionString: connectionString!,
        containerName,
      });
    });

    afterEach(async () => {
      // Clean up test file
      try {
        await provider.delete(testPath);
      } catch (error) {
        // Ignore cleanup errors
      }
    });

    it('should store and retrieve data', async () => {
      await provider.put(testPath, testData);
      const retrievedData = await provider.get(testPath);

      expect(retrievedData.toString('utf-8')).toBe('Hello, Azure Blob Storage!');
    });

    it('should list files', async () => {
      await provider.put(testPath, testData);
      const files = await provider.list('test-files/');

      expect(files).toContain(testPath.substring('test-files/'.length));
    });

    it('should delete files', async () => {
      await provider.put(testPath, testData);
      await provider.delete(testPath);

      await expect(provider.get(testPath)).rejects.toThrow('File not found');
    });

    it('should throw error when getting non-existent file', async () => {
      const nonExistentPath = `non-existent-${Date.now()}.txt`;
      await expect(provider.get(nonExistentPath)).rejects.toThrow('File not found');
    });
  });
});
