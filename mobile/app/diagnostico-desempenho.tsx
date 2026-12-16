import { useState } from "react";
import { ScrollView, Text, TouchableOpacity, Share, View } from "react-native";
import Constants from "expo-constants";
import { useRouter } from "expo-router";
import { performanceSnapshot } from "@/lib/performance-trace";
export default function PerformanceDiagnostics(){
 const router=useRouter(),[snapshot,setSnapshot]=useState(performanceSnapshot);
 if(Constants.expoConfig?.extra?.environment!=='current-testflight')return <View/>;
 const report=JSON.stringify({version:Constants.expoConfig?.version,build:Constants.expoConfig?.ios?.buildNumber,...snapshot},null,2);
 return <ScrollView contentContainerStyle={{padding:24,paddingTop:64,gap:16,backgroundColor:'#fff7f9'}}>
  <TouchableOpacity onPress={()=>router.back()}><Text>Voltar</Text></TouchableOpacity>
  <Text style={{fontSize:22,fontWeight:'bold'}}>Desempenho no TestFlight</Text>
  <Text>Registros locais, sem envio automático. Os tempos começam no JavaScript: não incluem o início nativo do iOS nem medem a memória do processo.</Text>
  <TouchableOpacity onPress={()=>setSnapshot(performanceSnapshot())}><Text>Atualizar medições</Text></TouchableOpacity>
  <TouchableOpacity onPress={()=>void Share.share({message:report})}><Text>Compartilhar diagnóstico</Text></TouchableOpacity>
  <Text selectable style={{fontFamily:'monospace',fontSize:12}}>{report}</Text>
 </ScrollView>;
}
