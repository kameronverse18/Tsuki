import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { fetchAnimeById, animeTitle } from "../../anime";
import type { Anime } from "../../anime";
import { useTSUKITheme } from "../../theme";

export default function PlayerScreen(){
 const {id}=useLocalSearchParams<{id:string}>();
 const {theme}=useTSUKITheme();
 const [anime,setAnime]=useState<Anime|null>(null);
 const [loading,setLoading]=useState(true);
 useEffect(()=>{let live=true;fetchAnimeById(Number(id)).then(x=>{if(live)setAnime(x)}).catch(()=>{}).finally(()=>{if(live)setLoading(false)});return()=>{live=false}},[id]);
 return <View style={[s.root,{backgroundColor:theme.background}]}>
  <Pressable onPress={()=>router.back()} style={s.back}><Ionicons name="chevron-back" color="#F4EFFB" size={23}/><Text style={s.backText}>Back to anime</Text></Pressable>
  <View style={s.screen}><Ionicons name="play-circle-outline" color={theme.accent} size={58}/><Text style={s.title}>{loading?"Loading…":anime?animeTitle(anime):"Anime player"}</Text><Text style={s.body}>TSUKI player</Text><Text style={s.notice}>No authorised streaming provider is connected yet. This player will only load episodes from a provider that grants TSUKI playback access. AniList supplies catalogue information, not video streams.</Text><Pressable onPress={()=>router.push("/connections" as any)} style={[s.button,{backgroundColor:theme.accent}]}><Text style={s.buttonText}>Account connections</Text></Pressable></View>
 </View>
}
const s=StyleSheet.create({root:{flex:1,padding:22,paddingTop:58},back:{flexDirection:"row",alignItems:"center",gap:6},backText:{color:"#DCD4EA",fontSize:12},screen:{flex:1,alignItems:"center",justifyContent:"center",padding:22},title:{color:"#F7F3FF",fontSize:20,fontWeight:"800",textAlign:"center",marginTop:18},body:{color:"#CBB5F2",fontSize:12,fontWeight:"700",marginTop:7},notice:{color:"#A09AAC",fontSize:12,lineHeight:19,textAlign:"center",marginTop:18},button:{paddingHorizontal:20,paddingVertical:13,borderRadius:15,marginTop:22},buttonText:{color:"#191326",fontSize:11,fontWeight:"800"}});