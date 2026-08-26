import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
const CALORIE_API = 'https://calorieapiadmin.com/api/v1';
const API_KEY = Deno.env.get('CALORIE_API_KEY')!;
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};
serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (!API_KEY) return new Response(JSON.stringify({ error: 'Server misconfigured' }), { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  const url = new URL(req.url);
  const q = url.searchParams.get('q')?.trim() ?? '';
  const limit = url.searchParams.get('limit') ?? '8';
  if (q.length < 2 || q.length > 100) return new Response(JSON.stringify({ error: 'Invalid query' }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  const upstream = `${CALORIE_API}/search/foods?q=${encodeURIComponent(q)}&limit=${encodeURIComponent(limit)}`;
  const r = await fetch(upstream, { headers: { 'X-API-Key': API_KEY } });
  const body = await r.text();
  return new Response(body, { status: r.status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
});
