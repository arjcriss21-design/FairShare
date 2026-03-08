// deno-lint-ignore-file
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SUPABASE_ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!;

interface ImportRequest {
  jobId: string;
  filePath: string;
  groupId: string;
}

Deno.serve(async (req: Request) => {
  // CORS
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST',
        'Access-Control-Allow-Headers': 'Authorization, Content-Type',
      },
    });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Missing authorization' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Create authenticated Supabase client (runs as the user)
    const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      global: { headers: { Authorization: authHeader } },
    });

    const { jobId, filePath, groupId }: ImportRequest = await req.json();

    // Update job status
    await supabase
      .from('import_jobs')
      .update({ status: 'processing' })
      .eq('id', jobId);

    // Download CSV from Storage
    const { data: fileData, error: downloadError } = await supabase.storage
      .from('imports')
      .download(filePath);

    if (downloadError || !fileData) {
      await updateJobFailed(supabase, jobId, `Failed to download file: ${downloadError?.message}`);
      return new Response(JSON.stringify({ error: 'File download failed' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const csvText = await fileData.text();
    const lines = csvText.split('\n').filter((line: string) => line.trim());

    if (lines.length < 2) {
      await updateJobFailed(supabase, jobId, 'CSV file is empty or has no data rows');
      return new Response(JSON.stringify({ error: 'Empty CSV' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Parse header
    const headers = parseCSVLine(lines[0]);
    const dateIdx = headers.findIndex((h: string) => h.toLowerCase() === 'date');
    const descIdx = headers.findIndex((h: string) => h.toLowerCase() === 'description');
    const categoryIdx = headers.findIndex((h: string) => h.toLowerCase() === 'category');
    const costIdx = headers.findIndex((h: string) => h.toLowerCase() === 'cost');
    const currencyIdx = headers.findIndex((h: string) => h.toLowerCase() === 'currency');

    if (dateIdx === -1 || descIdx === -1 || costIdx === -1) {
      await updateJobFailed(supabase, jobId, 'Missing required columns: Date, Description, Cost');
      return new Response(JSON.stringify({ error: 'Invalid CSV format' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Person columns start after the standard Splitwise columns
    const standardCols = ['date', 'description', 'category', 'cost', 'currency'];
    const personColumns: { index: number; name: string }[] = [];
    for (let i = 0; i < headers.length; i++) {
      if (!standardCols.includes(headers[i].toLowerCase().trim())) {
        personColumns.push({ index: i, name: headers[i].trim() });
      }
    }

    // Fetch group members to map names
    const { data: members } = await supabase
      .from('group_members')
      .select('user_id')
      .eq('group_id', groupId);

    const memberUserIds = members?.map((m: any) => m.user_id) ?? [];
    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, display_name')
      .in('id', memberUserIds);

    // Build name → userId map (case-insensitive)
    const nameToUserId = new Map<string, string>();
    for (const p of profiles ?? []) {
      nameToUserId.set(p.display_name.toLowerCase(), p.id);
    }

    const totalRows = lines.length - 1; // Exclude header
    let processedRows = 0;
    const errors: string[] = [];

    // Update total rows
    await supabase
      .from('import_jobs')
      .update({ total_rows: totalRows })
      .eq('id', jobId);

    // Process each row
    for (let rowIdx = 1; rowIdx < lines.length; rowIdx++) {
      try {
        const cols = parseCSVLine(lines[rowIdx]);
        if (cols.length < Math.max(dateIdx, descIdx, costIdx) + 1) {
          errors.push(`Row ${rowIdx}: insufficient columns`);
          processedRows++;
          continue;
        }

        const date = cols[dateIdx].trim();
        const description = cols[descIdx].trim();
        const cost = parseFloat(cols[costIdx].trim());
        const currency = currencyIdx >= 0 ? cols[currencyIdx]?.trim() || 'USD' : 'USD';
        const category = categoryIdx >= 0 ? mapCategory(cols[categoryIdx]?.trim()) : 'other';

        if (!description || isNaN(cost) || cost <= 0) {
          errors.push(`Row ${rowIdx}: invalid data`);
          processedRows++;
          continue;
        }

        const amountCents = Math.round(cost * 100);

        // Parse person splits
        const splits: { user_id: string; amount: number }[] = [];
        let paidByUserId: string | null = null;
        let totalSplitCents = 0;

        for (const pc of personColumns) {
          const rawValue = cols[pc.index]?.trim();
          if (!rawValue) continue;

          const value = parseFloat(rawValue);
          if (isNaN(value)) continue;

          const userId = nameToUserId.get(pc.name.toLowerCase());
          if (!userId) continue;

          const valueCents = Math.round(Math.abs(value) * 100);

          if (value < 0) {
            // Negative = this person paid (Splitwise convention: negative means they're owed)
            // Actually in Splitwise: positive means they owe, negative means they're owed
            // The person with the most negative value is typically the payer
          }

          if (valueCents > 0) {
            splits.push({ user_id: userId, amount: valueCents });
            totalSplitCents += valueCents;
          }

          // In Splitwise, the person whose value equals the negative of others' sum is the payer
          if (value < 0 && !paidByUserId) {
            paidByUserId = userId;
          }
        }

        // If we couldn't determine the payer, skip
        if (!paidByUserId || splits.length === 0) {
          errors.push(`Row ${rowIdx}: could not determine payer or splits`);
          processedRows++;
          continue;
        }

        // Ensure payer is in splits (they owe themselves $0 or their share)
        if (!splits.find((s) => s.user_id === paidByUserId)) {
          const payerShare = amountCents - totalSplitCents;
          if (payerShare > 0) {
            splits.push({ user_id: paidByUserId, amount: payerShare });
          }
        }

        // Normalize splits to match total
        const currentTotal = splits.reduce((sum, s) => sum + s.amount, 0);
        if (currentTotal !== amountCents && splits.length > 0) {
          // Adjust first split to make it balance
          const diff = amountCents - currentTotal;
          splits[0].amount += diff;
        }

        // Create expense via RPC
        await supabase.rpc('create_expense_with_splits', {
          p_group_id: groupId,
          p_description: description,
          p_amount: amountCents,
          p_currency: currency,
          p_category: category,
          p_paid_by: paidByUserId,
          p_split_method: 'exact',
          p_date: date,
          p_notes: 'Imported from Splitwise',
          p_splits: splits,
        });

        processedRows++;

        // Update progress every 50 rows
        if (processedRows % 50 === 0) {
          await supabase
            .from('import_jobs')
            .update({ processed_rows: processedRows })
            .eq('id', jobId);
        }
      } catch (err) {
        errors.push(`Row ${rowIdx}: ${err instanceof Error ? err.message : 'unknown error'}`);
        processedRows++;
      }
    }

    // Mark complete
    await supabase
      .from('import_jobs')
      .update({
        status: 'completed',
        processed_rows: processedRows,
        error_message: errors.length > 0 ? errors.join('\n') : null,
      })
      .eq('id', jobId);

    return new Response(
      JSON.stringify({
        success: true,
        processed: processedRows,
        total: totalRows,
        errors: errors.length,
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } },
    );
  }
});

async function updateJobFailed(supabase: any, jobId: string, message: string) {
  await supabase
    .from('import_jobs')
    .update({ status: 'failed', error_message: message })
    .eq('id', jobId);
}

function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      result.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current);
  return result;
}

function mapCategory(splitwiseCategory: string): string {
  const lower = (splitwiseCategory || '').toLowerCase();
  const mapping: Record<string, string> = {
    'food and drink': 'food',
    'dining out': 'food',
    'groceries': 'groceries',
    'transportation': 'transport',
    'taxi': 'transport',
    'parking': 'transport',
    'entertainment': 'entertainment',
    'movies': 'entertainment',
    'music': 'entertainment',
    'rent': 'rent',
    'utilities': 'utilities',
    'household supplies': 'shopping',
    'general': 'other',
    'life': 'other',
  };
  return mapping[lower] ?? 'other';
}
