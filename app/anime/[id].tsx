import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useState } from "react";
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { fetchAnimeById, animeTitle, type Anime } from "../anime";
import { useTSUKITheme } from "../theme";

const LIST_KEY = "tsuki.watchlist.v1";
export default function AnimeDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { theme } = useTSUKITheme();
  const [anime, setAnime] = useState<Anime | null>(null);
  const [loading, setLoading] = useState(true);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const result = await fetchAnimeById(Number(id));
        const list = JSON.parse((await AsyncStorage.getItem(LIST_KEY)) || "[]") as number[];
        if (active) { setAnime(result); setSaved(list.includes(Number(id))); }
      } catch { if (active) setError(true); }
      finally { if (active) setLoading(false); }
    };
    if (id) load();
    return () => { active = false; };
  }, [id]);

  const toggleSaved = async () => {
    const list = JSON.parse((await AsyncStorage.getItem(LIST_KEY)) || "[]") as number[];
    const next = saved ? list.filter(x => x !== Number(id)) : [...new Set([...list, Number(id)])];
    await AsyncStorage.setItem(LIST_KEY, JSON.stringify(next));
    setSaved(!saved);
  };

  if (loading) return <View style={[s.center, { backgroundColor: theme.background }]}><ActivityIndicator color={theme.accent}/><Text style={s.muted}>Loading anime details...</Text></View>;
  if (error || !anime) return <View style={[s.center, { backgroundColor: theme.background }]}><Text style={s.heading}>Couldn't load this title.</Text><Pressable onPress={() => router.back()}><Text style={{color:theme.accent}}>Go back</Text></Pressable></View>;

  return <View style={[s.root, { backgroundColor: theme.background }]}>
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{paddingBottom:50}}>
      <View style={s.banner}>
        {anime.bannerImage ? <Image source={{uri:anime.bannerImage}} style={StyleSheet.absoluteFillObject} resizeMode="cover"/> : <LinearGradient colors={["#59467E","#252039","#10111D"]} style={StyleSheet.absoluteFillObject}/>}
        <LinearGradient colors={["rgba(8,8,16,.35)","rgba(8,8,16,.96)"]} style={StyleSheet.absoluteFillObject}/>
        <Pressable onPress={()=>router.back()} style={s.back}><Ionicons name="chevron-back" size={23} color="#FFFFFF"/></Pressable>
      </View>
      <View style={s.body}>
        <View style={s.titleRow}>
          <Image source={{uri:anime.coverImage.extraLarge || anime.coverImage.large}} style={s.poster}/>
          <View style={s.titleInfo}><Text style={s.title}>{animeTitle(anime)}</Text><Text style={s.native}>{anime.title.native || anime.title.romaji}</Text><Text style={s.score}>★ {anime.averageScore ? (anime.averageScore/10).toFixed(1) : "—"}  ·  {anime.seasonYear || "Anime"}</Text><Text style={s.episodes}>{anime.episodes ? anime.episodes+" episodes" : "Episode count unknown"}</Text></View>
        </View>
        <View style={s.actions}>
          <Pressable onPress={()=>router.push({pathname:"/player/[id]",params:{id:String(anime.id)}})} style={[s.watch,{backgroundColor:theme.accent}]}><Ionicons name="play" color="#191326" size={17}/><Text style={s.watchText}>Watch</Text></Pressable>
          <Pressable onPress={toggleSaved} style={s.save}><Ionicons name={saved?"bookmark":"bookmark-outline"} color={theme.accent} size={18}/><Text style={s.saveText}>{saved?"Saved":"Watchlist"}</Text></Pressable>
        </View>
        <Text style={s.section}>Synopsis</Text>
        <Text style={s.description}>{(anime.description || "No synopsis is available yet.").replace(/<[^>]*>/g,"").replace(/&nbsp;/g," ")}</Text>
        <Text style={s.section}>Genres</Text>
        <View style={s.genres}>{anime.genres.map(g=><View key={g} style={s.genre}><Text style={s.genreText}>{g}</Text></View>)}</View>
        <Text style={s.credit}>ANIME METADATA PROVIDED BY ANILIST</Text>
      </View>
    </ScrollView>
  </View>;
}
const s=StyleSheet.create({
 root:{flex:1},center:{flex:1,alignItems:"center",justifyContent:"center",gap:12},muted:{color:"#A09AAC",fontSize:12},
 banner:{height:245,overflow:"hidden"},back:{position:"absolute",top:55,left:20,width:42,height:42,borderRadius:15,backgroundColor:"rgba(0,0,0,.45)",alignItems:"center",justifyContent:"center"},
 body:{paddingHorizontal:22,marginTop:-40},titleRow:{flexDirection:"row",gap:16,alignItems:"flex-end"},poster:{width:112,height:158,borderRadius:14,backgroundColor:"#28213D",borderWidth:1,borderColor:"rgba(255,255,255,.2)"},titleInfo:{flex:1,paddingBottom:5},title:{color:"#F7F3FF",fontSize:20,lineHeight:25,fontWeight:"800"},native:{color:"#A7A0B6",fontSize:10,marginTop:6},score:{color:"#E8D39C",fontSize:11,fontWeight:"700",marginTop:12},episodes:{color:"#A09AAC",fontSize:10,marginTop:5},
 actions:{flexDirection:"row",gap:10,marginTop:22},watch:{flex:1,height:48,borderRadius:15,flexDirection:"row",alignItems:"center",justifyContent:"center",gap:8},watchText:{color:"#191326",fontSize:12,fontWeight:"800"},save:{flex:1,height:48,borderRadius:15,borderWidth:1,borderColor:"rgba(255,255,255,.16)",flexDirection:"row",alignItems:"center",justifyContent:"center",gap:8},saveText:{color:"#E9E1F5",fontSize:11,fontWeight:"700"},
 section:{color:"#F4EFFB",fontSize:16,fontWeight:"800",marginTop:27,marginBottom:10},description:{color:"#B0AABD",fontSize:12,lineHeight:20},genres:{flexDirection:"row",flexWrap:"wrap",gap:8},genre:{paddingHorizontal:12,paddingVertical:8,borderRadius:15,backgroundColor:"rgba(255,255,255,.07)"},genreText:{color:"#D9CBEF",fontSize:10},credit:{color:"#70697E",fontSize:8,letterSpacing:1.2,marginTop:30}
});