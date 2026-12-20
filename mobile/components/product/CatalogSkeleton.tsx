import { useEffect, useRef } from 'react';
import { AccessibilityInfo, Animated, AppState, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

// Four cards share one native animation; no JS timer/frame callbacks. Stop on
// background/unmount and honour Reduce Motion, including changes while open.
export function CatalogSkeleton(){
  const progress=useRef(new Animated.Value(0)).current;
  useEffect(()=>{
    let mounted=true,reduced=true,active=AppState.currentState==='active',animation:Animated.CompositeAnimation|undefined;
    const update=()=>{animation?.stop();progress.setValue(0);if(mounted&&active&&!reduced){animation=Animated.loop(Animated.timing(progress,{toValue:1,duration:1250,useNativeDriver:true,isInteraction:false}));animation.start();}};
    void AccessibilityInfo.isReduceMotionEnabled().then(value=>{if(mounted){reduced=value;update();}}).catch(()=>{});
    const motion=AccessibilityInfo.addEventListener('reduceMotionChanged',value=>{reduced=value;update();});
    const app=AppState.addEventListener('change',state=>{active=state==='active';update();});
    return()=>{mounted=false;animation?.stop();motion.remove();app.remove();};
  },[progress]);
  return <View accessibilityLabel="Carregando produtos" accessibilityRole="progressbar" style={styles.grid}>{[0,1,2,3].map(i=><View key={i} style={styles.card}><View style={styles.photo}/><View style={styles.line}/><View style={[styles.line,{width:'55%'}]}/><Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill,{transform:[{translateX:progress.interpolate({inputRange:[0,1],outputRange:[-200,200]})}]}]}><LinearGradient colors={['#ffffff00','#ffffffaa','#ffffff00']} style={StyleSheet.absoluteFill}/></Animated.View></View>)}</View>;
}
const styles=StyleSheet.create({grid:{flexDirection:'row',flexWrap:'wrap',gap:12,paddingHorizontal:18},card:{width:'47%',height:245,borderRadius:16,backgroundColor:'#f2e4eb',padding:12,overflow:'hidden'},photo:{height:158,borderRadius:12,backgroundColor:'#ead7e1'},line:{height:12,marginTop:13,borderRadius:5,backgroundColor:'#e6cfda',width:'90%'}});
