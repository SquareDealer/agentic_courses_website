import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import { createClient } from '@supabase/supabase-js';

@Injectable()
export class MediaStorageService {
  private readonly supabaseUrl = process.env.SUPABASE_URL ?? '';
  private readonly supabaseServiceRoleKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY ?? '';
  private readonly supabase =
    this.supabaseUrl && this.supabaseServiceRoleKey
      ? createClient(this.supabaseUrl, this.supabaseServiceRoleKey)
      : null;

  async createSignedUploadUrl(bucket: string, storageKey: string) {
    const supabase = this.getClient();
    const { data, error } = await supabase.storage
      .from(bucket)
      .createSignedUploadUrl(storageKey);

    if (error || !data?.signedUrl) {
      throw new InternalServerErrorException(
        `Failed to create signed upload URL: ${error?.message ?? 'unknown error'}`,
      );
    }

    const signedUrl = data.signedUrl.startsWith('http')
      ? data.signedUrl
      : `${this.supabaseUrl}/storage/v1${data.signedUrl}`;

    return {
      uploadUrl: signedUrl,
      path: data.path,
      token: data.token,
    };
  }

  async createSignedReadUrl(bucket: string, storageKey: string, expiresIn: number) {
    const supabase = this.getClient();
    const { data, error } = await supabase.storage
      .from(bucket)
      .createSignedUrl(storageKey, expiresIn);

    if (error || !data?.signedUrl) {
      throw new InternalServerErrorException(
        `Failed to create signed media URL: ${error?.message ?? 'unknown error'}`,
      );
    }

    return data.signedUrl;
  }

  async assertObjectExists(bucket: string, storageKey: string) {
    const supabase = this.getClient();
    const segments = storageKey.split('/');
    const filename = segments.pop();

    if (!filename) {
      throw new BadRequestException('Invalid storage key');
    }

    const folder = segments.join('/');
    const { data, error } = await supabase.storage.from(bucket).list(folder, {
      limit: 100,
      search: filename,
    });

    if (error) {
      throw new InternalServerErrorException(
        `Failed to verify uploaded file: ${error.message}`,
      );
    }

    const exists = (data ?? []).some((item) => item.name === filename);
    if (!exists) {
      throw new BadRequestException('Uploaded file was not found in object storage');
    }
  }

  async removeObject(bucket: string, storageKey: string) {
    const supabase = this.getClient();
    const { error } = await supabase.storage.from(bucket).remove([storageKey]);

    if (error) {
      throw new InternalServerErrorException(
        `Failed to delete media object from storage: ${error.message}`,
      );
    }
  }

  private getClient() {
    if (!this.supabase) {
      throw new InternalServerErrorException(
        'Supabase storage is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.',
      );
    }

    return this.supabase;
  }
}
