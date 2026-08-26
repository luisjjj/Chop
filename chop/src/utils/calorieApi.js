const BASE = 'https://calorieapiadmin.com/api/v1';
const KEY = process.env.EXPO_PUBLIC_CALORIE_API_KEY;
async function assertKey(){ if(!KEY) throw new Error('Missing EXPO_PUBLIC_CALORIE_API_KEY — set in .env (gitignored)'); }

async function req(path, opts={}){
  assertKey();
  const r = await fetch(`${BASE}${path}`, {
    ...opts,
    headers: { 'X-API-Key': KEY, 'Content-Type': 'application/json', ...(opts.headers||{}) },
  });
  if(!r.ok){
    const t = await r.text().catch(()=>r.statusText);
    throw new Error(`${r.status} ${t.slice(0,200)}`);
  }
  return r.json();
}
function normalize(f){
  const kcal=Math.round(f.calories_100g || f.meal?.calories || 0);
  const p=Math.round((f.protein_100g || f.meal?.macros?.protein || 0));
  const c=Math.round((f.carbs_100g || f.meal?.macros?.carbs || 0));
  const fa=Math.round((f.fat_100g || f.meal?.macros?.fat || 0));
  const serving=f.serving || f.default_portion?.label || '100 g';
  return {
    id: String(f.id),
    name: f.name,
    brand: f.brand_name || '',
    kcal, p, c, f:fa,
    fiber: f.fiber_100g || 0,
    serving,
    servingGrams: f.serving_size || 100,
    is_verified: f.is_verified,
    tag: f.category_name || 'API',
    source: 'calorieApi',
    components: [{name: serving, kcal, p, c, f:fa}],
    raw: f,
  };
}
export async function searchCalorieApi(q, limit=8){
  if(!q || q.trim().length<2) return [];
  const j = await req(`/search/foods?q=${encodeURIComponent(q.trim())}&limit=${limit}`);
  const arr = Array.isArray(j) ? j : (j.foods || j.data || j.results || []);
  return arr.map(normalize);
}
export async function suggestCalorieApi(prefix, limit=6){
  if(!prefix || prefix.trim().length<2) return [];
  const j = await req(`/search/suggest?q=${encodeURIComponent(prefix.trim())}&limit=${limit}`);
  const arr = Array.isArray(j) ? j : (j.suggestions || j.foods || j.data || []);
  return arr.map(s=> s.name ? normalize(s) : {id:String(s.id||s.food_id), name: s.name||s.food_name, brand:'', kcal:0,p:0,c:0,f:0, source:'suggest', raw:s});
}
export async function barcodeCalorieApi(upc){
  const j = await req(`/search/barcode/${encodeURIComponent(upc)}`);
  if(j.product){
    const p=j.product, n=j.nutrition_per_100g||{}, ns=j.nutrition_per_serving||{};
    const kcal=Math.round(n.energy_kcal || ns.energy_kcal || 0);
    const pp=Math.round(n.protein_g || 0), cc=Math.round(n.carbohydrates_g || 0), ff=Math.round(n.fat_g || 0);
    return {
      id: `bc_${upc}`,
      name: p.name || p.generic_name || 'Packaged food',
      brand: p.brand || '',
      kcal, p:pp, c:cc, f:ff,
      serving: j.serving?.label || '100 g',
      servingGrams: 100,
      tag: 'BARCODE',
      source: 'calorieApi-barcode',
      components: [{name: j.serving?.label || '100 g', kcal, p:pp, c:cc, f:ff}],
      raw: j,
    };
  }
  const f = j.food || j.data || j;
  if(!f || !f.name) throw new Error('Not found');
  return normalize(f);
}
export async function foodDetails(id){
  const j = await req(`/foods/${encodeURIComponent(id)}`);
  const f = j.food || j.data || j;
  return normalize(f);
}
export { KEY };
