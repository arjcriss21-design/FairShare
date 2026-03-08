import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SUPABASE_ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!;
const APP_STORE_URL = 'https://apps.apple.com/app/fairshare';
const PLAY_STORE_URL = 'https://play.google.com/store/apps/details?id=com.fairshare';

Deno.serve(async (req: Request) => {
  const url = new URL(req.url);
  const pathParts = url.pathname.split('/');
  const shareCode = pathParts[pathParts.length - 1];

  if (!shareCode || shareCode.length < 4) {
    return new Response('Invalid invite code', { status: 400 });
  }

  const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

  const { data, error } = await supabase.rpc('get_group_preview', { code: shareCode });

  if (error || data?.error) {
    return new Response(renderErrorPage(), {
      status: 404,
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    });
  }

  const { name, emoji, currency, member_count } = data;
  const html = renderInvitePage(name, emoji, member_count, shareCode);

  return new Response(html, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
});

function renderInvitePage(name: string, emoji: string, memberCount: number, shareCode: string): string {
  const deepLink = `fairshare://join/${shareCode}`;
  const webUrl = `https://fairshare.app/join/${shareCode}`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Join ${emoji} ${name} on FairShare</title>
<meta property="og:title" content="Join ${emoji} ${name} on FairShare" />
<meta property="og:description" content="${memberCount} member${memberCount !== 1 ? 's' : ''} splitting expenses" />
<meta property="og:image" content="https://fairshare.app/og-card.png" />
<meta property="og:url" content="${webUrl}" />
<meta property="og:type" content="website" />
<meta name="twitter:card" content="summary_large_image" />
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{background:#000;color:#fff;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;
display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:100vh;padding:24px;text-align:center}
.logo{font-size:20px;font-weight:700;letter-spacing:-0.5px;color:#FF6B4A;margin-bottom:48px}
.emoji{font-size:72px;margin-bottom:16px}
.name{font-size:28px;font-weight:700;margin-bottom:8px}
.members{font-size:16px;color:#8B95A5;margin-bottom:40px}
.btn{display:block;width:100%;max-width:320px;padding:16px;border-radius:12px;font-size:16px;font-weight:600;
text-decoration:none;text-align:center;margin-bottom:12px;transition:opacity .2s}
.btn:active{opacity:.8}
.btn-primary{background:linear-gradient(90deg,#FF6B4A,#FF8F6B);color:#fff}
.btn-secondary{background:#111318;color:#fff;border:1px solid #2A2E37}
.tagline{font-size:14px;color:#555D6B;margin-top:40px}
</style>
</head>
<body>
<div class="logo">FairShare</div>
<div class="emoji">${emoji}</div>
<div class="name">${name}</div>
<div class="members">${memberCount} member${memberCount !== 1 ? 's' : ''} splitting expenses</div>
<a href="${deepLink}" class="btn btn-primary">Open in FairShare</a>
<a href="${APP_STORE_URL}" class="btn btn-secondary">Download for iOS</a>
<a href="${PLAY_STORE_URL}" class="btn btn-secondary">Download for Android</a>
<div class="tagline">FairShare — Split expenses. Not friendships.</div>
<script>
setTimeout(function(){try{window.location.href="${deepLink}"}catch(e){}},100);
</script>
</body>
</html>`;
}

function renderErrorPage(): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>FairShare — Group Not Found</title>
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{background:#000;color:#fff;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;
display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:100vh;padding:24px;text-align:center}
.emoji{font-size:64px;margin-bottom:16px}
h1{font-size:24px;margin-bottom:8px}
p{font-size:16px;color:#8B95A5}
</style>
</head>
<body>
<div class="emoji">🔗</div>
<h1>Group not found</h1>
<p>This invite link may have expired or is invalid.</p>
</body>
</html>`;
}
