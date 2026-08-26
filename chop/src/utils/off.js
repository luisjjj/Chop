export async function lookupBarcode(barcode){
  const r = await fetch(`https://world.openfoodfacts.org/api/v2/product/${barcode}.json`);
  const j = await r.json();
  if(j.status!==1) throw new Error('Not found');
  const p=j.product;
  const n=p.nutriments||{};
  return {
    name: p.product_name || p.generic_name || 'Packaged food',
    brand: p.brands || '',
    kcal: Math.round(n['energy-kcal_100g'] || n['energy-kcal'] || 0),
    per100g: true,
    raw:p,
  };
}
export async function searchOFF(q){
  const r=await fetch(`https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(q)}&json=true&page_size=5`);
  const j=await r.json();
  return (j.products||[]).map(p=>({name:p.product_name, brand:p.brands, barcode:p.code}));
}
