import { useState, useMemo, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, TextInput, Alert, Platform, Modal } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { House, CalendarBlank, Calendar, MagnifyingGlass, ChartBar, User, Sparkle, ShoppingBag, SignOut, PencilSimple, Crown, Barcode, Plus, Minus, X, Check, BowlFood, CookingPot, ForkKnife, Gear, Question, Image as ImageIcon, Sun, List, Target, ClipboardText } from 'phosphor-react-native';
import { useFonts, PlusJakartaSans_400Regular, PlusJakartaSans_500Medium, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold } from '@expo-google-fonts/plus-jakarta-sans';
import { colors } from './src/theme/tokens';
import { foodTemplates } from './src/data/foods';
import { mifflin, sumMeals, computeTemplate } from './src/utils/calc';
import { supabase } from './src/utils/supabase';
import { searchCalorieApi, barcodeCalorieApi, suggestCalorieApi } from './src/utils/calorieApi';

const WEEK = ['Su','Mo','Tu','We','Th','Fr','Sa'];
const DATES = [24,25,26,27,28,29,30];

export default function App(){
  const [fontsLoaded] = useFonts({ PlusJakartaSans_400Regular, PlusJakartaSans_500Medium, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold });
  const [session,setSession]=useState(null);
  const [authLoading,setAuthLoading]=useState(true);
  const [email,setEmail]=useState('');
  const [password,setPassword]=useState('');
  const [authMode,setAuthMode]=useState('signin');
  const [authBusy,setAuthBusy]=useState(false);
  const [hasSeenOnboarding,setHasSeenOnboarding]=useState(false);
  const [slide,setSlide]=useState(0);
  const [tab,setTab]=useState('onboard');
  const [day,setDay]=useState(3);
  const [chip,setChip]=useState(1);
  const [planChip,setPlanChip]=useState(2);
  const [q,setQ]=useState('');
  const [qPlan,setQPlan]=useState('');
  const [goal,setGoal]=useState({sex:'female',age:26,height:165,weight:62,activity:1.375,goal:'maintain'});
  const [meals,setMeals]=useState([]);
  const [prep,setPrep]=useState({});
  const [water,setWater]=useState(0);
  const [weight,setWeight]=useState('');
  const [weights,setWeights]=useState([]);
  const [streak,setStreak]=useState(0);
  const [scanMode,setScanMode]=useState(0);
  const [barcode,setBarcode]=useState('');
  const [barcodeRes,setBarcodeRes]=useState(null);
  const [loadingBC,setLoadingBC]=useState(false);
  const [manual,setManual]=useState({name:'',kcal:'',p:'',c:'',f:''});
  const [sheet,setSheet]=useState(null);
  const [qty,setQty]=useState({});
  const [showShopping,setShowShopping]=useState(false);
  const [kits,setKits]=useState([]);
  const [apiResults,setApiResults]=useState([]);
  const [apiPlanResults,setApiPlanResults]=useState([]);
  const [apiLoading,setApiLoading]=useState(false);
  const [apiSuggest,setApiSuggest]=useState([]);
  const targets = useMemo(()=>mifflin({sex:goal.sex, weightKg:goal.weight, heightCm:goal.height, age:goal.age, activity:goal.activity, goal:goal.goal}),[goal]);
  const eatenToday = useMemo(()=>sumMeals(meals.filter(m=>m.eatenDay===day)),[meals,day]);
  const pct = Math.min(1, eatenToday.kcal/targets.kcal);
  const pctLabel = Math.round(pct*100);
  const shopItems = useMemo(()=>{ const a=[]; Object.values(prep).flat().forEach(m=>m.components?.forEach(c=>a.push(c.name))); return [...new Set(a)]; },[prep]);
  const shopCount = shopItems.length;
  const weeklyKcal = useMemo(()=>Object.values(prep).flat().reduce((s,m)=>s+m.kcal,0),[prep]);

  useEffect(()=>{
    if(!supabase){ setAuthLoading(false); return; }
    supabase.auth.getSession().then(({data})=>{ setSession(data.session); setAuthLoading(false); });
    const {data:listener}=supabase.auth.onAuthStateChange((_e,s)=>{ setSession(s); });
    supabase.from('food_templates').select('id').limit(1).then(()=>{}).catch(()=>{});
    return ()=>listener.subscription.unsubscribe();
  },[]);
  useEffect(()=>{
    if(q.trim().length<2){ setApiResults([]); setApiSuggest([]); return; }
    let dead=false;
    const t=setTimeout(async()=>{
      setApiLoading(true);
      try{
        const [r,s]=await Promise.all([searchCalorieApi(q,6).catch(()=>[]), suggestCalorieApi(q,4).catch(()=>[])]);
        if(!dead){ setApiResults(r); setApiSuggest(s); }
      } finally{ if(!dead) setApiLoading(false); }
    },400);
    return ()=>{ dead=true; clearTimeout(t); };
  },[q]);
  useEffect(()=>{
    if(qPlan.trim().length<2){ setApiPlanResults([]); return; }
    let dead=false;
    const t=setTimeout(async()=>{
      try{ const r=await searchCalorieApi(qPlan,5); if(!dead) setApiPlanResults(r); }catch{ if(!dead) setApiPlanResults([]); }
    },400);
    return ()=>{ dead=true; clearTimeout(t); };
  },[qPlan]);
  async function handleAuth(){
    if(!supabase) return Alert.alert('Auth','Supabase not configured');
    if(!email || !password) return Alert.alert('Auth','Email + password required');
    setAuthBusy(true);
    try{
      if(authMode==='signup'){
        const {error}=await supabase.auth.signUp({email,password});
        if(error) throw error;
        Alert.alert('Check email','Confirm your email to sign in');
      } else {
        const {error}=await supabase.auth.signInWithPassword({email,password});
        if(error) throw error;
      }
    }catch(e){ Alert.alert('Auth', e.message); } finally{ setAuthBusy(false); }
  }
  async function handleSignOut(){ if(supabase) await supabase.auth.signOut(); setTab('onboard'); }

  if(!fontsLoaded || authLoading) return <View style={{flex:1,backgroundColor:colors.bg}} />;
  const slides = [
    {Icon: BowlFood, title:'Log the food\nyou actually eat', body:'Real portions for jollof, egusi, swallow and suya — not generic “healthy bowl” guesses.', cta:'Next'},
    {Icon: CalendarBlank, title:'Plan the week,\nshop once', body:'Pick your chop for the week. We aggregate ingredients into one Sunday shopping list.', cta:'Next'},
    {Icon: Target, title:'Hit your targets\nwithout the maths', body:'We compute your kcal & macros (Mifflin-St Jeor) and keep you on track daily.', cta:'Get Started'},
  ];
  if(supabase && !session && !hasSeenOnboarding){
    const cur = slides[slide];
    return (
      <View style={s.root}>
        <StatusBar style="dark" />
        <View style={s.blob1} /><View style={s.blob2} /><View style={s.blob3} /><View style={s.blob4} />
        <View style={s.grain} />
        <View style={{flex:1,paddingTop: Platform.OS==='web'?40:60, paddingHorizontal:20}}>
          <View style={{flex:1,justifyContent:'center',alignItems:'center'}}>
            <View style={[s.cardGlass,{width:'100%',alignItems:'center',paddingVertical:32}]}>
              <View style={{width:96,height:96,borderRadius:28,backgroundColor:colors.accentTint,borderWidth:1,borderColor:'rgba(255,255,255,0.6)',alignItems:'center',justifyContent:'center'}}><cur.Icon size={44} color={colors.accent} weight="duotone" /></View>
              <Text style={{fontFamily:'PlusJakartaSans_800ExtraBold',fontSize:26,lineHeight:30,color:colors.ink,textAlign:'center',marginTop:18}}>{cur.title}</Text>
              <Text style={{fontFamily:'PlusJakartaSans_500Medium',fontSize:13,lineHeight:19,color:colors.inkSoft,textAlign:'center',marginTop:10,paddingHorizontal:12}}>{cur.body}</Text>
            </View>
            <View style={{flexDirection:'row',gap:6,marginTop:18}}>
              {slides.map((_,i)=><View key={i} style={{width: slide===i? 22: 6, height:6, borderRadius:3, backgroundColor: slide===i? colors.accent: colors.trackSolid}} />)}
            </View>
          </View>
          <Pressable onPress={()=>{ if(slide<2) setSlide(s=>s+1); else setHasSeenOnboarding(true); }} style={s.cta}><Text style={s.ctaT}>{cur.cta}</Text><View style={s.ctaGo}><Text style={{color:'#fff',fontWeight:'900'}}>→</Text></View></Pressable>
          <Pressable onPress={()=>setHasSeenOnboarding(true)} style={{alignItems:'center',paddingVertical:12}}><Text style={{fontFamily:'PlusJakartaSans_600SemiBold',fontSize:12,color:colors.inkFaint}}>Skip</Text></Pressable>
          <View style={s.homeInd} />
        </View>
      </View>
    );
  }
  if(supabase && !session){
    return (
      <View style={s.root}>
        <StatusBar style="dark" />
        <View style={s.blob1} /><View style={s.blob2} /><View style={s.blob3} />
        <ScrollView contentContainerStyle={{paddingTop: Platform.OS==='web'?40:60, paddingHorizontal:20, paddingBottom:40}} showsVerticalScrollIndicator={false}>
          <Text style={{fontFamily:'PlusJakartaSans_800ExtraBold',fontSize:30,color:colors.ink}}>Chop</Text>
          <Text style={{fontFamily:'PlusJakartaSans_500Medium',fontSize:13,color:colors.inkSoft,marginTop:6}}>Nigeria-first calorie + meal-prep tracker</Text>
          <View style={[s.cardGlass,{marginTop:24}]}>
            <Text style={{fontFamily:'PlusJakartaSans_800ExtraBold',fontSize:18,color:colors.ink}}>{authMode==='signin'?'Welcome back':'Create account'}</Text>
            <Text style={{fontFamily:'PlusJakartaSans_500Medium',fontSize:12,color:colors.inkSoft,marginTop:4}}>{authMode==='signin'?'Sign in to sync your meals, prep & weight':'Sign up — we\'ll create your profile'}</Text>
            <TextInput value={email} onChangeText={setEmail} placeholder="Email" autoCapitalize="none" keyboardType="email-address" placeholderTextColor={colors.inkFaint} style={[s.input,{marginTop:14}]} />
            <TextInput value={password} onChangeText={setPassword} placeholder="Password (min 6)" secureTextEntry placeholderTextColor={colors.inkFaint} style={[s.input,{marginTop:10}]} />
            <Pressable onPress={handleAuth} style={[s.shopBtn,{marginTop:14,opacity: authBusy?0.6:1}]}><Text style={s.shopBtnT}>{authBusy?'Please wait…': authMode==='signin'?'Sign in':'Sign up'}</Text></Pressable>
            <Pressable onPress={()=>setAuthMode(m=>m==='signin'?'signup':'signin')} style={{marginTop:12,alignItems:'center'}}><Text style={{fontFamily:'PlusJakartaSans_600SemiBold',fontSize:12,color:colors.accent}}>{authMode==='signin'?"Don't have an account? Sign up":"Have an account? Sign in"}</Text></Pressable>
            <Pressable onPress={()=>Alert.alert('Supabase Auth','Email + password via Supabase — keys stored in env, not in code.')} style={{marginTop:10,alignItems:'center'}}><Text style={{fontFamily:'PlusJakartaSans_500Medium',fontSize:11,color:colors.inkFaint}}>How auth works →</Text></Pressable>
          </View>
        </ScrollView>
      </View>
    );
  }

  const mealChips = [
    {label:'Breakfast', done: meals.some(m=>m.tag==='BREAKFAST'&&m.eatenDay===day)},
    {label:'Lunch', done: meals.some(m=>m.tag==='LUNCH'&&m.eatenDay===day)},
    {label:'Dinner', done: meals.some(m=>m.tag==='DINNER'&&m.eatenDay===day)},
    {label:'Snacks', done: meals.some(m=>m.tag==='SNACK'&&m.eatenDay===day)},
  ];
  const localFiltered = foodTemplates.filter(f=>f.name.toLowerCase().includes(q.toLowerCase())).slice(0,4);
  const filtered = q.trim().length<2 ? [] : (apiResults.length ? [...apiResults, ...localFiltered.filter(l=>!apiResults.some(a=>a.name.toLowerCase()===l.name.toLowerCase())).slice(0,2)] : localFiltered);
  const localPlan = foodTemplates.filter(f=>f.name.toLowerCase().includes(qPlan.toLowerCase())).slice(0,4);
  const filteredPlan = qPlan.trim().length<2 ? [] : (apiPlanResults.length ? [...apiPlanResults, ...localPlan.filter(l=>!apiPlanResults.some(a=>a.name.toLowerCase()===l.name.toLowerCase())).slice(0,2)] : localPlan);
  function bump(name, d){ setQty(prev=>{ const cur = prev[name]!==undefined?prev[name]:1; const nxt=Math.max(0.25, Math.round((cur+d)*4)/4); return {...prev,[name]:nxt}; }); }
  function addMeal(t, adj){
    const comp = adj ? computeTemplate(t, adj) : t;
    const item = {...t, ...comp, id:Date.now().toString(), eatenDay:day, time:new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})};
    setMeals(m=>[item,...m]);
    setStreak(s=>s);
    if(supabase) supabase.from('meal_logs').insert({name:item.name,kcal:item.kcal,protein:item.p,carbs:item.c,fat:item.f,source:'app'}).then(()=>{});
  }
  async function lookupBarcode(){
    setLoadingBC(true); setBarcodeRes(null);
    try{
      try{
        const b=await barcodeCalorieApi(barcode);
        setBarcodeRes(b);
        return;
      }catch{}
      const r=await fetch(`https://world.openfoodfacts.org/api/v2/product/${barcode}.json`);
      const j=await r.json();
      if(j.status!==1) throw new Error('Not found — try Chop DB');
      const n=j.product.nutriments||{};
      const kcal=Math.round(n['energy-kcal_100g']||n['energy-kcal']||0);
      setBarcodeRes({name:j.product.product_name||'Packaged food', brand:j.product.brands||'', kcal, p:Math.round(n.proteins_100g||0), c:Math.round(n.carbohydrates_100g||0), f:Math.round(n.fat_100g||0), source:'off', tag:'BARCODE'});
    }catch(e){ Alert.alert('Barcode', e.message); setBarcodeRes(null); } finally{ setLoadingBC(false); }
  }

  function Ring({pct:pp, size=74, stroke=8}){
    const rot = -90 + pp*360;
    return (
      <View style={{width:size,height:size,alignItems:'center',justifyContent:'center'}}>
        <View style={{position:'absolute',width:size,height:size,borderRadius:size/2,borderWidth:stroke,borderColor:colors.trackSolid}} />
        <View style={{position:'absolute',width:size,height:size,borderRadius:size/2,borderWidth:stroke,borderColor:'transparent',borderTopColor:colors.accent,borderRightColor: pp>0.25? colors.accent: 'transparent',borderBottomColor: pp>0.5? colors.accent: 'transparent',borderLeftColor: pp>0.75? colors.accentLight: 'transparent', transform:[{rotate:`${rot}deg`} ]}} />
        <Text style={{fontFamily:'PlusJakartaSans_800ExtraBold',fontSize:size===74?15:13,color:colors.ink}}>{Math.round(pp*100)}%</Text>
      </View>
    );
  }

  return (
    <View style={s.root}>
      <StatusBar style="dark" />
      <View style={s.blob1} /><View style={s.blob2} /><View style={s.blob3} /><View style={s.blob4} /><View style={s.blob5} />
      <View style={s.grain} />

      {tab==='onboard' ? (
        <ScrollView contentContainerStyle={{paddingTop: Platform.OS==='web'?28:48, paddingBottom:40, paddingHorizontal:20}} showsVerticalScrollIndicator={false}>
          <Text style={{fontFamily:'PlusJakartaSans_700Bold',color:colors.accent,fontSize:11,letterSpacing:1.2}}>CHOP</Text>
          <Text style={{fontFamily:'PlusJakartaSans_800ExtraBold',fontSize:28,lineHeight:30,color:colors.ink,marginTop:6}}>Log the food{'\n'}you actually eat.</Text>
          <Text style={{fontFamily:'PlusJakartaSans_500Medium',fontSize:13,lineHeight:18,color:colors.inkSoft,marginTop:8}}>Real portions for jollof, egusi, swallow and suya — plus a plan for the week's cooking. Mifflin-St Jeor targets below.</Text>

          <View style={s.cardGlass}>
            <Text style={s.onLabel}>GOAL CALCULATOR</Text>
            <View style={{flexDirection:'row',gap:8,marginTop:10}}>
              {['female','male'].map(k=><Pressable key={k} onPress={()=>setGoal(g=>({...g,sex:k}))} style={[s.seg, goal.sex===k&&s.segOn]}><Text style={[s.segT, goal.sex===k&&{color:'#fff'}]}>{k==='female'?'Female':'Male'}</Text></Pressable>)}
            </View>
            <View style={{flexDirection:'row',gap:8,marginTop:10}}>
              <Field label="Age" value={String(goal.age)} onChange={v=>setGoal(g=>({...g,age:parseInt(v)||0}))} />
              <Field label="Weight kg" value={String(goal.weight)} onChange={v=>setGoal(g=>({...g,weight:parseFloat(v)||0}))} />
              <Field label="Height cm" value={String(goal.height)} onChange={v=>setGoal(g=>({...g,height:parseInt(v)||0}))} />
            </View>
            <View style={{flexDirection:'row',gap:6,marginTop:10}}>
              {['lose','maintain','gain'].map(k=><Pressable key={k} onPress={()=>setGoal(g=>({...g,goal:k}))} style={[s.chipSm, goal.goal===k&&s.chipOn]}><Text style={[s.chipSmT, goal.goal===k&&{color:'#fff'}]}>{k}</Text></Pressable>)}
              {['1.2','1.375','1.55'].map(v=><Pressable key={v} onPress={()=>setGoal(g=>({...g,activity:parseFloat(v)}))} style={[s.chipSm, goal.activity===parseFloat(v)&&s.chipOn]}><Text style={[s.chipSmT, goal.activity===parseFloat(v)&&{color:'#fff'}]}>{v==='1.2'?'Low':v==='1.375'?'Mid':'High'}</Text></Pressable>)}
            </View>
            <View style={{flexDirection:'row',gap:8,marginTop:12}}>
              {[{k:'KCAL',v:targets.kcal},{k:'P',v:targets.protein+'g'},{k:'C',v:targets.carbs+'g'},{k:'F',v:targets.fat+'g'}].map(x=><View key={x.k} style={s.tBox}><Text style={s.tLbl}>{x.k}</Text><Text style={s.tVal}>{x.v}</Text></View>)}
            </View>
            <Pressable onPress={()=>setTab('dash')} style={s.cta}><Text style={s.ctaT}>Get Started</Text><View style={s.ctaGo}><Text style={{color:'#fff',fontWeight:'900'}}>→</Text></View></Pressable>
          </View>
        </ScrollView>
      ) : (
        <ScrollView contentContainerStyle={{paddingBottom:140, paddingTop: Platform.OS==='web'?22:44}} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">

          {tab==='dash' && (
            <>
              <View style={s.hdr}>
                <View style={s.hdrLeft}><View style={s.avatar} /><Text style={s.hdrTitle}>Nutrition</Text></View>
                <Pressable onPress={()=>setShowShopping(true)} style={s.badgeWrap}>
                  <View style={s.icnBtn}><ShoppingBag size={18} color={colors.ink} weight="regular" /></View>
                  <View style={s.badge}><Text style={s.badgeT}>{shopCount}</Text></View>
                </Pressable>
              </View>

              <View style={s.dayStrip}>
                {WEEK.map((w,i)=><Pressable key={w+i} onPress={()=>setDay(i)} style={[s.day, day===i&&s.dayOn]}><Text style={[s.dayL, day===i&&s.dayLOn]}>{w}</Text><Text style={[s.dayD, day===i&&{color:colors.ink}]}>{DATES[i]}</Text></Pressable>)}
              </View>

              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:8, paddingHorizontal:20, paddingBottom:14}}>
                {mealChips.map((c,i)=><Pressable key={c.label} onPress={()=>setChip(i)} style={[s.chip, chip===i&&{borderColor:colors.accent, backgroundColor: chip===i? colors.card: colors.card}]}><View style={[s.dot, c.done? s.dotOk: s.dotNo]}>{c.done? <Check size={8} color={colors.accent} weight="bold" /> : <X size={8} color={colors.inkFaint} weight="bold" />}</View><Text style={[s.chipT, chip===i&&{color:colors.accent}]}>{c.label}</Text></Pressable>)}
              </ScrollView>

              <View style={s.nutCard}>
                <View>
                  <Text style={s.nutLabel}>Today's Nutrition</Text>
                  <Text><Text style={s.nutNum}>{eatenToday.kcal.toLocaleString()}</Text><Text style={s.nutTarget}> /{targets.kcal}kcal</Text></Text>
                  <Text style={{fontFamily:'PlusJakartaSans_500Medium',fontSize:11,color:colors.inkSoft,marginTop:4}}>{targets.kcal - eatenToday.kcal >0 ? `${targets.kcal - eatenToday.kcal} kcal left` : `${eatenToday.kcal - targets.kcal} over` } · {streak} day streak</Text>
                </View>
                <Ring pct={pct} />
              </View>

              <View style={s.macroRow}>
                <Macro label="Protein" val={`${eatenToday.p}/${targets.protein}g`} pct={targets.protein? eatenToday.p/targets.protein:0} />
                <Macro label="Carbs" val={`${eatenToday.c}/${targets.carbs}g`} pct={targets.carbs? eatenToday.c/targets.carbs:0} />
                <Macro label="Fats" val={`${eatenToday.f}/${targets.fat}g`} pct={targets.fat? eatenToday.f/targets.fat:0} />
              </View>

              <View style={s.twoRow}>
                <View style={s.prepCard}>
                  <Text style={s.prepH}>Next Prep</Text>
                  <View style={{width:88,height:88,alignItems:'center',justifyContent:'center'}}>
                    <View style={{position:'absolute',width:88,height:88,borderRadius:44,borderWidth:8,borderColor:colors.trackSolid}} />
                    <View style={{position:'absolute',width:88,height:88,borderRadius:44,borderWidth:8,borderColor:'transparent',borderTopColor:colors.accent,borderRightColor:colors.accentLight, transform:[{rotate:'30deg'}]}} />
                    <View style={{alignItems:'center'}}><Text style={s.nextVal}>Starts in</Text><Text style={s.nextBig}>04:30</Text><Text style={s.nextVal}>Hrs</Text></View>
                  </View>
                </View>
                <Pressable onPress={()=>setTab('plan')} style={s.nextCard}>
                  <View style={[s.nextThumb,{alignItems:'center',justifyContent:'center'}]}><ForkKnife size={28} color={colors.ink} weight="duotone" /></View>
                  <Text style={s.nextNm}>Suya Skewers</Text>
                  <Text style={s.nextMeta}>6 items · 450 kcal</Text>
                  <Text style={{fontFamily:'PlusJakartaSans_600SemiBold',fontSize:10,color:colors.accent,marginTop:4}}>Go to Prep →</Text>
                </Pressable>
              </View>

              <View style={s.searchWrap}><TextInput value={q} onChangeText={setQ} placeholder="Search jollof, egusi, suya…" placeholderTextColor={colors.inkFaint} style={s.searchInput} /><MagnifyingGlass size={16} color={colors.inkFaint} /></View>

              <View style={{paddingHorizontal:20, gap:8, marginTop:10}}>
                <View style={{flexDirection:'row',gap:8}}>
                  <TextInput value={manual.name} onChangeText={v=>setManual(s=>({...s,name:v}))} placeholder="Manual food" placeholderTextColor={colors.inkFaint} style={[s.input,{flex:1}]} />
                  <TextInput value={manual.kcal} onChangeText={v=>setManual(s=>({...s,kcal:v}))} placeholder="kcal" keyboardType="numeric" placeholderTextColor={colors.inkFaint} style={[s.input,{width:84}]} />
                  <Pressable onPress={()=>{ const k=parseInt(manual.kcal); if(!manual.name||!k) return Alert.alert('Manual','Name + kcal required'); addMeal({name:manual.name,kcal:k,p:parseInt(manual.p)||0,c:parseInt(manual.c)||0,f:parseInt(manual.f)||0, tag:'MANUAL', components:[{name:manual.name,kcal:k,p:0,c:0,f:0}]},null); setManual({name:'',kcal:'',p:'',c:'',f:''}); }} style={s.addBtnSm}><Text style={{color:'#fff',fontFamily:'PlusJakartaSans_700Bold'}}>Add</Text></Pressable>
                </View>
                <View style={{flexDirection:'row',gap:8}}>
                  <TextInput value={manual.p} onChangeText={v=>setManual(s=>({...s,p:v}))} placeholder="P g" keyboardType="numeric" style={[s.input,{flex:1}]} placeholderTextColor={colors.inkFaint} />
                  <TextInput value={manual.c} onChangeText={v=>setManual(s=>({...s,c:v}))} placeholder="C g" keyboardType="numeric" style={[s.input,{flex:1}]} placeholderTextColor={colors.inkFaint} />
                  <TextInput value={manual.f} onChangeText={v=>setManual(s=>({...s,f:v}))} placeholder="F g" keyboardType="numeric" style={[s.input,{flex:1}]} placeholderTextColor={colors.inkFaint} />
                </View>
              </View>

              {apiSuggest.length>0 && q.length>1 && <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:6,paddingHorizontal:20,paddingTop:8}}>{apiSuggest.slice(0,6).map(s=><Pressable key={s.id} onPress={()=>setQ(s.name)} style={[s.chip,{paddingVertical:6}]}><Text style={s.chipT}>{s.name}</Text></Pressable>)}</ScrollView>}
              {q.length>0 && (
                <View style={s.results}>
                  {apiLoading && <View style={{padding:10,alignItems:'center'}}><Text style={{fontFamily:'PlusJakartaSans_600SemiBold',fontSize:11,color:colors.inkFaint}}>Searching Calorie API…</Text></View>}
                  {filtered.map(f=><Pressable key={f.id+f.source} onPress={()=>setSheet(f)} style={s.resultRow}><View style={[s.thumb,{backgroundColor: f.source==='calorieApi'? colors.accentTint: colors.card}]}>{f.source==='calorieApi'? <Check size={16} color={colors.accent} weight="bold" /> : <BowlFood size={16} color={colors.ink} weight="duotone" />}</View><View style={{flex:1}}><Text style={s.rName} numberOfLines={1}>{f.name} {f.brand? `· ${f.brand}`:''}</Text><Text style={s.rMeta}>{f.kcal} kcal · {f.p}P {f.c}C {f.f}F {f.is_verified? '· verified':''} {f.source==='calorieApi'? '· Calorie API':''}</Text></View><Text style={s.addTxt}>View →</Text></Pressable>)}
                  {filtered.length===0 && !apiLoading && <View style={{padding:12,alignItems:'center'}}><Text style={{fontFamily:'PlusJakartaSans_500Medium',fontSize:11,color:colors.inkFaint}}>No results — try manual entry below</Text></View>}
                </View>
              )}

              <View style={s.logList}>
                <Text style={{fontFamily:'PlusJakartaSans_700Bold',fontSize:12,color:colors.ink,marginBottom:2}}>Today's chop · {meals.filter(m=>m.eatenDay===day).length}</Text>
                {meals.filter(m=>m.eatenDay===day).slice(0,6).map(m=><View key={m.id} style={s.logRow}><View style={s.thumb}><BowlFood size={16} color={colors.accent} weight="duotone" /></View><View style={{flex:1}}><Text style={s.logName}>{m.name}</Text><Text style={s.logSub}>{m.kcal} kcal · {m.time} · {m.tag}</Text></View><Pressable onPress={()=>setMeals(mm=>mm.filter(x=>x.id!==m.id))} style={{padding:6}}><X size={14} color={colors.inkFaint} /></Pressable></View>)}
                {meals.filter(m=>m.eatenDay===day).length===0 && <Text style={{fontFamily:'PlusJakartaSans_500Medium',color:colors.inkFaint,textAlign:'center',padding:16}}>No chop yet — search above</Text>}
              </View>

              <View style={s.waterCard}>
                <Text style={{fontFamily:'PlusJakartaSans_700Bold',fontSize:12,color:colors.ink}}>Water — {water}/8</Text>
                <View style={{flexDirection:'row',gap:6,marginTop:8}}>
                  {Array.from({length:8}).map((_,i)=><Pressable key={i} onPress={()=>setWater(i+1)} style={[s.drop, i<water&&{backgroundColor:colors.accent, borderColor:colors.accent}]} />)}
                </View>
              </View>
            </>
          )}

          {tab==='plan' && (
            <>
              <View style={s.hdr}>
                <Text style={s.hdrTitle}>Plan Your Week</Text>
                <View style={{flexDirection:'row',gap:8}}>
                  <Pressable onPress={()=>Alert.alert('Calendar','Week view')} style={s.icnBtn}><Text style={s.icn}>📅</Text></Pressable>
                  <Pressable onPress={()=>setQPlan(qPlan? '':'jollof')} style={s.icnBtn}><Text style={s.icn}>☰</Text></Pressable>
                </View>
              </View>

              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:8, paddingHorizontal:20, paddingBottom:12}}>
                {['Meals','Prep Day','Auto-Plan'].map((l,i)=><Pressable key={l} onPress={()=>setPlanChip(i)} style={[s.chip, planChip===i&&s.chipOn]}><Text style={[s.chipT, planChip===i&&{color:'#fff'}]}>{i===2?'✦ ':''}{l}</Text></Pressable>)}
              </ScrollView>

              <View style={s.dateNav}>
                <Pressable onPress={()=>setDay(d=>Math.max(0,d-1))} style={s.icnBtnSm}><Text style={s.icn}>‹</Text></Pressable>
                <Text style={s.dateNavT}>Week of Aug 24, 2026</Text>
                <Pressable onPress={()=>setDay(d=>Math.min(6,d+1))} style={s.icnBtnSm}><Text style={s.icn}>›</Text></Pressable>
              </View>

              <View style={s.weekGrid}>
                {WEEK.map((w,i)=>{
                  const items = prep[i]||[];
                  return <Pressable key={w+i} onPress={()=>setDay(i)} style={[s.wcol, day===i&&s.wcolOn]}>
                    <Text style={s.wdl}>{w}</Text><Text style={s.wdd}>{DATES[i]}</Text>
                    <View style={[s.mini, items.length>0? null: s.miniNo]}>{items.length>0? <Check size={8} color={colors.accent} weight="bold" /> : <View style={{width:4,height:4,borderRadius:2,backgroundColor:colors.inkFaint,opacity:0.5}} />}</View>
                    <View style={[s.mini, items.length>1? null: s.miniNo]}>{items.length>1? <Check size={8} color={colors.accent} weight="bold" /> : <View style={{width:4,height:4,borderRadius:2,backgroundColor:colors.inkFaint,opacity:0.5}} />}</View>
                  </Pressable>
                })}
              </View>

              <View style={s.secHead}><Text style={s.secTitle}>This week's chop</Text><Text style={{fontFamily:'PlusJakartaSans_600SemiBold',fontSize:11,color:colors.inkFaint}}>{weeklyKcal} kcal planned</Text></View>

              <View style={s.chipRow}>
                <TextInput value={qPlan} onChangeText={setQPlan} placeholder="Add meal — search Chop DB" placeholderTextColor={colors.inkFaint} style={[s.searchInput,{backgroundColor:colors.card,borderRadius:12,borderWidth:1,borderColor:'rgba(255,255,255,0.55)',paddingHorizontal:12,paddingVertical:8,flex:1}]} />
              </View>
              {qPlan.length>0 && (
                <View style={[s.results,{marginTop:0}]}>
                  {filteredPlan.map(f=><Pressable key={f.id+f.source} onPress={()=>{ setPrep(p=>({...p,[day]:[...(p[day]||[]),f]})); setQPlan(''); }} style={s.resultRow}><View style={[s.thumb,{backgroundColor: f.source==='calorieApi'? colors.accentTint: colors.card}]}>{f.source==='calorieApi'? <Check size={16} color={colors.accent} weight="bold" /> : <BowlFood size={16} color={colors.ink} weight="duotone" />}</View><View style={{flex:1}}><Text style={s.rName} numberOfLines={1}>{f.name} {f.brand? `· ${f.brand}`:''}</Text><Text style={s.rMeta}>{f.kcal} kcal {f.source==='calorieApi'?'· Calorie API':''}</Text></View><Text style={s.addTxt}>+ Add</Text></Pressable>)}
                  {filteredPlan.length===0 && <View style={{padding:10,alignItems:'center'}}><Text style={{fontFamily:'PlusJakartaSans_500Medium',fontSize:11,color:colors.inkFaint}}>No results — try different term</Text></View>}
                </View>
              )}

              <View style={s.agenda}>
                <Pressable onPress={()=>Alert.alert('Prep Day','Sunday is batch cook — aggregates ingredients')} style={s.agRow}><View style={s.agIcon}><CalendarBlank size={16} color={colors.accent} weight="duotone" /></View><View style={{flex:1}}><Text style={s.agT}>Prep Day</Text><Text style={s.agS}>Sunday batch cook · {shopCount} items</Text></View><Text style={{color:colors.inkFaint}}>›</Text></Pressable>
                {(prep[day]||[]).length===0 ? (
                  <View style={s.agRow}><View style={s.agIcon}><CookingPot size={16} color={colors.accent} weight="duotone" /></View><View style={{flex:1}}><Text style={s.agT}>No chop yet</Text><Text style={s.agS}>Search above to add</Text></View></View>
                ) : (prep[day]||[]).map((m,idx)=><View key={idx} style={s.agRow}><View style={s.agIcon}><BowlFood size={16} color={colors.accent} weight="duotone" /></View><View style={{flex:1}}><Text style={s.agT}>{m.name}</Text><Text style={s.agS}>{m.kcal} kcal · {m.tag}</Text></View><Pressable onPress={()=>setPrep(p=>{const c={...p}; c[day]=c[day].filter((_,i)=>i!==idx); if(c[day].length===0) delete c[day]; return c;})} style={{padding:8}}><X size={14} color={colors.inkFaint} /></Pressable></View>)}
                <View style={s.shopCard}><View style={{flex:1}}><Text style={s.shopK}>Shopping list</Text><Text style={s.shopV} numberOfLines={1}>{shopItems.slice(0,3).join(' · ')}{shopItems.length>3?' …':''} · {shopItems.length} items</Text></View><Pressable onPress={()=>setShowShopping(true)} style={s.shopBtn}><Text style={s.shopBtnT}>View</Text></Pressable></View>
                <View style={{flexDirection:'row',gap:8}}>
                  <Pressable onPress={()=>{ if(Object.keys(prep).length===0) return Alert.alert('Kits','Plan something first'); const id=Date.now().toString(); setKits(k=>[...k,{id,name:`Kit ${k.length+1}`, prep}]); Alert.alert('Saved', 'Chop Kit saved'); }} style={[s.pfBtn,{flex:1}]}><Text style={s.pfBtnT}>Save as Kit</Text></Pressable>
                  <Pressable onPress={()=>{ if(kits.length===0) return Alert.alert('Kits','No kits yet'); const last=kits[kits.length-1]; setPrep(last.prep); Alert.alert('Loaded', last.name); }} style={[s.pfBtn,{flex:1,backgroundColor:colors.accent}]}><Text style={[s.pfBtnT,{color:'#fff'}]}>Load Kit</Text></Pressable>
                </View>
              </View>
            </>
          )}

          {tab==='scan' && (
            <>
              <View style={s.hdr}>
                <Text style={s.hdrTitle}>Chop Scan</Text>
                <View style={s.icnBtn}><Text style={s.icn}>♡</Text></View>
              </View>
              <View style={s.scanBox}>
                <View style={s.vfPlate}><View style={{flex:1,backgroundColor:'#7FA24A'}} /><View style={{flex:1,backgroundColor:'#E8B24C'}} /></View>
                <View style={s.scanline} />
                <View style={[s.corner,{top:12,left:12,borderTopWidth:3,borderLeftWidth:3,borderTopLeftRadius:10}]} />
                <View style={[s.corner,{top:12,right:12,borderTopWidth:3,borderRightWidth:3,borderTopRightRadius:10}]} />
                <View style={[s.corner,{bottom:12,left:12,borderBottomWidth:3,borderLeftWidth:3,borderBottomLeftRadius:10}]} />
                <View style={[s.corner,{bottom:12,right:12,borderBottomWidth:3,borderRightWidth:3,borderBottomRightRadius:10}]} />
                <View style={s.vfRead}><Text style={{color:'#fff',fontFamily:'PlusJakartaSans_600SemiBold',fontSize:11}}>Efo riro + white rice</Text><Text style={{color:colors.accent,fontFamily:'PlusJakartaSans_700Bold',fontSize:11}}>~486 kcal</Text></View>
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:8,paddingHorizontal:20,paddingBottom:12,paddingTop:12}}>
                {['Snap Plate','Barcode','Chop DB','Manual'].map((m,i)=><Pressable key={m} onPress={()=>setScanMode(i)} style={[s.chip, scanMode===i&&s.chipOn]}><Text style={[s.chipT, scanMode===i&&{color:'#fff'}]}>{m}</Text></Pressable>)}
              </ScrollView>
              {scanMode===0 && <View style={s.cardGlass}><Text style={s.scanNote}>Photo snap is v2 — Nigeria-tuned model coming. Use Barcode or Chop DB for v1 accuracy.</Text><Pressable onPress={()=>Alert.alert('Snap','v2: fine-tuned on Nigerian dishes')} style={[s.pfBtn,{marginTop:10,backgroundColor:colors.accent}]}><Text style={[s.pfBtnT,{color:'#fff'}]}>Try Snap (demo)</Text></Pressable></View>}
              {scanMode===1 && (
                <View style={s.cardGlass}>
                  <Text style={s.scanLabel}>Barcode — Open Food Facts (free, global)</Text>
                  <View style={{flexDirection:'row',gap:8,marginTop:8}}>
                    <TextInput value={barcode} onChangeText={setBarcode} placeholder="Barcode" keyboardType="numeric" style={[s.input,{flex:1}]} />
                    <Pressable onPress={lookupBarcode} style={[s.shopBtn, loadingBC&&{opacity:0.6}]}><Text style={s.shopBtnT}>{loadingBC?'…':'Lookup'}</Text></Pressable>
                  </View>
                  {barcodeRes && (
                    <View style={{marginTop:10,backgroundColor:colors.card,borderRadius:12,padding:12,borderWidth:1,borderColor:'rgba(255,255,255,0.55)'}}>
                      <Text style={s.agT}>{barcodeRes.name} {barcodeRes.brand? `· ${barcodeRes.brand}`:''}</Text>
                      <Text style={s.agS}>{barcodeRes.kcal} kcal /100g · {barcodeRes.p}P {barcodeRes.c}C {barcodeRes.f}F</Text>
                      <Pressable onPress={()=>{ addMeal({name:barcodeRes.name,kcal:barcodeRes.kcal||180,p:barcodeRes.p,c:barcodeRes.c,f:barcodeRes.f,tag:'BARCODE', components:[{name:barcodeRes.name,kcal:barcodeRes.kcal,p:0,c:0,f:0}]},null); setBarcodeRes(null); Alert.alert('Added','Logged to today'); }} style={[s.shopBtn,{marginTop:8,alignSelf:'flex-start'}]}><Text style={s.shopBtnT}>+ Add to today</Text></Pressable>
                    </View>
                  )}
                  <Text style={s.scanNote}>Try 5449000000996 (Coca-Cola) or 3017620422003 (Nutella)</Text>
                </View>
              )}
              {scanMode===2 && (
                <View style={s.cardGlass}>
                  <TextInput value={q} onChangeText={setQ} placeholder="Search Chop DB" placeholderTextColor={colors.inkFaint} style={s.input} />
                  {q.length>0 && filtered.map(f=><Pressable key={f.id} onPress={()=>{ addMeal(f,null); setQ(''); Alert.alert('Added', f.name); }} style={[s.resultRow,{marginTop:8}]}><Text style={s.rName}>{f.name}</Text><Text style={s.addTxt}>+ Add</Text></Pressable>)}
                </View>
              )}
              {scanMode===3 && (
                <View style={s.cardGlass}>
                  <Text style={s.scanLabel}>Manual entry — always available</Text>
                  <TextInput value={manual.name} onChangeText={v=>setManual(s=>({...s,name:v}))} placeholder="Food name" style={s.input} placeholderTextColor={colors.inkFaint} />
                  <View style={{flexDirection:'row',gap:8,marginTop:8}}>
                    <TextInput value={manual.kcal} onChangeText={v=>setManual(s=>({...s,kcal:v}))} placeholder="kcal" keyboardType="numeric" style={[s.input,{flex:1}]} />
                    <TextInput value={manual.p} onChangeText={v=>setManual(s=>({...s,p:v}))} placeholder="P" keyboardType="numeric" style={[s.input,{flex:1}]} />
                    <TextInput value={manual.c} onChangeText={v=>setManual(s=>({...s,c:v}))} placeholder="C" keyboardType="numeric" style={[s.input,{flex:1}]} />
                    <TextInput value={manual.f} onChangeText={v=>setManual(s=>({...s,f:v}))} placeholder="F" keyboardType="numeric" style={[s.input,{flex:1}]} />
                  </View>
                  <Pressable onPress={()=>{ const k=parseInt(manual.kcal); if(!manual.name||!k) return Alert.alert('Manual','Name + kcal required'); addMeal({name:manual.name,kcal:k,p:parseInt(manual.p)||0,c:parseInt(manual.c)||0,f:parseInt(manual.f)||0, tag:'MANUAL', components:[{name:manual.name,kcal:k,p:0,c:0,f:0}]},null); setManual({name:'',kcal:'',p:'',c:'',f:''}); }} style={[s.shopBtn,{marginTop:10}]}><Text style={s.shopBtnT}>Add to today</Text></Pressable>
                </View>
              )}
              <View style={s.shutterRow}><View style={s.sideBtn}><ImageIcon size={18} color={colors.ink} weight="regular" /></View><Pressable onPress={()=>Alert.alert('Shutter','Use modes above — camera is v2')} style={s.shutter}><View style={s.shutterInner} /></Pressable><View style={s.sideBtn}><Sun size={18} color={colors.ink} weight="regular" /></View></View>
            </>
          )}

          {tab==='insights' && (
            <>
              <View style={s.hdr}><Text style={s.hdrTitle}>Insights</Text><View style={s.icnBtn}><Text style={s.icn}>◷</Text></View></View>
              <View style={s.nutCard}>
                <View><Text style={s.nutLabel}>Streak</Text><Text style={s.nutNum}>{streak} days</Text><Text style={{fontFamily:'PlusJakartaSans_500Medium',fontSize:11,color:colors.inkSoft}}>Keep logging daily</Text></View>
                <View style={{flexDirection:'row',gap:4}}>{Array.from({length:7}).map((_,i)=><View key={i} style={{width:10,height:24,borderRadius:5,backgroundColor:i<5?colors.accent:colors.trackSolid}} />)}</View>
              </View>
              <View style={s.cardGlass}>
                <Text style={s.secTitle}>History · last 7 days</Text>
                <View style={{flexDirection:'row',gap:4,marginTop:8,alignItems:'flex-end',height:60}}>
                  {[1200, 950, 1800, 1250, 2100, 1100, eatenToday.kcal].map((v,i)=><View key={i} style={{flex:1,alignItems:'center',gap:4}}><View style={{flex:1,width:'100%',backgroundColor:colors.trackSolid,borderRadius:6,justifyContent:'flex-end',overflow:'hidden'}}><View style={{height: `${Math.min(100, (v/targets.kcal)*100)}%`, backgroundColor: v>targets.kcal? colors.accent: colors.ink, borderRadius:6}} /></View><Text style={{fontSize:8,fontFamily:'PlusJakartaSans_600SemiBold',color:colors.inkFaint}}>{WEEK[i]}</Text></View>)}
                </View>
                <Text style={{fontFamily:'PlusJakartaSans_500Medium',fontSize:10,color:colors.inkFaint,marginTop:6}}>Target {targets.kcal} kcal · dark bar = over</Text>
              </View>
              <View style={s.cardGlass}>
                <Text style={s.secTitle}>Weight log</Text>
                <View style={{flexDirection:'row',gap:8,marginTop:8}}>
                  <TextInput value={weight} onChangeText={setWeight} placeholder="kg" keyboardType="numeric" style={[s.input,{flex:1}]} />
                  <Pressable onPress={()=>{ const w=parseFloat(weight); if(!w) return; setWeights(ws=>[...ws,{d:'Today',w}]); if(supabase) supabase.from('weight_logs').insert({weight_kg:w}).then(()=>{}); }} style={s.shopBtn}><Text style={s.shopBtnT}>Add</Text></Pressable>
                </View>
                <View style={{flexDirection:'row',gap:6,marginTop:12,alignItems:'flex-end',height:60}}>
                  {weights.map((x,i)=><View key={i} style={{flex:1,alignItems:'center'}}><View style={{width:'70%',height: 16 + (x.w-60)*18, backgroundColor:colors.accent, borderRadius:6}} /><Text style={{fontSize:8,marginTop:4,fontFamily:'PlusJakartaSans_600SemiBold',color:colors.inkFaint}}>{x.d}</Text><Text style={{fontSize:8,fontFamily:'PlusJakartaSans_700Bold',color:colors.ink}}>{x.w}</Text></View>)}
                </View>
              </View>
              <View style={s.waterCard}>
                <Text style={{fontFamily:'PlusJakartaSans_700Bold',fontSize:12,color:colors.ink}}>Water today · {water}/8 glasses</Text>
                <View style={{flexDirection:'row',gap:6,marginTop:8}}>{Array.from({length:8}).map((_,i)=><Pressable key={i} onPress={()=>setWater(i+1)} style={[s.drop, i<water&&{backgroundColor:colors.accent, borderColor:colors.accent}]} />)}</View>
              </View>
            </>
          )}

          {tab==='profile' && (
            <>
              <View style={s.hdr}>
                <Text style={s.hdrTitle}>Profile</Text>
                <Pressable onPress={handleSignOut} style={s.icnBtn}><SignOut size={18} color={colors.ink} /></Pressable>
              </View>
              <View style={s.pfCard}>
                <View style={s.pfTop}>
                  <View style={s.avatarLg} />
                  <View style={{flex:1}}>
                    <Text style={s.pfName}>Ada Okafor <Crown size={14} color={colors.accent} weight="fill" /></Text>
                    <Text style={s.pfEmail}>{session?.user?.email || 'ada.okafor@gmail.com'}</Text>
                    <Text style={{fontFamily:'PlusJakartaSans_600SemiBold',fontSize:11,color:colors.inkFaint,marginTop:2}}>{targets.kcal} kcal · {targets.protein}P {targets.carbs}C {targets.fat}F {session? '· Synced':''}</Text>
                  </View>
                </View>
                <View style={s.pfBtns}>
                  <Pressable onPress={()=>setTab('onboard')} style={s.pfBtn}><PencilSimple size={14} color={colors.ink} /><Text style={s.pfBtnT}>Edit Profile</Text></Pressable>
                  <Pressable onPress={handleSignOut} style={s.pfBtn}><SignOut size={14} color={colors.accent} /><Text style={[s.pfBtnT,{color:colors.accent}]}>Sign out</Text></Pressable>
                </View>
              </View>
              <LinearGradient colors={[colors.premium1, colors.premium2, colors.premium3]} start={{x:0,y:0}} end={{x:1,y:1}} style={s.premiumCard}>
                <View style={s.premiumIc}><Crown size={20} color="#fff" weight="fill" /></View>
                <View style={{flex:1}}><Text style={s.premH}>Upgrade to Chop Premium</Text><Text style={s.premP}>Auto-plan your week and unlock AI meal suggestions.</Text></View>
                <Text style={{color:'#fff',fontWeight:'700'}}>›</Text>
              </LinearGradient>
              <View style={s.menu}>
                {[
                  {Icon: Gear, label:'Preference', sub:'Units, notifications'},
                  {Icon: User, label:'Account', sub:'Email, password'},
                  {Icon: Question, label:'Help & Feedback', sub:'Suggest an edit'},
                  {Icon: Sparkle, label:'AI Companion', sub:'Meal suggestions'},
                ].map(r=><Pressable key={r.label} onPress={()=>Alert.alert(r.label, r.sub)} style={s.menuRow}><View style={s.menuIc}><r.Icon size={16} color={colors.ink} weight="duotone" /></View><View style={{flex:1}}><Text style={s.menuLbl}>{r.label}</Text><Text style={{fontFamily:'PlusJakartaSans_500Medium',fontSize:11,color:colors.inkFaint}}>{r.sub}</Text></View><Text style={s.menuChev}>›</Text></Pressable>)}
              </View>
              <View style={[s.cardGlass,{marginTop:12}]}>
                <Text style={s.secTitle}>Paystack subscription</Text>
                <Text style={{fontFamily:'PlusJakartaSans_500Medium',fontSize:12,color:colors.inkSoft,marginTop:4}}>Meal-prep + shopping lists free for v1. Premium auto-plan behind small Naira monthly — Paystack rail ready.</Text>
                <Pressable onPress={()=>Alert.alert('Paystack','Paystack subscription gate — wire when ready')} style={[s.shopBtn,{marginTop:10,alignSelf:'flex-start'}]}><Text style={s.shopBtnT}>Manage subscription</Text></Pressable>
              </View>
            </>
          )}

        </ScrollView>
      )}

      {tab!=='onboard' && (
        <>
          <View style={s.navbar}>
            <Nav t="dash" cur={tab} set={setTab} Icon={House} />
            <Nav t="plan" cur={tab} set={setTab} Icon={CalendarBlank} />
            <Nav t="scan" cur={tab} set={setTab} Icon={MagnifyingGlass} />
            <Nav t="insights" cur={tab} set={setTab} Icon={ChartBar} />
            <Nav t="profile" cur={tab} set={setTab} Icon={User} />
          </View>
          <View style={s.homeInd} />
        </>
      )}

      <Modal visible={!!sheet} transparent animationType="fade" onRequestClose={()=>setSheet(null)}>
        <Pressable onPress={()=>setSheet(null)} style={{flex:1,backgroundColor:'rgba(0,0,0,0.3)',justifyContent:'flex-end'}}>
          <Pressable onPress={()=>{}} style={{backgroundColor:colors.cardSolid,borderTopLeftRadius:24,borderTopRightRadius:24,padding:20,borderWidth:1,borderColor:'rgba(255,255,255,0.6)'}}>
            {sheet && (
              <>
                <Text style={{fontFamily:'PlusJakartaSans_800ExtraBold',fontSize:16,color:colors.ink}}>{sheet.name}</Text>
                <Text style={{fontFamily:'PlusJakartaSans_500Medium',fontSize:12,color:colors.inkSoft,marginTop:4}}>{sheet.kcal} kcal · {sheet.p}P {sheet.c}C {sheet.f}F · {sheet.tag}</Text>
                <Text style={{fontFamily:'PlusJakartaSans_600SemiBold',fontSize:11,color:colors.ink,marginTop:12}}>Adjust components (everyone's jollof different):</Text>
                {sheet.components?.map(c=>{
                  const v = qty[c.name] !== undefined ? qty[c.name] : 1;
                  return <View key={c.name} style={{flexDirection:'row',alignItems:'center',gap:8,marginTop:8,backgroundColor:colors.card,borderRadius:12,padding:8,borderWidth:1,borderColor:'rgba(255,255,255,0.55)'}}>
                    <Text style={{flex:1,fontFamily:'PlusJakartaSans_600SemiBold',fontSize:11,color:colors.ink}}>{c.name}</Text>
                    <Pressable onPress={()=>bump(c.name,-0.25)} style={s.qtyBtn}><Minus size={12} color={colors.ink} weight="bold" /></Pressable>
                    <Text style={{fontFamily:'PlusJakartaSans_700Bold',fontSize:11,minWidth:32,textAlign:'center'}}>{v.toFixed(2)}×</Text>
                    <Pressable onPress={()=>bump(c.name,0.25)} style={s.qtyBtn}><Plus size={12} color={colors.ink} weight="bold" /></Pressable>
                  </View>
                })}
                {sheet.components && <Text style={{fontFamily:'PlusJakartaSans_700Bold',fontSize:12,color:colors.ink,marginTop:10}}>Total: {computeTemplate(sheet, qty).kcal} kcal</Text>}
                <View style={{flexDirection:'row',gap:8,marginTop:12}}>
                  <Pressable onPress={()=>setSheet(null)} style={[s.pfBtn,{flex:1}]}><Text style={s.pfBtnT}>Cancel</Text></Pressable>
                  <Pressable onPress={()=>{ addMeal(sheet, qty); setQty({}); setSheet(null); setQ(''); }} style={[s.shopBtn,{flex:1,alignItems:'center'}]}><Text style={s.shopBtnT}>Add to today</Text></Pressable>
                </View>
              </>
            )}
          </Pressable>
        </Pressable>
      </Modal>

      <Modal visible={showShopping} transparent animationType="fade" onRequestClose={()=>setShowShopping(false)}>
        <Pressable onPress={()=>setShowShopping(false)} style={{flex:1,backgroundColor:'rgba(0,0,0,0.3)',justifyContent:'flex-end'}}>
          <View style={{backgroundColor:colors.cardSolid,borderTopLeftRadius:24,borderTopRightRadius:24,padding:20,maxHeight:'70%'}}>
            <Text style={{fontFamily:'PlusJakartaSans_800ExtraBold',fontSize:16,color:colors.ink}}>Shopping list · {shopItems.length} items</Text>
            <Text style={{fontFamily:'PlusJakartaSans_500Medium',fontSize:11,color:colors.inkSoft,marginTop:4}}>Prep day: Sunday · Aggregated across week</Text>
            <ScrollView style={{marginTop:12,maxHeight:280}}>{shopItems.map(it=><View key={it} style={{flexDirection:'row',gap:8,paddingVertical:8,borderBottomWidth:1,borderBottomColor:colors.trackSolid}}><View style={{width:6,height:6,borderRadius:3,backgroundColor:colors.accent,marginTop:6}} /><Text style={{flex:1,fontFamily:'PlusJakartaSans_500Medium',fontSize:12,color:colors.ink}}>{it}</Text></View>)}{shopItems.length===0 && <Text style={{color:colors.inkFaint}}>No items — plan meals first</Text>}</ScrollView>
            <Pressable onPress={()=>setShowShopping(false)} style={[s.shopBtn,{marginTop:12,alignItems:'center'}]}><Text style={s.shopBtnT}>Close</Text></Pressable>
          </View>
        </Pressable>
      </Modal>

    </View>
  );
}
function Macro({label,val,pct}){ return <View style={s.macro}><Text style={s.macroLbl}>{label}</Text><Text style={s.macroVal}>{val}</Text><View style={s.bar}><View style={[s.barFill,{width:`${Math.min(100, Math.round((pct||0)*100))}%`}]} /></View></View>; }
function Field({label,value,onChange}){ return <View style={{flex:1}}><Text style={{color:colors.inkFaint,fontFamily:'PlusJakartaSans_600SemiBold',fontSize:10,marginBottom:4}}>{label}</Text><TextInput value={value} onChangeText={onChange} keyboardType="numeric" style={{backgroundColor:'#fff',borderRadius:10,padding:8,fontFamily:'PlusJakartaSans_700Bold',textAlign:'center',borderWidth:1,borderColor:'rgba(255,255,255,0.6)'}} /></View>; }
function Nav({t,cur,set,Icon}){ const on=cur===t; return <Pressable onPress={()=>set(t)} style={[s.navI, on&&s.navOn]}><Icon size={on?26:24} color={on? '#fff': colors.inkFaint} weight={on? 'fill':'regular'} /></Pressable>; }

const s=StyleSheet.create({
  root:{flex:1,backgroundColor:colors.bg,overflow:'hidden'},
  blob1:{position:'absolute',width:340,height:340,borderRadius:170,backgroundColor:colors.blob,opacity:0.14,top:-80,left:-60,pointerEvents:'none'},
  blob2:{position:'absolute',width:300,height:300,borderRadius:150,backgroundColor:colors.blob,opacity:0.12,top:60,right:-60,pointerEvents:'none'},
  blob3:{position:'absolute',width:280,height:280,borderRadius:140,backgroundColor:colors.blob,opacity:0.13,bottom:-80,left:'30%',pointerEvents:'none'},
  blob4:{position:'absolute',width:200,height:200,borderRadius:100,backgroundColor:colors.blob,opacity:0.10,top:220,left:'22%',pointerEvents:'none'},
  blob5:{position:'absolute',width:240,height:240,borderRadius:120,backgroundColor:colors.blob,opacity:0.11,bottom:120,right:'12%',pointerEvents:'none'},
  grain:{position:'absolute',top:0,left:0,right:0,bottom:0,opacity:0.03,backgroundColor:'#000',pointerEvents:'none'},
  hdr:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:20,paddingBottom:14,paddingTop: Platform.OS==='ios'? 6: 8, minHeight:48},
  hdrLeft:{flexDirection:'row',alignItems:'center',gap:12,flex:1,flexShrink:1},
  hdrTitle:{fontFamily:'PlusJakartaSans_800ExtraBold',fontSize:20,color:colors.ink,flexShrink:1},
  avatar:{width:40,height:40,borderRadius:20,backgroundColor:'#F2C879',borderWidth:2,borderColor:'rgba(255,255,255,0.6)'},
  avatarLg:{width:58,height:58,borderRadius:29,backgroundColor:'#F2C879',borderWidth:2,borderColor:'rgba(255,255,255,0.7)'},
  icnBtn:{width:38,height:38,borderRadius:19,backgroundColor:colors.card,borderWidth:1,borderColor:'rgba(255,255,255,0.55)',alignItems:'center',justifyContent:'center',shadowColor:'#16171C',shadowOpacity:0.08,shadowRadius:10,shadowOffset:{width:0,height:4},elevation:3},
  icnBtnSm:{width:32,height:32,borderRadius:16,backgroundColor:colors.card,borderWidth:1,borderColor:'rgba(255,255,255,0.55)',alignItems:'center',justifyContent:'center'},
  icn:{fontSize:14,color:colors.ink},
  badgeWrap:{position:'relative'},
  badge:{position:'absolute',top:-4,right:-4,minWidth:16,height:16,borderRadius:8,backgroundColor:colors.accent,alignItems:'center',justifyContent:'center',paddingHorizontal:3},
  badgeT:{color:'#fff',fontSize:9,fontFamily:'PlusJakartaSans_700Bold'},
  dayStrip:{flexDirection:'row',justifyContent:'space-between',paddingHorizontal:12,paddingBottom:14,gap:4},
  day:{alignItems:'center',gap:2,flex:1, maxWidth:48, paddingVertical:6,borderRadius:14, minWidth:36},
  dayOn:{backgroundColor:colors.card,borderWidth:1,borderColor:'rgba(255,255,255,0.55)',shadowColor:'#16171C',shadowOpacity:0.08,shadowRadius:8,shadowOffset:{width:0,height:2},elevation:2},
  dayL:{fontSize:11,color:colors.inkFaint,fontFamily:'PlusJakartaSans_600SemiBold'},
  dayLOn:{color:colors.ink},
  dayD:{fontSize:12,fontFamily:'PlusJakartaSans_700Bold',color:colors.inkFaint},
  chip:{flexDirection:'row',alignItems:'center',gap:6,backgroundColor:colors.card,borderRadius:999,paddingHorizontal:12,paddingVertical:8,borderWidth:1,borderColor:'rgba(255,255,255,0.55)',shadowColor:'#16171C',shadowOpacity:0.06,shadowRadius:8,shadowOffset:{width:0,height:2},elevation:2},
  chipOn:{backgroundColor:colors.accent,borderColor:colors.accent},
  chipT:{fontSize:12,fontFamily:'PlusJakartaSans_600SemiBold',color:colors.ink},
  chipSm:{paddingHorizontal:10,paddingVertical:6,borderRadius:999,backgroundColor:colors.card,borderWidth:1,borderColor:'rgba(255,255,255,0.55)'},
  chipSmT:{fontSize:11,fontFamily:'PlusJakartaSans_700Bold',color:colors.ink, textTransform:'capitalize'},
  dot:{width:14,height:14,borderRadius:7,alignItems:'center',justifyContent:'center'},
  dotOk:{backgroundColor:colors.accentTint},
  dotNo:{backgroundColor:'#F1F1F4'},
  cardGlass:{marginHorizontal:20,backgroundColor:colors.card,borderRadius:20,borderWidth:1,borderColor:'rgba(255,255,255,0.55)',padding:14,shadowColor:'#16171C',shadowOpacity:0.07,shadowRadius:10,shadowOffset:{width:0,height:4},elevation:2,marginTop:10},
  nutCard:{marginHorizontal:20,backgroundColor:colors.card,borderRadius:28,borderWidth:1,borderColor:'rgba(255,255,255,0.55)',padding:18,flexDirection:'row',alignItems:'center',justifyContent:'space-between',shadowColor:'#16171C',shadowOpacity:0.12,shadowRadius:20,shadowOffset:{width:0,height:8},elevation:4},
  nutLabel:{fontSize:12,color:colors.inkSoft,fontFamily:'PlusJakartaSans_600SemiBold',marginBottom:6},
  nutNum:{fontSize:26,fontFamily:'PlusJakartaSans_800ExtraBold',color:colors.ink},
  nutTarget:{fontSize:12,color:colors.inkFaint,fontFamily:'PlusJakartaSans_600SemiBold'},
  macroRow:{flexDirection:'row',gap:8,paddingHorizontal:20,paddingTop:12},
  macro:{flex:1,backgroundColor:colors.card,borderRadius:20,borderWidth:1,borderColor:'rgba(255,255,255,0.55)',padding:10,shadowColor:'#16171C',shadowOpacity:0.07,shadowRadius:8,shadowOffset:{width:0,height:3},elevation:2, minWidth:0, overflow:'hidden'},
  macroLbl:{fontSize:10,color:colors.inkSoft,fontFamily:'PlusJakartaSans_600SemiBold',marginBottom:4,flexShrink:1},
  macroVal:{fontSize:10,fontFamily:'PlusJakartaSans_800ExtraBold',color:colors.ink,marginBottom:8,flexShrink:1},
  bar:{height:5,borderRadius:3,backgroundColor:colors.trackSolid,overflow:'hidden'},
  barFill:{height:5,borderRadius:3,backgroundColor:colors.accent},
  twoRow:{flexDirection:'row',gap:10,paddingHorizontal:20,paddingTop:12},
  prepCard:{flex:1,backgroundColor:colors.card,borderRadius:22,borderWidth:1,borderColor:'rgba(255,255,255,0.55)',padding:12,alignItems:'center',justifyContent:'center',shadowColor:'#16171C',shadowOpacity:0.07,shadowRadius:8,shadowOffset:{width:0,height:3},elevation:2, minWidth:0},
  prepH:{fontFamily:'PlusJakartaSans_700Bold',fontSize:11,color:colors.ink,alignSelf:'flex-start',marginBottom:8},
  nextVal:{fontSize:9,fontFamily:'PlusJakartaSans_600SemiBold',color:colors.inkSoft},
  nextBig:{fontSize:14,fontFamily:'PlusJakartaSans_800ExtraBold',color:colors.ink},
  nextCard:{flex:1,backgroundColor:colors.card,borderRadius:22,borderWidth:1,borderColor:'rgba(255,255,255,0.55)',padding:12,shadowColor:'#16171C',shadowOpacity:0.07,shadowRadius:8,shadowOffset:{width:0,height:3},elevation:2, minWidth:0, overflow:'hidden'},
  nextThumb:{height:64,borderRadius:14,backgroundColor:'#F6C177',marginBottom:8,opacity:0.9,justifyContent:'center',alignItems:'center',overflow:'hidden'},
  nextNm:{fontFamily:'PlusJakartaSans_700Bold',fontSize:12,color:colors.ink,flexShrink:1},
  nextMeta:{fontSize:10,color:colors.inkFaint,fontFamily:'PlusJakartaSans_600SemiBold',marginTop:2,flexShrink:1},
  searchWrap:{marginHorizontal:20,marginTop:12,backgroundColor:colors.card,borderRadius:14,borderWidth:1,borderColor:'rgba(255,255,255,0.55)',flexDirection:'row',alignItems:'center',paddingHorizontal:12,paddingVertical:2,shadowColor:'#16171C',shadowOpacity:0.05,shadowRadius:6,shadowOffset:{width:0,height:2},elevation:1, gap:8},
  searchInput:{flex:1,paddingVertical:10,fontSize:13,fontFamily:'PlusJakartaSans_500Medium',color:colors.ink, minWidth:0},
  results:{marginHorizontal:20,marginTop:8,backgroundColor:colors.card,borderRadius:14,borderWidth:1,borderColor:'rgba(255,255,255,0.55)',overflow:'hidden', maxHeight:320},
  resultRow:{flexDirection:'row',alignItems:'center',gap:10,padding:10,borderBottomWidth:1,borderBottomColor:'rgba(0,0,0,0.05)', minHeight:48},
  thumb:{width:36,height:36,borderRadius:10,backgroundColor:colors.accentTint,alignItems:'center',justifyContent:'center',flexShrink:0},
  rName:{fontFamily:'PlusJakartaSans_700Bold',fontSize:12,color:colors.ink,flexShrink:1},
  rMeta:{fontSize:10,color:colors.inkFaint,fontFamily:'PlusJakartaSans_500Medium',flexShrink:1},
  addTxt:{color:colors.accent,fontFamily:'PlusJakartaSans_700Bold',fontSize:11,flexShrink:0, marginLeft:4},
  input:{backgroundColor:colors.card,borderWidth:1,borderColor:'rgba(255,255,255,0.55)',borderRadius:12,paddingHorizontal:10,paddingVertical:9,fontSize:12,fontFamily:'PlusJakartaSans_500Medium'},
  addBtnSm:{backgroundColor:colors.accent,borderRadius:12,paddingHorizontal:14,justifyContent:'center'},
  logList:{paddingHorizontal:20,paddingTop:12,gap:8},
  logRow:{flexDirection:'row',gap:10,backgroundColor:colors.card,borderRadius:16,borderWidth:1,borderColor:'rgba(255,255,255,0.55)',padding:10,alignItems:'center', overflow:'hidden'},
  logName:{fontFamily:'PlusJakartaSans_700Bold',fontSize:12,color:colors.ink,flex:1,flexShrink:1},
  logSub:{fontSize:10,color:colors.inkFaint,fontFamily:'PlusJakartaSans_500Medium',flexShrink:1},
  waterCard:{marginHorizontal:20,marginTop:12,backgroundColor:colors.card,borderRadius:16,borderWidth:1,borderColor:'rgba(255,255,255,0.55)',padding:14,shadowColor:'#16171C',shadowOpacity:0.05,shadowRadius:6,shadowOffset:{width:0,height:2},elevation:1, overflow:'hidden'},
  drop:{width:22,height:22,borderRadius:11,borderWidth:1,borderColor:colors.trackSolid,backgroundColor:'#fff',flexShrink:0},
  dateNav:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:20,paddingBottom:12},
  dateNavT:{fontFamily:'PlusJakartaSans_700Bold',fontSize:13,color:colors.ink},
  weekGrid:{flexDirection:'row',gap:4,paddingHorizontal:12,paddingBottom:12},
  wcol:{flex:1,borderRadius:16,paddingVertical:8,alignItems:'center',gap:3, minWidth:36, overflow:'hidden'},
  wcolOn:{backgroundColor:colors.card,borderWidth:1,borderColor:'rgba(255,255,255,0.55)',shadowColor:'#16171C',shadowOpacity:0.07,shadowRadius:6,shadowOffset:{width:0,height:2},elevation:2},
  wdl:{fontSize:8,color:colors.inkFaint,fontFamily:'PlusJakartaSans_700Bold',textAlign:'center'},
  wdd:{fontSize:10,fontFamily:'PlusJakartaSans_800ExtraBold',color:colors.ink,textAlign:'center'},
  mini:{width:16,height:16,borderRadius:5,backgroundColor:colors.accentTint,alignItems:'center',justifyContent:'center',marginTop:2},
  miniNo:{backgroundColor:'#F1F1F4'},
  secHead:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:20,paddingBottom:10},
  secTitle:{fontFamily:'PlusJakartaSans_800ExtraBold',fontSize:14,color:colors.ink},
  addBtn:{backgroundColor:colors.card,borderRadius:999,paddingHorizontal:12,paddingVertical:6,borderWidth:1,borderColor:'rgba(255,255,255,0.55)',shadowColor:'#16171C',shadowOpacity:0.06,shadowRadius:6,shadowOffset:{width:0,height:2},elevation:2},
  addBtnT:{fontFamily:'PlusJakartaSans_700Bold',fontSize:11,color:colors.ink},
  agenda:{paddingHorizontal:20,gap:10},
  agRow:{flexDirection:'row',alignItems:'center',gap:10,backgroundColor:colors.card,borderRadius:18,borderWidth:1,borderColor:'rgba(255,255,255,0.55)',padding:10,shadowColor:'#16171C',shadowOpacity:0.06,shadowRadius:6,shadowOffset:{width:0,height:2},elevation:2, overflow:'hidden', minHeight:52},
  agIcon:{width:36,height:36,borderRadius:11,backgroundColor:colors.accentTint,alignItems:'center',justifyContent:'center',flexShrink:0},
  agT:{fontFamily:'PlusJakartaSans_700Bold',fontSize:12,color:colors.ink,flexShrink:1},
  agS:{fontSize:10,color:colors.inkSoft,fontFamily:'PlusJakartaSans_500Medium',flexShrink:1},
  shopCard:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',backgroundColor:colors.ink,borderRadius:16,padding:14,marginTop:4, gap:10, overflow:'hidden'},
  shopK:{color:'#fff',fontFamily:'PlusJakartaSans_600SemiBold',fontSize:11,flexShrink:1},
  shopV:{color:'rgba(255,255,255,0.7)',fontSize:10,marginTop:2,fontFamily:'PlusJakartaSans_500Medium',flexShrink:1, flex:1},
  shopBtn:{backgroundColor:colors.accent,borderRadius:999,paddingHorizontal:14,paddingVertical:8,alignItems:'center',justifyContent:'center'},
  shopBtnT:{color:'#fff',fontFamily:'PlusJakartaSans_700Bold',fontSize:11},
  pfCard:{marginHorizontal:20,backgroundColor:colors.card,borderRadius:28,borderWidth:1,borderColor:'rgba(255,255,255,0.55)',padding:16,shadowColor:'#16171C',shadowOpacity:0.1,shadowRadius:16,shadowOffset:{width:0,height:6},elevation:3},
  pfTop:{flexDirection:'row',alignItems:'center',gap:12,marginBottom:12},
  pfName:{fontFamily:'PlusJakartaSans_800ExtraBold',fontSize:16,color:colors.ink},
  pfEmail:{fontSize:11,color:colors.inkSoft,fontFamily:'PlusJakartaSans_500Medium',marginTop:2},
  pfBtns:{flexDirection:'row',gap:8},
  pfBtn:{flex:1,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:6,backgroundColor:'rgba(255,255,255,0.45)',borderRadius:999,paddingVertical:10,borderWidth:1,borderColor:'rgba(255,255,255,0.55)'},
  pfBtnT:{fontFamily:'PlusJakartaSans_700Bold',fontSize:11,color:colors.ink},
  premiumCard:{marginHorizontal:20,marginTop:12,borderRadius:24,padding:16,flexDirection:'row',alignItems:'center',gap:12,shadowColor:'#16171C',shadowOpacity:0.12,shadowRadius:16,shadowOffset:{width:0,height:6},elevation:4,overflow:'hidden'},
  premiumIc:{width:42,height:42,borderRadius:21,backgroundColor:'rgba(255,255,255,0.28)',alignItems:'center',justifyContent:'center'},
  premH:{fontFamily:'PlusJakartaSans_800ExtraBold',fontSize:13,color:'#fff'},
  premP:{fontSize:11,color:'rgba(255,255,255,0.9)',fontFamily:'PlusJakartaSans_500Medium',marginTop:2},
  menu:{paddingHorizontal:20,paddingTop:12,gap:10},
  menuRow:{flexDirection:'row',alignItems:'center',gap:12,backgroundColor:colors.card,borderRadius:18,borderWidth:1,borderColor:'rgba(255,255,255,0.55)',padding:12,shadowColor:'#16171C',shadowOpacity:0.06,shadowRadius:6,shadowOffset:{width:0,height:2},elevation:2},
  menuIc:{width:36,height:36,borderRadius:11,backgroundColor:'rgba(255,255,255,0.7)',alignItems:'center',justifyContent:'center'},
  menuLbl:{flex:1,fontFamily:'PlusJakartaSans_700Bold',fontSize:13,color:colors.ink},
  menuChev:{color:colors.inkFaint,fontSize:14},
  navbar:{position:'absolute',left:16,right:16,bottom:26,backgroundColor:colors.card,borderRadius:999,borderWidth:1,borderColor:'rgba(255,255,255,0.55)',flexDirection:'row',alignItems:'center',justifyContent:'space-between',padding:6,shadowColor:'#16171C',shadowOpacity:0.15,shadowRadius:20,shadowOffset:{width:0,height:8},elevation:8, minHeight:54},
  navI:{width:42,height:42,borderRadius:21,alignItems:'center',justifyContent:'center', flexShrink:0},
  navOn:{backgroundColor:colors.accent, transform:[{scale:1.06}]},
  navIcon:{fontSize:16,color:colors.inkFaint},
  homeInd:{position:'absolute',bottom:8,left:'50%',marginLeft:-55,width:110,height:4,borderRadius:3,backgroundColor:'rgba(22,23,28,0.35)'},
  scanBox:{marginHorizontal:20,height:280,backgroundColor:'#1B120D',borderRadius:20,overflow:'hidden',alignItems:'center',justifyContent:'center'},
  vfPlate:{width:140,height:140,borderRadius:70,overflow:'hidden',flexDirection:'column'},
  scanline:{position:'absolute',left:20,right:20,height:2,backgroundColor:colors.accent,top:'50%'},
  corner:{position:'absolute',width:26,height:26,borderColor:colors.accent},
  vfRead:{position:'absolute',bottom:12,left:12,right:12,backgroundColor:'rgba(0,0,0,0.55)',borderRadius:10,padding:8,flexDirection:'row',justifyContent:'space-between'},
  scanNote:{fontFamily:'PlusJakartaSans_500Medium',fontSize:11,color:colors.inkSoft,lineHeight:16},
  scanLabel:{fontFamily:'PlusJakartaSans_700Bold',fontSize:12,color:colors.ink},
  shutterRow:{flexDirection:'row',alignItems:'center',justifyContent:'center',gap:20,marginTop:16},
  sideBtn:{width:38,height:38,borderRadius:19,backgroundColor:colors.card,borderWidth:1,borderColor:'rgba(255,255,255,0.55)',alignItems:'center',justifyContent:'center'},
  shutter:{width:60,height:60,borderRadius:30,borderWidth:3,borderColor:colors.accent,alignItems:'center',justifyContent:'center'},
  shutterInner:{width:44,height:44,borderRadius:22,backgroundColor:colors.accent},
  seg:{flex:1,backgroundColor:colors.card,borderRadius:10,paddingVertical:8,alignItems:'center',borderWidth:1,borderColor:'rgba(255,255,255,0.55)'},
  segOn:{backgroundColor:colors.accent,borderColor:colors.accent},
  segT:{fontFamily:'PlusJakartaSans_700Bold',fontSize:12,color:colors.ink},
  tBox:{flex:1,backgroundColor:colors.card,borderRadius:12,padding:8,alignItems:'center',borderWidth:1,borderColor:'rgba(255,255,255,0.55)'},
  tLbl:{fontSize:10,color:colors.inkFaint,fontFamily:'PlusJakartaSans_700Bold'},
  tVal:{fontFamily:'PlusJakartaSans_800ExtraBold',marginTop:2,color:colors.ink},
  cta:{marginTop:14,backgroundColor:colors.accent,borderRadius:999,flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingLeft:18,paddingRight:6,paddingVertical:6},
  ctaT:{color:'#fff',fontFamily:'PlusJakartaSans_700Bold'},
  ctaGo:{width:38,height:38,borderRadius:19,backgroundColor:colors.ink,alignItems:'center',justifyContent:'center'},
  qtyBtn:{width:28,height:28,borderRadius:14,backgroundColor:'#fff',borderWidth:1,borderColor:colors.trackSolid,alignItems:'center',justifyContent:'center'},
  onLabel:{fontFamily:'PlusJakartaSans_700Bold',fontSize:10,letterSpacing:1,color:colors.accent},
});
