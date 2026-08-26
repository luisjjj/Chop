import { useState, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, TextInput, Alert, Platform } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { useFonts, PlusJakartaSans_400Regular, PlusJakartaSans_500Medium, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold } from '@expo-google-fonts/plus-jakarta-sans';
import { colors } from './src/theme/tokens';
import { foodTemplates } from './src/data/foods';
import { mifflin, sumMeals } from './src/utils/calc';

const WEEK = ['Su','Mo','Tu','We','Th','Fr','Sa'];
const DATES = [24,25,26,27,28,29,30];

export default function App(){
  const [fontsLoaded] = useFonts({ PlusJakartaSans_400Regular, PlusJakartaSans_500Medium, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold });
  const [tab,setTab]=useState('dash');
  const [day,setDay]=useState(3);
  const [meals,setMeals]=useState([{...foodTemplates[0], time:'12:30', id:'m1'},{...foodTemplates[1], time:'8:10', id:'m2'}]);
  const [q,setQ]=useState('');
  const [prep,setPrep]=useState({1:[foodTemplates[2]],3:[foodTemplates[0],foodTemplates[3]],5:[foodTemplates[4]]});
  const [chip,setChip]=useState(0);
  const [planChip,setPlanChip]=useState(2);
  const [goal]=useState({sex:'female',age:26,height:165,weight:62,activity:1.375,goal:'maintain'});
  const targets = useMemo(()=>mifflin({sex:goal.sex, weightKg:goal.weight, heightCm:goal.height, age:goal.age, activity:goal.activity, goal:goal.goal}),[goal]);
  const eaten = useMemo(()=>sumMeals(meals),[meals]);
  const pct = Math.min(1, eaten.kcal/targets.kcal);
  const pctLabel = Math.round(pct*100);
  const shopCount = Object.values(prep).flat().length + 1;

  if(!fontsLoaded) return <View style={{flex:1,backgroundColor:colors.bg}} />;

  const mealChips = [
    {label:'Breakfast', done:true},
    {label:'Lunch', done:true},
    {label:'Dinner', done:false},
    {label:'Snacks', done:false},
  ];

  return (
    <View style={s.root}>
      <StatusBar style="dark" />
      <View style={s.blob1} /><View style={s.blob2} /><View style={s.blob3} /><View style={s.blob4} /><View style={s.blob5} />
      <View style={s.grain} />
      <ScrollView contentContainerStyle={{paddingBottom:110, paddingTop: Platform.OS==='web'?22:44}} showsVerticalScrollIndicator={false}>
        {tab==='dash' && (
          <>
            <View style={s.hdr}>
              <View style={s.hdrLeft}><View style={s.avatar} /><Text style={s.hdrTitle}>Nutrition</Text></View>
              <View style={s.badgeWrap}>
                <View style={s.icnBtn}><Text style={s.icn}>👜</Text></View>
                <View style={s.badge}><Text style={s.badgeT}>{shopCount}</Text></View>
              </View>
            </View>

            <View style={s.dayStrip}>
              {WEEK.map((w,i)=><Pressable key={w} onPress={()=>setDay(i)} style={[s.day, day===i&&s.dayOn]}><Text style={[s.dayL, day===i&&s.dayLOn]}>{w}</Text><View style={[s.dayD, day===i&&s.dayDOn]}><Text style={[s.dayDTxt, day===i&&{color:colors.ink}]}>{DATES[i]}</Text></View></Pressable>)}
            </View>

            <View style={s.chipRow}>
              {mealChips.map((c,i)=><Pressable key={c.label} onPress={()=>setChip(i)} style={[s.chip, chip===i&&{borderColor:colors.accent}]}><View style={[s.dot, c.done? s.dotOk: s.dotNo]}><Text style={{fontSize:7, color:c.done?colors.accent:colors.inkFaint}}>{c.done?'✓':'×'}</Text></View><Text style={[s.chipT, chip===i&&{color:colors.accent}]}>{c.label}</Text></Pressable>)}
            </View>

            <View style={s.nutCard}>
              <View>
                <Text style={s.nutLabel}>Today's Nutrition</Text>
                <Text><Text style={s.nutNum}>{eaten.kcal.toLocaleString()}</Text><Text style={s.nutTarget}> /{targets.kcal}kcal</Text></Text>
              </View>
              <View style={s.ring}><View style={s.ringBg} /><View style={[s.ringFill,{borderTopColor:colors.accent, borderRightColor: pct>0.6?colors.accentLight:colors.accent}]} /><View style={s.ringCenter}><Text style={s.ringVal}>{pctLabel}%</Text></View></View>
            </View>

            <View style={s.macroRow}>
              <Macro label="Protein" val={`${Math.min(targets.protein,eaten.p)}/${targets.protein}g`} pct={eaten.p/targets.protein} />
              <Macro label="Carbs" val={`${Math.min(targets.carbs,eaten.c)}/${targets.carbs}g`} pct={eaten.c/targets.carbs} />
              <Macro label="Fats" val={`${Math.min(targets.fat,eaten.f)}/${targets.fat}g`} pct={eaten.f/targets.fat} />
            </View>

            <View style={s.twoRow}>
              <View style={s.prepCard}>
                <Text style={s.prepH}>Next Prep</Text>
                <View style={[s.ringLg]}><View style={s.ringBgLg} /><View style={[s.ringFillLg]} /><View style={s.ringCenterLg}><Text style={s.nextVal}>Starts in</Text><Text style={s.nextBig}>04:30</Text><Text style={s.nextVal}>Hrs</Text></View></View>
              </View>
              <Pressable onPress={()=>Alert.alert('Suya Skewers','450 kcal · 6 items · Pepper + yaji')} style={s.nextCard}>
                <View style={s.nextThumb} />
                <Text style={s.nextNm}>Suya Skewers</Text>
                <Text style={s.nextMeta}>6 items · 450 kcal</Text>
              </Pressable>
            </View>

            <View style={s.searchWrap}><TextInput value={q} onChangeText={setQ} placeholder="Search jollof, egusi, suya…" placeholderTextColor={colors.inkFaint} style={s.searchInput} /><Text style={{color:colors.inkFaint}}>⌕</Text></View>
            {q.length>0 && <View style={s.results}>{foodTemplates.filter(f=>f.name.toLowerCase().includes(q.toLowerCase())).slice(0,4).map(f=><Pressable key={f.id} onPress={()=>{setMeals(m=>[{...f,id:Date.now().toString(),time:'now'},...m]); setQ('');}} style={s.resultRow}><View style={[s.thumb,{backgroundColor:colors.accentTint}]}><Text style={{fontSize:10}}>🍲</Text></View><View style={{flex:1}}><Text style={s.rName}>{f.name}</Text><Text style={s.rMeta}>{f.kcal} kcal</Text></View><Text style={s.addTxt}>+ Add</Text></Pressable>)}</View>}
            <View style={s.logList}>{meals.slice(0,3).map(m=><View key={m.id} style={s.logRow}><View style={[s.thumb,{backgroundColor:colors.accentTint}]}><Text>🍛</Text></View><View><Text style={s.logName}>{m.name}</Text><Text style={s.logSub}>{m.kcal} kcal · {m.time}</Text></View></View>)}</View>
          </>
        )}

        {tab==='plan' && (
          <>
            <View style={s.hdr}>
              <Text style={s.hdrTitle}>Plan Your Week</Text>
              <View style={{flexDirection:'row',gap:8}}>
                <View style={s.icnBtn}><Text style={s.icn}>📅</Text></View>
                <View style={s.icnBtn}><Text style={s.icn}>☰</Text></View>
              </View>
            </View>

            <View style={s.chipRow}>
              {['Meals','Prep Day','Auto-Plan'].map((l,i)=><Pressable key={l} onPress={()=>setPlanChip(i)} style={[s.chip, planChip===i&&s.chipOn]}><Text style={[s.chipT, planChip===i&&{color:'#fff'}]}>{i===2?'✦ ':''}{l}</Text></Pressable>)}
            </View>

            <View style={s.dateNav}>
              <Pressable onPress={()=>setDay(d=>Math.max(0,d-1))} style={s.icnBtnSm}><Text style={s.icn}>‹</Text></Pressable>
              <Text style={s.dateNavT}>Week of Aug 24, 2026</Text>
              <Pressable onPress={()=>setDay(d=>Math.min(6,d+1))} style={s.icnBtnSm}><Text style={s.icn}>›</Text></Pressable>
            </View>

            <View style={s.weekGrid}>
              {WEEK.map((w,i)=>{
                const items = prep[i]||[];
                return <Pressable key={w} onPress={()=>setDay(i)} style={[s.wcol, day===i&&s.wcolOn]}>
                  <Text style={s.wdl}>{w}</Text><Text style={s.wdd}>{DATES[i]}</Text>
                  <View style={[s.mini, items.length>0? null: s.miniNo]}><Text style={{fontSize:7,color:items.length>0?colors.accent:colors.inkFaint}}>{items.length>0?'✓':'·'}</Text></View>
                  <View style={[s.mini, items.length>1? null: s.miniNo]}><Text style={{fontSize:7,color:items.length>1?colors.accent:colors.inkFaint}}>{items.length>1?'✓':'·'}</Text></View>
                </Pressable>
              })}
            </View>

            <View style={s.secHead}><Text style={s.secTitle}>This week's chop</Text><Pressable onPress={()=>Alert.alert('Add','Pick from Chop DB')} style={s.addBtn}><Text style={s.addBtnT}>+ Add</Text></Pressable></View>

            <View style={s.agenda}>
              <View style={s.agRow}><View style={s.agIcon}><Text>🗓</Text></View><View><Text style={s.agT}>Prep Day</Text><Text style={s.agS}>Sunday batch cook</Text></View></View>
              {(prep[day]||[]).length===0 ? <View style={s.agRow}><View style={s.agIcon}><Text>🍳</Text></View><View><Text style={s.agT}>No chop yet</Text><Text style={s.agS}>Tap + Add</Text></View><Pressable onPress={()=>setPrep(p=>({...p,[day]:[foodTemplates[0]]}))} style={s.addBtn}><Text style={s.addBtnT}>Add Jollof</Text></Pressable></View> :
                (prep[day]||[]).map((m,idx)=><View key={idx} style={s.agRow}><View style={s.agIcon}><Text>🍲</Text></View><View style={{flex:1}}><Text style={s.agT}>{m.name}</Text><Text style={s.agS}>{m.kcal} kcal · {m.tag}</Text></View><Pressable onPress={()=>setPrep(p=>{const c={...p}; c[day]=c[day].filter((_,i)=>i!==idx); return c;})}><Text style={{color:colors.inkFaint}}>✕</Text></Pressable></View>)}
              <View style={s.shopCard}><View><Text style={s.shopK}>Prep day: Sunday</Text><Text style={s.shopV}>{Object.values(prep).flat().length + 1} items · Shopping list</Text></View><Pressable onPress={()=>Alert.alert('Shopping list', Object.values(prep).flat().map(m=>m.name).join('\n')||'Jollof, Egusi, Suya')} style={s.shopBtn}><Text style={s.shopBtnT}>View</Text></Pressable></View>
            </View>
          </>
        )}

        {tab==='profile' && (
          <>
            <View style={s.hdr}>
              <Text style={s.hdrTitle}>Profile</Text>
              <View style={s.icnBtn}><Text style={s.icn}>↗</Text></View>
            </View>

            <View style={s.pfCard}>
              <View style={s.pfTop}>
                <View style={s.avatarLg} />
                <View>
                  <Text style={s.pfName}>Ada Okafor <Text style={{color:colors.accent}}>♔</Text></Text>
                  <Text style={s.pfEmail}>✉ ada.okafor@gmail.com</Text>
                </View>
              </View>
              <View style={s.pfBtns}>
                <Pressable onPress={()=>Alert.alert('Edit Profile','Mifflin-St Jeor: '+targets.kcal+' kcal')} style={s.pfBtn}><Text style={s.pfBtnT}>✎ Edit Profile</Text></Pressable>
                <Pressable onPress={()=>Alert.alert('Sync Scale','Wearable sync — v2')} style={s.pfBtn}><Text style={[s.pfBtnT,{color:colors.accent}]}>+ Sync Scale</Text></Pressable>
              </View>
            </View>

            <LinearGradient colors={[colors.premium1, colors.premium2, colors.premium3]} start={{x:0,y:0}} end={{x:1,y:1}} style={s.premiumCard}>
              <View style={s.premiumIc}><Text style={{color:'#fff',fontWeight:'800'}}>♔</Text></View>
              <View style={{flex:1}}><Text style={s.premH}>Upgrade to Chop Premium</Text><Text style={s.premP}>Auto-plan your week and unlock AI meal suggestions.</Text></View>
              <Text style={{color:'#fff',fontWeight:'700'}}>›</Text>
            </LinearGradient>

            <View style={s.menu}>
              {[
                {icon:'⚙', label:'Preference'},
                {icon:'◯', label:'Account'},
                {icon:'?', label:'Help & Feedback'},
                {icon:'✦', label:'AI Companion'},
              ].map(r=><Pressable key={r.label} onPress={()=>Alert.alert(r.label,r.label+' — coming soon')} style={s.menuRow}><View style={s.menuIc}><Text>{r.icon}</Text></View><Text style={s.menuLbl}>{r.label}</Text><Text style={s.menuChev}>›</Text></Pressable>)}
            </View>
          </>
        )}
      </ScrollView>

      <View style={s.navbar}>
        <Nav t="dash" cur={tab} set={setTab} icon="⌂" />
        <Nav t="plan" cur={tab} set={setTab} icon="▦" />
        <Nav t="dash" cur={tab} set={setTab} icon="✦" />
        <Nav t="profile" cur={tab} set={setTab} icon="◷" />
        <Nav t="profile" cur={tab} set={setTab} icon="◯" />
      </View>
      <View style={s.homeInd} />
    </View>
  );
}
function Macro({label,val,pct}){ return <View style={s.macro}><Text style={s.macroLbl}>{label}</Text><Text style={s.macroVal}>{val}</Text><View style={s.bar}><View style={[s.barFill,{width:`${Math.min(100, Math.round(pct*100))}%`}]} /></View></View>; }
function Nav({t,cur,set,icon}){ const on=cur===t; return <Pressable onPress={()=>set(t)} style={[s.navI, on&&s.navOn]}><Text style={[s.navIcon, on&&{color:'#fff'}]}>{icon}</Text></Pressable>; }

const s=StyleSheet.create({
  root:{flex:1,backgroundColor:colors.bg},
  blob1:{position:'absolute',width:340,height:340,borderRadius:170,backgroundColor:colors.blob,opacity:0.14,top:-80,left:-60},
  blob2:{position:'absolute',width:300,height:300,borderRadius:150,backgroundColor:colors.blob,opacity:0.12,top:60,right:-80},
  blob3:{position:'absolute',width:280,height:280,borderRadius:140,backgroundColor:colors.blob,opacity:0.13,bottom:-100,left:'30%'},
  blob4:{position:'absolute',width:200,height:200,borderRadius:100,backgroundColor:colors.blob,opacity:0.10,top:220,left:'22%'},
  blob5:{position:'absolute',width:240,height:240,borderRadius:120,backgroundColor:colors.blob,opacity:0.11,bottom:120,right:'12%'},
  grain:{position:'absolute',top:0,left:0,right:0,bottom:0,opacity:0.03,backgroundColor:'#000'},
  hdr:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:20,paddingBottom:14,paddingTop:8},
  hdrLeft:{flexDirection:'row',alignItems:'center',gap:12},
  hdrTitle:{fontFamily:'PlusJakartaSans_800ExtraBold',fontSize:22,color:colors.ink},
  avatar:{width:40,height:40,borderRadius:20,backgroundColor:'#F2C879',borderWidth:2,borderColor:'rgba(255,255,255,0.6)'},
  avatarLg:{width:58,height:58,borderRadius:29,backgroundColor:'#F2C879',borderWidth:2,borderColor:'rgba(255,255,255,0.7)'},
  icnBtn:{width:38,height:38,borderRadius:19,backgroundColor:colors.card,borderWidth:1,borderColor:'rgba(255,255,255,0.55)',alignItems:'center',justifyContent:'center',shadowColor:'#16171C',shadowOpacity:0.08,shadowRadius:10,shadowOffset:{width:0,height:4},elevation:3},
  icnBtnSm:{width:32,height:32,borderRadius:16,backgroundColor:colors.card,borderWidth:1,borderColor:'rgba(255,255,255,0.55)',alignItems:'center',justifyContent:'center'},
  icn:{fontSize:14,color:colors.ink},
  badgeWrap:{position:'relative'},
  badge:{position:'absolute',top:-4,right:-4,minWidth:16,height:16,borderRadius:8,backgroundColor:colors.accent,alignItems:'center',justifyContent:'center',paddingHorizontal:3},
  badgeT:{color:'#fff',fontSize:9,fontFamily:'PlusJakartaSans_700Bold'},
  dayStrip:{flexDirection:'row',justifyContent:'space-between',paddingHorizontal:20,paddingBottom:14},
  day:{alignItems:'center',gap:4,width:38,paddingTop:4},
  dayOn:{backgroundColor:colors.card,borderRadius:14,borderWidth:1,borderColor:'rgba(255,255,255,0.55)',shadowColor:'#16171C',shadowOpacity:0.08,shadowRadius:8,shadowOffset:{width:0,height:2},elevation:2},
  dayL:{fontSize:11,color:colors.inkFaint,fontFamily:'PlusJakartaSans_600SemiBold'},
  dayLOn:{color:colors.ink},
  dayD:{width:30,height:30,borderRadius:10,alignItems:'center',justifyContent:'center'},
  dayDOn:{},
  dayDTxt:{fontSize:12,fontFamily:'PlusJakartaSans_700Bold',color:colors.inkFaint},
  chipRow:{flexDirection:'row',gap:8,paddingHorizontal:20,paddingBottom:14},
  chip:{flexDirection:'row',alignItems:'center',gap:6,backgroundColor:colors.card,borderRadius:999,paddingHorizontal:12,paddingVertical:8,borderWidth:1,borderColor:'rgba(255,255,255,0.55)',shadowColor:'#16171C',shadowOpacity:0.06,shadowRadius:8,shadowOffset:{width:0,height:2},elevation:2},
  chipOn:{backgroundColor:colors.accent,borderColor:colors.accent},
  chipT:{fontSize:12,fontFamily:'PlusJakartaSans_600SemiBold',color:colors.ink},
  dot:{width:14,height:14,borderRadius:7,alignItems:'center',justifyContent:'center'},
  dotOk:{backgroundColor:colors.accentTint},
  dotNo:{backgroundColor:'#F1F1F4'},
  nutCard:{marginHorizontal:20,backgroundColor:colors.card,borderRadius:28,borderWidth:1,borderColor:'rgba(255,255,255,0.55)',padding:18,flexDirection:'row',alignItems:'center',justifyContent:'space-between',shadowColor:'#16171C',shadowOpacity:0.12,shadowRadius:20,shadowOffset:{width:0,height:8},elevation:4},
  nutLabel:{fontSize:12,color:colors.inkSoft,fontFamily:'PlusJakartaSans_600SemiBold',marginBottom:6},
  nutNum:{fontSize:26,fontFamily:'PlusJakartaSans_800ExtraBold',color:colors.ink},
  nutTarget:{fontSize:12,color:colors.inkFaint,fontFamily:'PlusJakartaSans_600SemiBold'},
  ring:{width:74,height:74,alignItems:'center',justifyContent:'center'},
  ringBg:{position:'absolute',width:74,height:74,borderRadius:37,borderWidth:8,borderColor:colors.track},
  ringFill:{position:'absolute',width:74,height:74,borderRadius:37,borderWidth:8,borderColor:'transparent',borderTopColor:colors.accent,transform:[{rotate:'45deg'}]},
  ringCenter:{alignItems:'center',justifyContent:'center'},
  ringVal:{fontFamily:'PlusJakartaSans_800ExtraBold',fontSize:15,color:colors.ink},
  macroRow:{flexDirection:'row',gap:10,paddingHorizontal:20,paddingTop:12},
  macro:{flex:1,backgroundColor:colors.card,borderRadius:20,borderWidth:1,borderColor:'rgba(255,255,255,0.55)',padding:12,shadowColor:'#16171C',shadowOpacity:0.07,shadowRadius:8,shadowOffset:{width:0,height:3},elevation:2},
  macroLbl:{fontSize:11,color:colors.inkSoft,fontFamily:'PlusJakartaSans_600SemiBold',marginBottom:4},
  macroVal:{fontSize:12,fontFamily:'PlusJakartaSans_800ExtraBold',color:colors.ink,marginBottom:8},
  bar:{height:5,borderRadius:3,backgroundColor:colors.trackSolid,overflow:'hidden'},
  barFill:{height:5,borderRadius:3,backgroundColor:colors.accent},
  twoRow:{flexDirection:'row',gap:12,paddingHorizontal:20,paddingTop:12},
  prepCard:{flex:1,backgroundColor:colors.card,borderRadius:22,borderWidth:1,borderColor:'rgba(255,255,255,0.55)',padding:14,alignItems:'center',shadowColor:'#16171C',shadowOpacity:0.07,shadowRadius:8,shadowOffset:{width:0,height:3},elevation:2},
  prepH:{fontFamily:'PlusJakartaSans_700Bold',fontSize:12,color:colors.ink,alignSelf:'flex-start',marginBottom:8},
  ringLg:{width:88,height:88,alignItems:'center',justifyContent:'center'},
  ringBgLg:{position:'absolute',width:88,height:88,borderRadius:44,borderWidth:8,borderColor:colors.track},
  ringFillLg:{position:'absolute',width:88,height:88,borderRadius:44,borderWidth:8,borderColor:'transparent',borderTopColor:colors.accent,borderRightColor:colors.accentLight,transform:[{rotate:'30deg'}]},
  ringCenterLg:{alignItems:'center'},
  nextVal:{fontSize:9,fontFamily:'PlusJakartaSans_600SemiBold',color:colors.inkSoft},
  nextBig:{fontSize:14,fontFamily:'PlusJakartaSans_800ExtraBold',color:colors.ink},
  nextCard:{flex:1,backgroundColor:colors.card,borderRadius:22,borderWidth:1,borderColor:'rgba(255,255,255,0.55)',padding:12,shadowColor:'#16171C',shadowOpacity:0.07,shadowRadius:8,shadowOffset:{width:0,height:3},elevation:2},
  nextThumb:{height:64,borderRadius:14,backgroundColor:'#F6C177',marginBottom:8,opacity:0.9},
  nextNm:{fontFamily:'PlusJakartaSans_700Bold',fontSize:12,color:colors.ink},
  nextMeta:{fontSize:10,color:colors.inkFaint,fontFamily:'PlusJakartaSans_600SemiBold',marginTop:2},
  searchWrap:{marginHorizontal:20,marginTop:12,backgroundColor:colors.card,borderRadius:14,borderWidth:1,borderColor:'rgba(255,255,255,0.55)',flexDirection:'row',alignItems:'center',paddingHorizontal:12,shadowColor:'#16171C',shadowOpacity:0.05,shadowRadius:6,shadowOffset:{width:0,height:2},elevation:1},
  searchInput:{flex:1,paddingVertical:10,fontSize:13,fontFamily:'PlusJakartaSans_500Medium',color:colors.ink},
  results:{marginHorizontal:20,marginTop:8,backgroundColor:colors.card,borderRadius:14,borderWidth:1,borderColor:'rgba(255,255,255,0.55)',overflow:'hidden'},
  resultRow:{flexDirection:'row',alignItems:'center',gap:10,padding:10,borderBottomWidth:1,borderBottomColor:'rgba(0,0,0,0.05)'},
  thumb:{width:36,height:36,borderRadius:10,backgroundColor:colors.accentTint,alignItems:'center',justifyContent:'center'},
  rName:{fontFamily:'PlusJakartaSans_700Bold',fontSize:12,color:colors.ink},
  rMeta:{fontSize:10,color:colors.inkFaint,fontFamily:'PlusJakartaSans_500Medium'},
  addTxt:{color:colors.accent,fontFamily:'PlusJakartaSans_700Bold',fontSize:11},
  logList:{paddingHorizontal:20,paddingTop:12,gap:8},
  logRow:{flexDirection:'row',gap:10,backgroundColor:colors.card,borderRadius:16,borderWidth:1,borderColor:'rgba(255,255,255,0.55)',padding:10,alignItems:'center'},
  logName:{fontFamily:'PlusJakartaSans_700Bold',fontSize:12,color:colors.ink},
  logSub:{fontSize:10,color:colors.inkFaint,fontFamily:'PlusJakartaSans_500Medium'},
  dateNav:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:20,paddingBottom:12},
  dateNavT:{fontFamily:'PlusJakartaSans_700Bold',fontSize:13,color:colors.ink},
  weekGrid:{flexDirection:'row',gap:6,paddingHorizontal:20,paddingBottom:12},
  wcol:{flex:1,borderRadius:16,paddingVertical:8,alignItems:'center',gap:4},
  wcolOn:{backgroundColor:colors.card,borderWidth:1,borderColor:'rgba(255,255,255,0.55)',shadowColor:'#16171C',shadowOpacity:0.07,shadowRadius:6,shadowOffset:{width:0,height:2},elevation:2},
  wdl:{fontSize:9,color:colors.inkFaint,fontFamily:'PlusJakartaSans_700Bold'},
  wdd:{fontSize:11,fontFamily:'PlusJakartaSans_800ExtraBold',color:colors.ink},
  mini:{width:16,height:16,borderRadius:5,backgroundColor:colors.accentTint,alignItems:'center',justifyContent:'center',marginTop:2},
  miniNo:{backgroundColor:'#F1F1F4'},
  secHead:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:20,paddingBottom:10},
  secTitle:{fontFamily:'PlusJakartaSans_800ExtraBold',fontSize:14,color:colors.ink},
  addBtn:{backgroundColor:colors.card,borderRadius:999,paddingHorizontal:12,paddingVertical:6,borderWidth:1,borderColor:'rgba(255,255,255,0.55)',shadowColor:'#16171C',shadowOpacity:0.06,shadowRadius:6,shadowOffset:{width:0,height:2},elevation:2},
  addBtnT:{fontFamily:'PlusJakartaSans_700Bold',fontSize:11,color:colors.ink},
  agenda:{paddingHorizontal:20,gap:10},
  agRow:{flexDirection:'row',alignItems:'center',gap:12,backgroundColor:colors.card,borderRadius:18,borderWidth:1,borderColor:'rgba(255,255,255,0.55)',padding:12,shadowColor:'#16171C',shadowOpacity:0.06,shadowRadius:6,shadowOffset:{width:0,height:2},elevation:2},
  agIcon:{width:36,height:36,borderRadius:11,backgroundColor:colors.accentTint,alignItems:'center',justifyContent:'center'},
  agT:{fontFamily:'PlusJakartaSans_700Bold',fontSize:13,color:colors.ink},
  agS:{fontSize:11,color:colors.inkSoft,fontFamily:'PlusJakartaSans_500Medium'},
  shopCard:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',backgroundColor:colors.ink,borderRadius:16,padding:14,marginTop:4},
  shopK:{color:'#fff',fontFamily:'PlusJakartaSans_600SemiBold',fontSize:11},
  shopV:{color:'rgba(255,255,255,0.7)',fontSize:11,marginTop:2,fontFamily:'PlusJakartaSans_500Medium'},
  shopBtn:{backgroundColor:colors.accent,borderRadius:999,paddingHorizontal:14,paddingVertical:7},
  shopBtnT:{color:'#fff',fontFamily:'PlusJakartaSans_700Bold',fontSize:11},
  pfCard:{marginHorizontal:20,backgroundColor:colors.card,borderRadius:28,borderWidth:1,borderColor:'rgba(255,255,255,0.55)',padding:16,shadowColor:'#16171C',shadowOpacity:0.1,shadowRadius:16,shadowOffset:{width:0,height:6},elevation:3},
  pfTop:{flexDirection:'row',alignItems:'center',gap:12,marginBottom:12},
  pfName:{fontFamily:'PlusJakartaSans_800ExtraBold',fontSize:16,color:colors.ink},
  pfEmail:{fontSize:11,color:colors.inkSoft,fontFamily:'PlusJakartaSans_500Medium',marginTop:2},
  pfBtns:{flexDirection:'row',gap:8},
  pfBtn:{flex:1,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:6,backgroundColor:'rgba(255,255,255,0.4)',borderRadius:999,paddingVertical:10,borderWidth:1,borderColor:'rgba(255,255,255,0.55)'},
  pfBtnT:{fontFamily:'PlusJakartaSans_700Bold',fontSize:11,color:colors.ink},
  premiumCard:{marginHorizontal:20,marginTop:12,borderRadius:24,padding:16,flexDirection:'row',alignItems:'center',gap:12,backgroundColor:colors.accent,shadowColor:'#16171C',shadowOpacity:0.12,shadowRadius:16,shadowOffset:{width:0,height:6},elevation:4},
  premiumIc:{width:42,height:42,borderRadius:21,backgroundColor:'rgba(255,255,255,0.28)',alignItems:'center',justifyContent:'center'},
  premH:{fontFamily:'PlusJakartaSans_800ExtraBold',fontSize:13,color:'#fff'},
  premP:{fontSize:11,color:'rgba(255,255,255,0.9)',fontFamily:'PlusJakartaSans_500Medium',marginTop:2},
  menu:{paddingHorizontal:20,paddingTop:12,gap:10},
  menuRow:{flexDirection:'row',alignItems:'center',gap:12,backgroundColor:colors.card,borderRadius:18,borderWidth:1,borderColor:'rgba(255,255,255,0.55)',padding:12,shadowColor:'#16171C',shadowOpacity:0.06,shadowRadius:6,shadowOffset:{width:0,height:2},elevation:2},
  menuIc:{width:36,height:36,borderRadius:11,backgroundColor:'rgba(255,255,255,0.7)',alignItems:'center',justifyContent:'center'},
  menuLbl:{flex:1,fontFamily:'PlusJakartaSans_700Bold',fontSize:13,color:colors.ink},
  menuChev:{color:colors.inkFaint,fontSize:14},
  navbar:{position:'absolute',left:16,right:16,bottom:26,backgroundColor:colors.card,borderRadius:999,borderWidth:1,borderColor:'rgba(255,255,255,0.55)',flexDirection:'row',alignItems:'center',justifyContent:'space-between',padding:8,shadowColor:'#16171C',shadowOpacity:0.15,shadowRadius:20,shadowOffset:{width:0,height:8},elevation:8},
  navI:{width:42,height:42,borderRadius:21,alignItems:'center',justifyContent:'center'},
  navOn:{backgroundColor:colors.accent,width:46,height:46},
  navIcon:{fontSize:16,color:colors.inkFaint},
  homeInd:{position:'absolute',bottom:8,left:'50%',marginLeft:-55,width:110,height:4,borderRadius:3,backgroundColor:'rgba(22,23,28,0.35)'},
});
