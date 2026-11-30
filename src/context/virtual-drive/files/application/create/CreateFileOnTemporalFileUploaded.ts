import { Environment } from '@internxt/inxt-js';
import { Service } from 'diod';
import { basename } from 'node:path';
import { logger } from '@internxt/drive-desktop-core/build/backend';
import { generateThumbnail } from '../../../../../backend/features/thumbnails/generate-thumbnail';
import { uploadAndCreateThumbnail } from '../../../../../backend/features/thumbnails/upload-and-create-thumbnail';
import { handleUploadFileSizeLimitExceeded } from '../../../../../backend/features/user/file-size-limit/handle-upload-file-size-limit-exceeded';
import { preserveRejectedFileSizeTooBig } from '../../../../../backend/features/user/file-size-limit';
import { unregisterRejectedUploadForSize } from '../../../../../backend/features/user/file-size-limit/unregister-rejected-upload-for-size';
import { TemporalFileUploadedDomainEvent } from '../../../../storage/TemporalFiles/domain/upload/TemporalFileUploadedDomainEvent';
import { DomainEventClass } from '../../../../shared/domain/DomainEvent';
import { DomainEventSubscriber } from '../../../../shared/domain/DomainEventSubscriber';
import { DriveDesktopError } from '../../../../shared/domain/errors/DriveDesktopError';
import { FileCreator } from './FileCreator';
import { FileOverrider } from '../override/FileOverrider';
import { DeleteTemporalFileIfUnchanged } from '../../../../storage/TemporalFiles/application/deletion/DeleteTemporalFileIfUnchanged';
import { SyncFileMessenger } from '../../domain/SyncFileMessenger';
import { readContentTimestampsFromPath } from '../../../../../shared/content-timestamps/read-content-timestamps-from-path';
import type { ContentTimestamps } from '../../../../../shared/content-timestamps/content-timestamps-from-stats';

@Service()
export class CreateFileOnTemporalFileUploaded implements DomainEventSubscriber<TemporalFileUploadedDomainEvent> {
  constructor(
    private readonly creator: FileCreator,
    private readonly fileOverrider: FileOverrider,
    private readonly environment: Environment,
    private readonly bucket: string,
    private readonly deleteTemporalFileIfUnchanged: DeleteTemporalFileIfUnchanged,
    private readonly notifier?: SyncFileMessenger,
  ) {}

  subscribedTo(): DomainEventClass[] {
    return [TemporalFileUploadedDomainEvent];
  }

  private async resolveContentTimestamps(
    contentFilePath: string | undefined,
  ): Promise<Partial<ContentTimestamps> | undefined> {
    if (!contentFilePath) {
      return undefined;
    }

    return readContentTimestampsFromPath({ absolutePath: contentFilePath });
  }

  private async create(event: TemporalFileUploadedDomainEvent): Promise<void> {
    const contentTimestamps = await this.resolveContentTimestamps(event.contentFilePath);

    const file = event.replaces
      ? await this.fileOverrider.run(event.replaces, event.aggregateId, event.size, contentTimestamps)
      : await this.creator.run(event.path, event.aggregateId, event.size, contentTimestamps);

    try {
      await this.deleteTemporalFileIfUnchanged.run(event.path, event.uploadedRevision);
    } catch (cleanupError) {
      logger.error({
        msg: '[CreateFileOnTemporalFileUploaded] The upload committed but the temporal file could not be deleted',
        error: cleanupError,
        path: event.path,
      });
    }

    if (event.fileBuffer) {
      const generated = generateThumbnail(event.fileBuffer);

      if (generated.error) {
        logger.warn({ msg: `Failed to generate thumbnail for ${event.path}`, error: generated.error });
        return;
      }

      void uploadAndCreateThumbnail({
        thumbnailBuffer: generated.data,
        fileUuid: file.uuid,
        environment: this.environment,
        bucket: this.bucket,
      }).then(({ error }) => {
        if (error) {
          logger.warn({ msg: `Failed to upload thumbnail for ${event.path}`, error });
        }
      });
    }
  }

  async on(event: TemporalFileUploadedDomainEvent): Promise<void> {
    try {
      await this.create(event);
    } catch (err) {
      const cause = err instanceof DriveDesktopError ? err.cause : 'UNKNOWN';

      if (event.replaces && this.notifier) {
        await this.notifier.issues({
          error: 'UPLOAD_ERROR',
          cause,
          name: basename(event.path),
        });
      }

      if (err instanceof DriveDesktopError && err.cause === 'FILE_TOO_BIG') {
        const preserved = await this.preserveBackendRejectedFile(event);
        if (!preserved) {
          return;
        }

        handleUploadFileSizeLimitExceeded({
          path: event.path,
          fileSize: event.size,
          kind: 'virtual-drive',
          blockUploadPath: false,
        });
        return;
      }

      logger.error({
        msg: '[CreateFileOnOfflineFileUploaded] Error creating file:',
        error: err,
      });
    }
  }

  private async preserveBackendRejectedFile(event: TemporalFileUploadedDomainEvent): Promise<boolean> {
    if (!event.contentFilePath) {
      logger.error({
        msg: '[CreateFileOnOfflineFileUploaded] Backend rejected oversized file but temporal content path is unavailable',
        path: event.path,
        size: event.size,
      });
      return false;
    }

    try {
      const { data, error } = await preserveRejectedFileSizeTooBig({
        originalPath: event.path,
        temporalContentPath: event.contentFilePath,
        size: event.size,
      });

      if (error) {
        logger.error({
          msg: '[CreateFileOnOfflineFileUploaded] Failed to preserve backend-rejected oversized file',
          error,
          path: event.path,
          size: event.size,
          temporalContentPath: event.contentFilePath,
        });
        return false;
      }

      logger.warn({
        msg: '[CreateFileOnOfflineFileUploaded] Backend rejected file because it exceeds upload size limit, preserved local copy',
        path: event.path,
        size: event.size,
        preservedFilePath: data.filePath,
      });
      return true;
    } catch (preserveError) {
      logger.error({
        msg: '[CreateFileOnOfflineFileUploaded] Failed to preserve backend-rejected oversized file',
        error: preserveError,
        path: event.path,
        size: event.size,
        temporalContentPath: event.contentFilePath,
      });
      return false;
    }
  }
}
