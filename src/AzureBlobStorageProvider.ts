import { BlobServiceClient, ContainerClient } from '@azure/storage-blob';
import { StorageProvider } from 'aab_node_storage_core';

/**
 * Configuration options for Azure Blob Storage provider
 */
export interface AzureBlobStorageConfig {
  /** Azure Storage connection string */
  connectionString: string;
  /** Container name to use for blob storage */
  containerName: string;
}

/**
 * Azure Blob Storage provider implementing the StorageProvider interface
 *
 * Provides a unified interface for managing files in Azure Blob Storage
 * using the AppSolve Application Blocks storage core interface.
 *
 * @example
 * ```typescript
 * import { AzureBlobStorageProvider } from 'aab_node_storage_az_blob';
 *
 * const provider = new AzureBlobStorageProvider({
 *   connectionString: 'your-azure-storage-connection-string',
 *   containerName: 'your-container-name'
 * });
 *
 * // List files
 * const files = await provider.list('path/to/directory');
 *
 * // Get file contents
 * const content = await provider.get('path/to/file.txt');
 *
 * // Store data
 * await provider.put('path/to/new-file.txt', Buffer.from('Hello World'));
 *
 * // Delete file
 * await provider.delete('path/to/file.txt');
 * ```
 */
export class AzureBlobStorageProvider implements StorageProvider {
  private readonly blobServiceClient: BlobServiceClient;
  private readonly containerClient: ContainerClient;
  private readonly containerName: string;

  /**
   * Creates a new Azure Blob Storage provider instance
   *
   * @param config - Configuration object containing connection string and container name
   * @throws {Error} When the connection string or container name is invalid
   *
   * @example
   * ```typescript
   * const provider = new AzureBlobStorageProvider({
   *   connectionString: 'DefaultEndpointsProtocol=https;AccountName=...',
   *   containerName: 'my-container'
   * });
   * ```
   */
  constructor(config: AzureBlobStorageConfig) {
    if (!config.connectionString) {
      throw new Error('Connection string is required');
    }
    if (!config.containerName) {
      throw new Error('Container name is required');
    }

    this.containerName = config.containerName;
    this.blobServiceClient = BlobServiceClient.fromConnectionString(config.connectionString);
    this.containerClient = this.blobServiceClient.getContainerClient(this.containerName);
  }

  /**
   * Ensures the container exists, creating it if necessary
   * @private
   */
  private async ensureContainer(): Promise<void> {
    try {
      await this.containerClient.createIfNotExists();
    } catch (error) {
      throw new Error(`Failed to ensure container exists: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Normalizes a path for blob storage (removes leading slashes, converts to forward slashes)
   * @private
   */
  private normalizePath(path: string): string {
    return path.replace(/^\/+/, '').replace(/\\/g, '/');
  }

  /**
   * List files and directories at the specified path
   *
   * @param path - The path to list contents for (e.g., 'documents/' or 'images/2024/')
   * @returns Promise resolving to an array of file/directory names
   *
   * @example
   * ```typescript
   * // List all files in root
   * const rootFiles = await provider.list('');
   *
   * // List files in a specific directory
   * const docFiles = await provider.list('documents/');
   * ```
   */
  async list(path: string): Promise<string[]> {
    await this.ensureContainer();

    const normalizedPath = this.normalizePath(path);
    const prefix = normalizedPath.endsWith('/') ? normalizedPath : normalizedPath + '/';

    try {
      const blobs: string[] = [];
      const listBlobsOptions = {
        prefix: normalizedPath === '' ? undefined : prefix,
      };

      for await (const blob of this.containerClient.listBlobsFlat(listBlobsOptions)) {
        if (blob.name) {
          // If path is empty, return the blob name as-is
          if (normalizedPath === '') {
            blobs.push(blob.name);
          } else {
            // Remove the prefix from the blob name to get relative path
            const relativePath = blob.name.substring(prefix.length);
            if (relativePath) {
              blobs.push(relativePath);
            }
          }
        }
      }

      return blobs;
    } catch (error) {
      throw new Error(
        `Failed to list blobs at path '${path}': ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  /**
   * Get the contents of a file at the specified path
   *
   * @param path - The path to the file to retrieve (e.g., 'documents/readme.txt')
   * @returns Promise resolving to the file contents as a Buffer
   * @throws {Error} When the file is not found or cannot be accessed
   *
   * @example
   * ```typescript
   * const content = await provider.get('documents/readme.txt');
   * const text = content.toString('utf-8');
   * ```
   */
  async get(path: string): Promise<Buffer> {
    await this.ensureContainer();

    const normalizedPath = this.normalizePath(path);
    if (!normalizedPath) {
      throw new Error('Path cannot be empty');
    }

    try {
      const blobClient = this.containerClient.getBlobClient(normalizedPath);
      const response = await blobClient.download();

      if (!response.readableStreamBody) {
        throw new Error('Failed to get readable stream from blob');
      }

      const chunks: Buffer[] = [];
      return new Promise((resolve, reject) => {
        response.readableStreamBody!.on('data', (chunk: Buffer) => {
          chunks.push(chunk);
        });

        response.readableStreamBody!.on('end', () => {
          resolve(Buffer.concat(chunks));
        });

        response.readableStreamBody!.on('error', (error: Error) => {
          reject(new Error(`Failed to read blob data: ${error.message}`));
        });
      });
    } catch (error) {
      if (error instanceof Error && error.message.includes('BlobNotFound')) {
        throw new Error(`File not found at path '${path}'`);
      }
      throw new Error(
        `Failed to get file at path '${path}': ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  /**
   * Store data at the specified path
   *
   * @param path - The path where the data should be stored (e.g., 'documents/new-file.txt')
   * @param data - The data to store as a Buffer
   * @returns Promise that resolves when the operation is complete
   *
   * @example
   * ```typescript
   * const data = Buffer.from('Hello, World!', 'utf-8');
   * await provider.put('documents/greeting.txt', data);
   * ```
   */
  async put(path: string, data: Buffer): Promise<void> {
    await this.ensureContainer();

    const normalizedPath = this.normalizePath(path);
    if (!normalizedPath) {
      throw new Error('Path cannot be empty');
    }

    try {
      const blockBlobClient = this.containerClient.getBlockBlobClient(normalizedPath);
      await blockBlobClient.upload(data, data.length);
    } catch (error) {
      throw new Error(
        `Failed to put file at path '${path}': ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  /**
   * Delete the file or directory at the specified path
   *
   * @param path - The path to delete (e.g., 'documents/old-file.txt')
   * @returns Promise that resolves when the operation is complete
   * @throws {Error} When the file is not found or cannot be deleted
   *
   * @example
   * ```typescript
   * await provider.delete('documents/old-file.txt');
   * ```
   */
  async delete(path: string): Promise<void> {
    await this.ensureContainer();

    const normalizedPath = this.normalizePath(path);
    if (!normalizedPath) {
      throw new Error('Path cannot be empty');
    }

    try {
      const blobClient = this.containerClient.getBlobClient(normalizedPath);
      const response = await blobClient.deleteIfExists();

      if (!response.succeeded) {
        throw new Error(`File not found at path '${path}'`);
      }
    } catch (error) {
      if (error instanceof Error && error.message.includes('File not found')) {
        throw error;
      }
      throw new Error(
        `Failed to delete file at path '${path}': ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }
}
