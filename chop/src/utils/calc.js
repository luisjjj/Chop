export function mifflin({sex, weightKg, heightCm, age, activity=1.375, goal='maintain'}){
  let bmr = 10*weightKg + 6.25*heightCm - 5*age + (sex==='male'?5:-161);
  let tdee = Math.round(bmr*activity);
  if(goal==='lose') tdee-=400;
  if(goal==='gain') tdee+=300;
  const p = Math.round(weightKg*1.6);
  const f = Math.round((tdee*0.28)/9);
  const c = Math.round((tdee - p*4 - f*9)/4);
  return { kcal:tdee, protein:p, carbs:c, fat:f, bmr:Math.round(bmr) };
}
export function sumMeals(meals){ return meals.reduce((a,m)=>({kcal:a.kcal+m.kcal,p:a.p+(m.p||0),c:a.c+(m.c||0),f:a.f+(m.f||0)}),{kcal:0,p:0,c:0,f:0}); }
export function computeTemplate(tpl, adj={}){
  let kcal=0,p=0,c=0,f=0;
  tpl.components.forEach(comp=>{
    const factor = adj[comp.name] ?? 1;
    kcal+=comp.kcal*factor; p+=comp.p*factor; c+=comp.c*factor; f+=comp.f*factor;
  });
  return {kcal:Math.round(kcal),p:Math.round(p),c:Math.round(c),f:Math.round(f)};
}
