import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { supabase } from '@/config/supabase';
import { DEV_SKIP_AUTH } from '@/config/constants';
import type { ImportJob } from '@/types/models';

const EDGE_FUNCTION_URL = 'https://YOUR_PROJECT.supabase.co/functions/v1/import-csv';
const POLL_INTERVAL = 2000; // 2 seconds

export async function pickCSVFile(): Promise<{ uri: string; name: string; size: number } | null> {
  const result = await DocumentPicker.getDocumentAsync({
    type: ['text/csv', 'text/comma-separated-values', 'application/csv'],
    copyToCacheDirectory: true,
  });

  if (result.canceled || !result.assets?.[0]) {
    return null;
  }

  const asset = result.assets[0];
  return {
    uri: asset.uri,
    name: asset.name ?? 'import.csv',
    size: asset.size ?? 0,
  };
}

export async function uploadAndImport(
  file: { uri: string; name: string },
  groupId: string,
  onProgress: (processed: number, total: number) => void,
  onComplete: () => void,
  onError: (message: string) => void,
) {
  if (DEV_SKIP_AUTH) {
    // Simulate import progress in dev mode
    let processed = 0;
    const total = 25;
    const interval = setInterval(() => {
      processed += 5;
      onProgress(Math.min(processed, total), total);
      if (processed >= total) {
        clearInterval(interval);
        onComplete();
      }
    }, 500);
    return;
  }

  try {
    // 1. Get auth session
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      onError('Not authenticated');
      return;
    }

    const userId = session.user.id;
    const timestamp = Date.now();
    const storagePath = `imports/${userId}/${timestamp}.csv`;

    // 2. Read file and upload to Supabase Storage
    const fileContent = await FileSystem.readAsStringAsync(file.uri, {
      encoding: FileSystem.EncodingType.Base64,
    });

    const { error: uploadError } = await supabase.storage
      .from('imports')
      .upload(storagePath, decode(fileContent), {
        contentType: 'text/csv',
      });

    if (uploadError) {
      onError(`Upload failed: ${uploadError.message}`);
      return;
    }

    // 3. Create import job
    const { data: job, error: jobError } = await supabase
      .from('import_jobs')
      .insert({
        user_id: userId,
        file_path: storagePath,
        status: 'processing',
      })
      .select()
      .single();

    if (jobError || !job) {
      onError('Failed to create import job');
      return;
    }

    // 4. Call Edge Function
    const response = await fetch(EDGE_FUNCTION_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${session.access_token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        jobId: job.id,
        filePath: storagePath,
        groupId,
      }),
    });

    if (!response.ok) {
      onError('Import processing failed');
      return;
    }

    // 5. Poll for progress
    const pollId = setInterval(async () => {
      const { data: updatedJob } = await supabase
        .from('import_jobs')
        .select('*')
        .eq('id', job.id)
        .single();

      if (!updatedJob) return;

      const importJob = updatedJob as ImportJob;

      if (importJob.status === 'completed') {
        clearInterval(pollId);
        onProgress(importJob.processedRows ?? 0, importJob.totalRows ?? 0);
        onComplete();
      } else if (importJob.status === 'failed') {
        clearInterval(pollId);
        onError(importJob.errorMessage ?? 'Import failed');
      } else {
        onProgress(
          importJob.processedRows ?? 0,
          importJob.totalRows ?? 0,
        );
      }
    }, POLL_INTERVAL);
  } catch (error) {
    onError(error instanceof Error ? error.message : 'Unknown error');
  }
}

// Helper: decode base64 to Uint8Array for upload
function decode(base64: string): Uint8Array {
  const binaryString = atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}
