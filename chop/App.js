import { useState, useMemo, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, TextInput, Alert, Platform } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as Font from 'expo-font';
import { colors } from './src/theme/tokens';
import { foodTemplates } from './src/data/foods';
import { mifflin, sumMeals } from './src/utils/calc';

const WEEK = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
const DATES = [18,19,20,21,22,23,24];

export default function App(){
  const [tab,setTab]=useState('onboard');
  const [fontsLoaded,setFontsLoaded]=useState(false);
  const [goal,setGoal]=useState({sex:'female',age:26,height:165,weight:62,activity:1.375,goal:'maintain'});
  const [meals,setMeals]=useState([
    {...foodTemplates[0], time:'12:32pm', id:'m1'},
    {...foodTemplates[1], time:'8:10am', id:'m2'},
  ]);
  const [q,setQ]=useState('');
  const [day,setDay]=useState(2);
  const [prep,setPrep]=useState({0:[foodTemplates[0]],2:[foodTemplates[0],foodTemplates[1],foodTemplates[3]],4:[]});
  const [water,setWater]=useState(3);
  const [manual,setManual]=useState({name:'',kcal:''});
  const [scanMode,setScanMode]=useState(0);

  useEffect(()=>{ Font.loadAsync({}).then(()=>setFontsLoaded(true)).catch(()=>setFontsLoaded(true)); },[]);

  const targets = useMemo(()=>mifflin({sex:goal.sex, weightKg:goal.weight, heightCm:goal.height, age:goal.age, activity:goal.activity, goal:goal.goal}),[goal]);
  const eaten = useMemo(()=>sumMeals(meals),[meals]);
  const left = targets.kcal - eaten.kcal;
  const pct = Math.min(1, eaten.kcal/targets.kcal);
  const deg = Math.round(pct*360);

  const filtered = foodTemplates.filter(f=>f.name.toLowerCase().includes(q.toLowerCase())).slice(0,6);

  function addMeal(t){
    setMeals(m=>[{...t, id:Date.now().toString(), time:new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})},...m]);
  }
  function shoppingList(){
    const items=[];
    Object.values(prep).flat().forEach(m=>m.components?.forEach(c=>items.push(c.name)));
    return [...new Set(items)];
  }

  return (
    <View style={s.root}>
      <StatusBar style="dark" />
      {tab==='onboard' ? (
        <ScrollView contentContainerStyle={s.phoneWrap} style={{flex:1}}>
          <View style={s.phoneDark}>
            <View style={s.notch} />
            <Text style={s.statusDark}>9:41   ••••</Text>
            <View style={{flex:1,alignItems:'center',justifyContent:'center',paddingTop:10}}>
              <View style={s.pot}>
                <View style={[s.potTop,{backgroundColor:colors.jollofLight}]} />
                <View style={[s.potBody,{backgroundColor:colors.jollofOrange}]} />
                <Text style={{position:'absolute',fontSize:28,top:38,left:52}}>🍲</Text>
              </View>
              <Text style={s.steam}>〜 〜</Text>
            </View>
            <View style={{padding:22}}>
              <Text style={s.obWord}>CHOP</Text>
              <Text style={s.obHead}>Log the food{'\n'}you actually eat.</Text>
              <Text style={s.obBody}>Real portions for jollof, egusi, swallow and suya — plus a plan for the week's cooking, not just today's plate.</Text>
              <Pressable onPress={()=>setTab('dash')} style={s.cta}><Text style={s.ctaT}>Get Started</Text><View style={s.ctaGo}><Text style={{color:colors.plantainYellow,fontWeight:'900'}}>→</Text></View></Pressable>
              <View style={{flexDirection:'row',gap:6,marginTop:14}}><View style={s.dotOn}/><View style={s.dot}/><View style={s.dot}/></View>
            </View>
            <OnboardForm goal={goal} setGoal={setGoal} targets={targets} />
          </View>
        </ScrollView>
      ) : (
        <View style={{flex:1}}>
          <View style={s.header}><Text style={s.eyebrow}>CHOP — Nigeria-first</Text><Text style={s.title}>Cook it once. Chop all week.</Text></View>
          <View style={s.content}>
            {tab==='dash' && (
              <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{paddingBottom:90}}>
                <View style={s.cardPad}>
                  <Text style={s.greetSm}>Good morning</Text><Text style={s.greetName}>Ada Okafor</Text>
                </View>
                <View style={s.dayStrip}>{WEEK.map((w,i)=><Pressable key={w} onPress={()=>setDay(i)} style={[s.dayPill, day===i&&s.dayOn]}><Text style={[s.dayTxt, day===i&&{color:'#fff'}]}>{w}</Text><Text style={[s.dayNum, day===i&&{color:'#fff'}]}>{DATES[i]}</Text></Pressable>)}</View>
                <View style={s.gaugeCard}>
                  <View style={s.gauge}>
                    <View style={[s.ring,{transform:[{rotate:`${deg}deg`}]}]} />
                    <View style={s.gaugeInner}><Text style={s.gaugeN}>{eaten.kcal.toLocaleString()}</Text><Text style={s.gaugeU}>/ {targets.kcal.toLocaleString()} kcal</Text></View>
                  </View>
                  <View style={{flex:1}}><Text style={s.kLabel}>Today's weigh-in</Text><Text style={s.kBody}>{left>0?`${left} kcal left. Room for that suya after work.`:`${Math.abs(left)} kcal over — e go be.`}</Text></View>
                </View>
                <View style={s.macroRow}>
                  <Macro label="Protein left" value={`${Math.max(0,targets.protein-eaten.p)}g`} color={colors.iyanGreen} />
                  <Macro label="Carbs left" value={`${Math.max(0,targets.carbs-eaten.c)}g`} color={colors.jollofOrange} />
                  <Macro label="Fat left" value={`${Math.max(0,targets.fat-eaten.f)}g`} color={colors.pepperRed} />
                </View>
                <View style={s.searchWrap}><TextInput value={q} onChangeText={setQ} placeholder="Search Nigerian foods…" placeholderTextColor={colors.suya35} style={s.searchInput} /><Text style={s.searchIcon}>⌕</Text></View>
                {q.length>0 && <View style={s.results}>{filtered.map(f=><Pressable key={f.id} onPress={()=>addMeal(f)} style={s.resultRow}><View style={[s.thumb,{backgroundColor:f.tag==='LUNCH'?colors.jollofOrange:colors.iyanGreen}]} /><View><Text style={s.rName}>{f.name}</Text><Text style={s.rMeta}>{f.kcal} kcal · {f.p}P {f.c}C {f.f}F</Text></View><Text style={s.addBtn}>+ Add</Text></Pressable>)}</View>}
                <View style={s.manualRow}><TextInput value={manual.name} onChangeText={v=>setManual(s=>({...s,name:v}))} placeholder="Manual food name" style={[s.input,{flex:1}]} placeholderTextColor={colors.suya35} /><TextInput value={manual.kcal} onChangeText={v=>setManual(s=>({...s,kcal:v}))} placeholder="kcal" keyboardType="numeric" style={[s.input,{width:90}]} placeholderTextColor={colors.suya35} /><Pressable onPress={()=>{ const k=parseInt(manual.kcal); if(!manual.name||!k) return; addMeal({name:manual.name,kcal:k,p:0,c:0,f:0,tag:'MANUAL'}); setManual({name:'',kcal:''});}} style={s.addManual}><Text style={{color:'#fff',fontWeight:'700'}}>Add</Text></Pressable></View>
                <View style={s.secHead}><Text style={s.secTitle}>Today's chop</Text><Text style={s.secLink}>{meals.length} items</Text></View>
                {meals.map(m=><View key={m.id} style={s.mealRow}><View style={[s.thumb,{backgroundColor:m.tag==='BREAKFAST'?colors.plantainYellow:m.tag==='DINNER'?colors.iyanGreen:colors.jollofOrange}]} /><View style={{flex:1}}><Text style={s.mealName}>{m.name}</Text><Text style={s.mealTag}>⚡ {m.kcal} kcal · {m.time||''}</Text></View></View>)}
                <View style={s.waterCard}><Text style={s.waterT}>Water — {water}/8 glasses</Text><View style={{flexDirection:'row',gap:6}}>{Array.from({length:8}).map((_,i)=><Pressable key={i} onPress={()=>setWater(i+1)} style={[s.drop,i<water&&{backgroundColor:colors.iyanGreen}]} />)}</View></View>
              </ScrollView>
            )}
            {tab==='scan' && (
              <View style={{flex:1}}>
                <View style={s.viewfinder}>
                  <View style={s.vfPlate}><View style={{flex:1,backgroundColor:'#7FA24A',borderTopLeftRadius:100,borderTopRightRadius:100}}/><View style={{flex:1,backgroundColor:'#E8B24C',borderBottomLeftRadius:100,borderBottomRightRadius:100}}/></View>
                  <View style={s.scanline} />
                  <View style={[s.corner,{top:14,left:14,borderTopWidth:3,borderLeftWidth:3,borderTopLeftRadius:8}]} />
                  <View style={[s.corner,{top:14,right:14,borderTopWidth:3,borderRightWidth:3,borderTopRightRadius:8}]} />
                  <View style={[s.corner,{bottom:14,left:14,borderBottomWidth:3,borderLeftWidth:3,borderBottomLeftRadius:8}]} />
                  <View style={[s.corner,{bottom:14,right:14,borderBottomWidth:3,borderRightWidth:3,borderBottomRightRadius:8}]} />
                  <View style={s.vfRead}><Text style={{color:'#fff',fontWeight:'600',fontSize:12}}>Efo riro + white rice</Text><Text style={{color:colors.plantainYellow,fontSize:12}}>~486 kcal</Text></View>
                </View>
                <View style={s.modes}>{['Snap Plate','Barcode','Chop DB','Manual'].map((m,i)=><Pressable key={m} onPress={()=>setScanMode(i)} style={[s.mode, scanMode===i&&s.modeOn]}><Text style={[s.modeT, scanMode===i&&{color:'#fff'}]}>{m}</Text></Pressable>)}</View>
                {scanMode===1 ? <BarcodeMode onAdd={addMeal} /> : scanMode===2 ? <View style={s.searchWrap}><TextInput value={q} onChangeText={setQ} placeholder="Search Chop DB…" style={s.searchInput} /><Text style={s.searchIcon}>⌕</Text></View> : null}
                <View style={s.shutterRow}><View style={s.sideBtn}><Text>🖼</Text></View><Pressable onPress={()=>Alert.alert('Snap','Photo logging is v2 — uses a Nigeria-tuned model. For v1, use Search or Manual.')} style={s.shutter}><View style={s.shutterInner}/></Pressable><View style={s.sideBtn}><Text>☀</Text></View></View>
                <Text style={s.scanNote}>v1: search/manual first. Barcode via Open Food Facts. Photo AI is v2.</Text>
              </View>
            )}
            {tab==='prep' && (
              <ScrollView contentContainerStyle={{paddingBottom:90}}>
                <Text style={s.prepEyebrow}>Week of Aug 17</Text><Text style={s.prepTitle}>This week's chop plan</Text>
                <View style={s.weekTabs}>{WEEK.slice(0,5).map((w,i)=><Pressable key={w} onPress={()=>setDay(i)} style={[s.wtab, day===i&&s.wtabOn, i===4&&s.wtabPrep]}><Text style={[s.wtabL, day===i&&{color:'#fff'}]}>{w}</Text><Text style={[s.wtabD, day===i&&{color:'#fff'}]}>{DATES[i]}</Text></Pressable>)}</View>
                <View style={{gap:10}}>
                  {(prep[day]||[]).length===0 ? <View style={s.empty}><Text style={{fontSize:22}}>🍳</Text><Text style={s.emptyT}>No chop planned</Text><Pressable onPress={()=>setPrep(p=>({...p,[day]:[foodTemplates[0]]}))} style={s.emptyBtn}><Text style={{color:'#fff',fontWeight:'700',fontSize:12}}>Add Jollof + Chicken</Text></Pressable></View> :
                  (prep[day]||[]).map((m,idx)=><View key={idx} style={s.prepCard}><View style={s.checkOn}><Text style={{color:'#fff',fontSize:10}}>✓</Text></View><View><Text style={s.prepName}>{m.name}</Text><Text style={s.prepMeta}>{m.tag} · {m.kcal} KCAL</Text></View><Pressable onPress={()=>setPrep(p=>{const c={...p}; c[day]=c[day].filter((_,i)=>i!==idx); return c;})}><Text style={{color:colors.pepperRed}}>✕</Text></Pressable></View>)}
                </View>
                <View style={{flexDirection:'row',gap:8,marginTop:12,flexWrap:'wrap'}}>{foodTemplates.slice(0,4).map(f=><Pressable key={f.id} onPress={()=>setPrep(p=>({...p,[day]:[...(p[day]||[]),f]}))} style={s.quickAdd}><Text style={s.quickAddT}>+ {f.name.slice(0,16)}</Text></Pressable>)}</View>
                <View style={s.shopCard}><View><Text style={s.shopK}>Prep day: Sunday</Text><Text style={s.shopV}>{shoppingList().length} items to buy</Text><Text style={{color:'rgba(255,255,255,.6)',fontSize:11,marginTop:4}}>{shoppingList().slice(0,3).join(' · ')}{shoppingList().length>3?' …':''}</Text></View><Pressable onPress={()=>Alert.alert('Shopping list', shoppingList().join('\n')||'No items yet')} style={s.shopBtn}><Text style={{color:'#fff',fontWeight:'700',fontSize:12}}>Shopping list</Text></Pressable></View>
                <View style={s.kitCard}><Text style={s.kitTitle}>Chop Kits (reusable)</Text><Text style={s.kitBody}>Save this week as a kit — next week, one tap.</Text><Pressable onPress={()=>Alert.alert('Saved','Kit saved (Supabase: chop_kits)')} style={s.kitBtn}><Text style={{fontWeight:'700'}}>Save as Kit</Text></Pressable></View>
              </ScrollView>
            )}
          </View>
          <View style={s.tabbar}>
            <Tab label="Home" icon="⌂" active={tab==='dash'} onPress={()=>setTab('dash')} />
            <Tab label="Prep" icon="▦" active={tab==='prep'} onPress={()=>setTab('prep')} />
            <Tab label="Scan" icon="⊡" active={tab==='scan'} onPress={()=>setTab('scan')} dot />
            <Tab label="You" icon="○" active={tab==='onboard'} onPress={()=>setTab('onboard')} />
          </View>
        </View>
      )}
    </View>
  );
}
function Macro({value,label,color}){ return <View style={s.macro}><Text style={[s.macroAmt,{color}]}>{value}</Text><Text style={s.macroLbl}>{label}</Text></View>; }
function Tab({label,icon,active,onPress,dot}){ return <Pressable onPress={onPress} style={[s.t, active&&s.tOn]}><Text style={[s.tIcon, active&&{color:colors.iyanGreen}]}>{icon}{dot?<Text style={{color:colors.jollofOrange,fontSize:10}}> •</Text>:''}</Text><Text style={[s.tLabel, active&&{color:colors.iyanGreen}]}>{label}</Text></Pressable>; }
function BarcodeMode({onAdd}){
  const [code,setCode]=useState('5449000000996');
  const [loading,setLoading]=useState(false);
  async function lookup(){
    setLoading(true);
    try{
      const r=await fetch(`https://world.openfoodfacts.org/api/v2/product/${code}.json`);
      const j=await r.json();
      if(j.status!==1) throw new Error('Not found');
      const n=j.product.nutriments||{};
      const kcal=Math.round(n['energy-kcal_100g']||0);
      onAdd({name:j.product.product_name||'Packaged food', kcal:kcal||180, p:0,c:0,f:0, tag:'BARCODE', time:'now'});
      Alert.alert('Added', `${j.product.product_name} — ${kcal} kcal/100g`);
    }catch(e){ Alert.alert('OFF lookup', e.message); }finally{setLoading(false);}
  }
  return <View style={{paddingHorizontal:14,gap:8}}><View style={{flexDirection:'row',gap:8}}><TextInput value={code} onChangeText={setCode} placeholder="Barcode" style={[s.input,{flex:1}]} keyboardType="numeric" /><Pressable onPress={lookup} style={[s.addManual, loading&&{opacity:.6}]}><Text style={{color:'#fff',fontWeight:'700'}}>{loading?'...':'Lookup'}</Text></Pressable></View><Text style={{fontSize:11,color:colors.suya60}}>Uses Open Food Facts — free, global. Try 5449000000996 (Coca-Cola).</Text></View>;
}
function OnboardForm({goal,setGoal,targets}){
  return <View style={{margin:14,backgroundColor:'rgba(255,255,255,.08)',borderRadius:16,padding:14,borderWidth:1,borderColor:'rgba(255,255,255,.12)'}}>
    <Text style={{color:colors.plantainYellow,fontSize:11,letterSpacing:1,fontWeight:'700'}}>GOAL CALCULATOR (Mifflin-St Jeor)</Text>
    <View style={{flexDirection:'row',gap:8,marginTop:10}}>
      <Pressable onPress={()=>setGoal(g=>({...g,sex:'female'}))} style={[s.seg, goal.sex==='female'&&s.segOn]}><Text style={[s.segT, goal.sex==='female'&&{color:'#fff'}]}>Female</Text></Pressable>
      <Pressable onPress={()=>setGoal(g=>({...g,sex:'male'}))} style={[s.seg, goal.sex==='male'&&s.segOn]}><Text style={[s.segT, goal.sex==='male'&&{color:'#fff'}]}>Male</Text></Pressable>
    </View>
    <View style={{flexDirection:'row',gap:8,marginTop:10}}>
      <Field label="Age" value={String(goal.age)} onChange={v=>setGoal(g=>({...g,age:parseInt(v)||0}))} />
      <Field label="Weight kg" value={String(goal.weight)} onChange={v=>setGoal(g=>({...g,weight:parseFloat(v)||0}))} />
      <Field label="Height cm" value={String(goal.height)} onChange={v=>setGoal(g=>({...g,height:parseInt(v)||0}))} />
    </View>
    <View style={{flexDirection:'row',gap:6,marginTop:10}}>
      {['lose','maintain','gain'].map(k=><Pressable key={k} onPress={()=>setGoal(g=>({...g,goal:k}))} style={[s.chip, goal.goal===k&&s.chipOn]}><Text style={[s.chipT, goal.goal===k&&{color:'#fff'}]}>{k}</Text></Pressable>)}
    </View>
    <View style={{flexDirection:'row',gap:8,marginTop:12}}>
      <View style={s.tBox}><Text style={s.tLbl}>KCAL</Text><Text style={s.tVal}>{targets.kcal}</Text></View>
      <View style={s.tBox}><Text style={s.tLbl}>P</Text><Text style={s.tVal}>{targets.protein}g</Text></View>
      <View style={s.tBox}><Text style={s.tLbl}>C</Text><Text style={s.tVal}>{targets.carbs}g</Text></View>
      <View style={s.tBox}><Text style={s.tLbl}>F</Text><Text style={s.tVal}>{targets.fat}g</Text></View>
    </View>
  </View>;
}
function Field({label,value,onChange}){ return <View style={{flex:1}}><Text style={{color:'rgba(255,255,255,.6)',fontSize:10,marginBottom:4}}>{label}</Text><TextInput value={value} onChangeText={onChange} keyboardType="numeric" style={{backgroundColor:'#fff',borderRadius:10,padding:8,fontWeight:'700',textAlign:'center'}} /></View>; }

const s=StyleSheet.create({
  root:{flex:1,backgroundColor:colors.pageBg,paddingTop: Platform.OS==='web'?28:44},
  phoneWrap:{alignItems:'center',padding:16},
  phoneDark:{width:300,height:620,borderRadius:44,backgroundColor:colors.iyanDeep,padding:12,overflow:'hidden'},
  notch:{position:'absolute',top:0,left:'50%',marginLeft:-60,width:120,height:24,backgroundColor:colors.suyaChar,borderBottomLeftRadius:16,borderBottomRightRadius:16,zIndex:10},
  statusDark:{color:'rgba(255,255,255,.8)',fontSize:12,fontWeight:'600',textAlign:'center',marginTop:6},
  pot:{width:160,height:110,alignSelf:'center'},
  potTop:{height:18,borderRadius:8,marginHorizontal:20},
  potBody:{flex:1,borderBottomLeftRadius:80,borderBottomRightRadius:80,marginTop:-6},
  steam:{color:'rgba(255,255,255,.4)',textAlign:'center',marginTop:6,letterSpacing:4},
  obWord:{color:colors.plantainYellow,letterSpacing:3,fontSize:12,fontWeight:'700'},
  obHead:{color:'#fff',fontSize:26,lineHeight:30,fontWeight:'800',marginTop:6},
  obBody:{color:'rgba(255,255,255,.65)',fontSize:12,lineHeight:18,marginTop:10},
  cta:{marginTop:16,backgroundColor:colors.jollofOrange,borderRadius:100,flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingLeft:18,paddingRight:6,paddingVertical:6},
  ctaT:{color:'#fff',fontWeight:'700'},
  ctaGo:{width:38,height:38,borderRadius:19,backgroundColor:colors.suyaChar,alignItems:'center',justifyContent:'center'},
  dotOn:{width:18,height:6,borderRadius:3,backgroundColor:colors.plantainYellow},
  dot:{width:6,height:6,borderRadius:3,backgroundColor:'rgba(255,255,255,.25)'},
  seg:{flex:1,backgroundColor:'#fff',borderRadius:10,paddingVertical:8,alignItems:'center'},
  segOn:{backgroundColor:colors.jollofOrange},
  segT:{fontWeight:'700',fontSize:12},
  chip:{paddingHorizontal:12,paddingVertical:6,borderRadius:20,backgroundColor:'#fff'},
  chipOn:{backgroundColor:colors.iyanGreen},
  chipT:{fontSize:11,fontWeight:'700',textTransform:'capitalize'},
  tBox:{flex:1,backgroundColor:'#fff',borderRadius:12,padding:8,alignItems:'center'},
  tLbl:{fontSize:10,color:colors.suya60,fontWeight:'700'},
  tVal:{fontWeight:'800',marginTop:2},
  header:{paddingHorizontal:16,paddingBottom:10},
  eyebrow:{fontSize:11,letterSpacing:1.2,color:colors.jollofOrange,fontWeight:'700'},
  title:{fontSize:22,fontWeight:'800',color:colors.suyaChar},
  content:{flex:1,backgroundColor:colors.garriSoft,marginHorizontal:12,borderRadius:24,padding:14,borderWidth:1,borderColor:colors.border},
  cardPad:{paddingBottom:8},
  greetSm:{color:colors.suya60,fontSize:12},
  greetName:{fontSize:18,fontWeight:'800'},
  dayStrip:{flexDirection:'row',justifyContent:'space-between',marginVertical:10},
  dayPill:{alignItems:'center',paddingVertical:6,paddingHorizontal:8,borderRadius:14,minWidth:38},
  dayOn:{backgroundColor:colors.iyanGreen},
  dayTxt:{fontSize:11,color:colors.suya60},
  dayNum:{fontWeight:'800',marginTop:2},
  gaugeCard:{backgroundColor:colors.suyaChar,borderRadius:22,padding:16,flexDirection:'row',alignItems:'center',gap:14},
  gauge:{width:90,height:90,borderRadius:45,backgroundColor:'rgba(255,255,255,.06)',alignItems:'center',justifyContent:'center',borderWidth:10,borderColor:colors.jollofOrange},
  ring:{position:'absolute',top:-10,left:-10,right:-10,bottom:-10,borderRadius:50,borderWidth:2,borderColor:'rgba(255,255,255,.12)',borderTopColor:colors.plantainYellow},
  gaugeInner:{alignItems:'center'},
  gaugeN:{color:'#fff',fontWeight:'800',fontSize:16},
  gaugeU:{color:'rgba(255,255,255,.6)',fontSize:10},
  kLabel:{color:colors.plantainYellow,fontSize:10,letterSpacing:1,fontWeight:'700'},
  kBody:{color:'rgba(255,255,255,.75)',fontSize:12,marginTop:4,lineHeight:16},
  macroRow:{flexDirection:'row',gap:8,marginTop:12},
  macro:{flex:1,backgroundColor:'#fff',borderRadius:16,padding:12,alignItems:'center',borderWidth:1,borderColor:colors.border},
  macroAmt:{fontWeight:'800',fontSize:16},
  macroLbl:{fontSize:10,color:colors.suya60,marginTop:4},
  searchWrap:{marginTop:12,backgroundColor:'#fff',borderRadius:14,borderWidth:1,borderColor:colors.border,flexDirection:'row',alignItems:'center',paddingHorizontal:12},
  searchInput:{flex:1,paddingVertical:10,fontSize:13},
  searchIcon:{color:colors.suya35},
  results:{backgroundColor:'#fff',borderRadius:14,borderWidth:1,borderColor:colors.border,marginTop:8,overflow:'hidden'},
  resultRow:{flexDirection:'row',alignItems:'center',gap:10,padding:10,borderBottomWidth:1,borderBottomColor:'#F0E6CE'},
  thumb:{width:36,height:36,borderRadius:10},
  rName:{fontWeight:'700',fontSize:12},
  rMeta:{fontSize:10,color:colors.suya60},
  addBtn:{marginLeft:'auto',backgroundColor:colors.iyanGreen,paddingHorizontal:10,paddingVertical:6,borderRadius:20,color:'#fff',fontWeight:'700',fontSize:11,overflow:'hidden'},
  manualRow:{flexDirection:'row',gap:8,marginTop:8},
  input:{backgroundColor:'#fff',borderWidth:1,borderColor:colors.border,borderRadius:12,paddingHorizontal:10,paddingVertical:8,fontSize:12},
  addManual:{backgroundColor:colors.jollofOrange,borderRadius:12,paddingHorizontal:14,justifyContent:'center'},
  secHead:{flexDirection:'row',justifyContent:'space-between',marginTop:14,marginBottom:8},
  secTitle:{fontWeight:'800'},
  secLink:{color:colors.jollofOrange,fontSize:11,fontWeight:'700'},
  mealRow:{flexDirection:'row',gap:10,paddingVertical:8,alignItems:'center'},
  mealName:{fontWeight:'700',fontSize:12},
  mealTag:{fontSize:10,color:colors.suya60,borderWidth:1,borderColor:colors.suya35,borderStyle:'dashed',paddingHorizontal:6,paddingVertical:2,borderRadius:6,marginTop:2,alignSelf:'flex-start'},
  waterCard:{marginTop:12,backgroundColor:'#fff',borderRadius:14,padding:12,borderWidth:1,borderColor:colors.border},
  waterT:{fontWeight:'700',fontSize:12,marginBottom:8},
  drop:{width:22,height:22,borderRadius:11,borderWidth:1,borderColor:colors.border,backgroundColor:'#fff'},
  viewfinder:{height:280,backgroundColor:'#1B120D',borderRadius:20,marginBottom:12,overflow:'hidden',alignItems:'center',justifyContent:'center'},
  vfPlate:{width:140,height:140,borderRadius:70,overflow:'hidden'},
  scanline:{position:'absolute',left:20,right:20,height:2,backgroundColor:colors.jollofLight,top:'50%'},
  corner:{position:'absolute',width:26,height:26,borderColor:colors.jollofLight},
  vfRead:{position:'absolute',bottom:12,left:12,right:12,backgroundColor:'rgba(0,0,0,.55)',borderRadius:10,padding:8,flexDirection:'row',justifyContent:'space-between'},
  modes:{flexDirection:'row',gap:6,marginBottom:12},
  mode:{flex:1,backgroundColor:'#fff',borderRadius:12,paddingVertical:10,alignItems:'center',borderWidth:1,borderColor:colors.border},
  modeOn:{backgroundColor:colors.jollofOrange,borderColor:colors.jollofOrange},
  modeT:{fontSize:10,fontWeight:'700'},
  shutterRow:{flexDirection:'row',alignItems:'center',justifyContent:'center',gap:20,marginTop:12},
  sideBtn:{width:38,height:38,borderRadius:19,backgroundColor:'#fff',borderWidth:1,borderColor:colors.border,alignItems:'center',justifyContent:'center'},
  shutter:{width:60,height:60,borderRadius:30,borderWidth:3,borderColor:colors.jollofOrange,alignItems:'center',justifyContent:'center'},
  shutterInner:{width:44,height:44,borderRadius:22,backgroundColor:colors.jollofOrange},
  scanNote:{fontSize:10,color:colors.suya60,textAlign:'center',marginTop:8},
  prepEyebrow:{color:colors.jollofOrange,fontSize:10,letterSpacing:1,fontWeight:'700'},
  prepTitle:{fontSize:18,fontWeight:'800',marginTop:2,marginBottom:10},
  weekTabs:{flexDirection:'row',gap:6,marginBottom:12},
  wtab:{flex:1,backgroundColor:'#fff',borderRadius:12,paddingVertical:8,alignItems:'center',borderWidth:1,borderColor:colors.border},
  wtabOn:{backgroundColor:colors.iyanGreen,borderColor:colors.iyanGreen},
  wtabPrep:{borderColor:colors.plantainYellow,borderWidth:1.5},
  wtabL:{fontSize:11,color:colors.suya60},
  wtabD:{fontWeight:'800',marginTop:2},
  prepCard:{backgroundColor:'#fff',borderRadius:14,padding:12,flexDirection:'row',alignItems:'center',gap:10,borderWidth:1,borderColor:colors.border},
  checkOn:{width:22,height:22,borderRadius:7,backgroundColor:colors.iyanGreen,alignItems:'center',justifyContent:'center'},
  prepName:{fontWeight:'700',fontSize:12},
  prepMeta:{fontSize:10,color:colors.suya60},
  empty:{backgroundColor:'#fff',borderRadius:14,padding:20,alignItems:'center',borderWidth:1,borderColor:colors.border,borderStyle:'dashed'},
  emptyT:{color:colors.suya60,marginTop:6},
  emptyBtn:{marginTop:10,backgroundColor:colors.iyanGreen,paddingHorizontal:14,paddingVertical:8,borderRadius:20},
  quickAdd:{backgroundColor:'#fff',borderWidth:1,borderColor:colors.border,borderRadius:20,paddingHorizontal:10,paddingVertical:6},
  quickAddT:{fontSize:11,fontWeight:'600'},
  shopCard:{marginTop:14,backgroundColor:colors.suyaChar,borderRadius:16,padding:14,flexDirection:'row',justifyContent:'space-between',alignItems:'center'},
  shopK:{color:colors.plantainYellow,fontSize:10,letterSpacing:1,fontWeight:'700'},
  shopV:{color:'#fff',fontWeight:'700',marginTop:2},
  shopBtn:{backgroundColor:colors.jollofOrange,paddingHorizontal:14,paddingVertical:9,borderRadius:20},
  kitCard:{marginTop:12,backgroundColor:'#fff',borderRadius:14,padding:14,borderWidth:1,borderColor:colors.border},
  kitTitle:{fontWeight:'800'},
  kitBody:{color:colors.suya60,fontSize:12,marginTop:4},
  kitBtn:{marginTop:10,backgroundColor:colors.plantainYellow,alignSelf:'flex-start',paddingHorizontal:14,paddingVertical:8,borderRadius:20},
  tabbar:{flexDirection:'row',backgroundColor:'#fff',borderTopWidth:1,borderTopColor:colors.border,paddingVertical:8},
  t:{flex:1,alignItems:'center',gap:2},
  tOn:{},
  tIcon:{fontSize:16,color:colors.suya35},
  tLabel:{fontSize:10,color:colors.suya35},
});
