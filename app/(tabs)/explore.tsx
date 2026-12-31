import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useTSUKITheme } from "../theme";
import { fetchAnime, type Anime } from "../anime";
import { AnimeCard } from "../components/AnimeCard";

const genres = ["All", "Action", "Adventure", "Comedy", "Drama", "Fantasy", "Romance", "Sci-Fi", "Slice of Life", "Mystery"];
export default function ExploreScreen() {
  const { theme } = useTSUKITheme();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState("All");
  const [items, setItems] = useState<Anime[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let live = true;
    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const data = await fetchAnime({ sort: query.trim() ? "SEARCH_MATCH" : "TRENDING_DESC", search: query.trim() || undefined, genre: active === "All" ? undefined : active, perPage: 30 });
        if (live) { setItems(data); setError(false); }
      } catch { if (live) setError(true); }
      finally { if (live) setLoading(false); }
    }, query.trim() ? 350 : 0);
    return () => { live = false; clearTimeout(timer); };
  }, [query, active]);

  return <View style={[s.root, { backgroundColor: theme.background }]}>
    <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
      <Text style={[s.brand, { color: theme.accent }]}>☾  TSUKI</Text>
      <Text style={s.title}>Explore</Text>
      <Text style={s.sub}>Find a world that feels like yours.</Text>
      <View style={s.search}><Ionicons name="search" color="#A99BC8" size={18}/><TextInput value={query} onChangeText={setQuery} placeholder="Search anime titles..." placeholderTextColor="#817B90" style={s.input}/>{query ? <Ionicons name="close-circle" color="#A99BC8" size={18} onPress={() => setQuery("")}/> : null}</View>
      <Text style={s.label}>BROWSE GENRES</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chips}>{genres.map(g=><Text key={g} onPress={()=>setActive(g)} style={[s.chip,active===g&&{ color: "#21182F", backgroundColor: theme.accent }]}>{g}</Text>)}</ScrollView>
      <View style={s.resultHeader}><Text style={s.resultTitle}>{query ? "Search results" : active === "All" ? "Trending anime" : active + " anime"}</Text><Text style={s.count}>{items.length ? items.length + " TITLES" : ""}</Text></View>
      {loading ? <View style={s.loading}><ActivityIndicator color={theme.accent}/><Text style={s.loadingText}>Loading anime catalogue...</Text></View> : null}
      {error ? <View style={s.empty}><Ionicons name="cloud-offline-outline" color={theme.accent} size={30}/><Text style={s.emptyTitle}>Catalogue unavailable</Text><Text style={s.emptyText}>AniList couldn't be reached. Check your connection and try again.</Text></View> : null}
      {!loading && !error && items.length ? <View style={s.grid}>{items.map(item=><AnimeCard key={item.id} anime={item} compact />)}</View> : null}
      {!loading && !error && !items.length ? <View style={s.empty}><Ionicons name="search-outline" color={theme.accent} size={30}/><Text style={s.emptyTitle}>No anime found</Text><Text style={s.emptyText}>Try another title or genre.</Text></View> : null}
      <Text style={s.credit}>CATALOGUE DATA BY ANILIST</Text>
    </ScrollView>
  </View>;
}
const s=StyleSheet.create({
  root:{flex:1},content:{padding:23,paddingTop:65,paddingBottom:120},brand:{fontSize:13,letterSpacing:3,fontWeight:"800"},
  title:{color:"#F7F3FF",fontSize:36,fontWeight:"700",marginTop:35},sub:{color:"#9691A4",fontSize:13,marginTop:7},
  search:{height:53,borderRadius:16,borderWidth:1,borderColor:"rgba(255,255,255,.13)",backgroundColor:"rgba(255,255,255,.05)",flexDirection:"row",alignItems:"center",paddingHorizontal:14,gap:10,marginTop:25},
  input:{flex:1,color:"#F4F0FA",fontSize:13},label:{color:"#A99BC8",fontSize:9,letterSpacing:2,fontWeight:"700",marginTop:28,marginBottom:13},
  chips:{flexDirection:"row",gap:9,paddingRight:10},chip:{color:"#AAA4B8",fontSize:10,paddingHorizontal:13,paddingVertical:9,borderRadius:18,backgroundColor:"rgba(255,255,255,.055)",overflow:"hidden"},
  resultHeader:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",marginTop:29,marginBottom:15},resultTitle:{color:"#F1EDF9",fontSize:16,fontWeight:"700"},count:{color:"#8D899B",fontSize:8,letterSpacing:1},
  grid:{flexDirection:"row",flexWrap:"wrap",justifyContent:"space-between",rowGap:20},loading:{alignItems:"center",padding:30,gap:10},loadingText:{color:"#A09AAC",fontSize:10},
  empty:{marginTop:24,alignItems:"center",padding:27,borderRadius:22,borderWidth:1,borderColor:"rgba(255,255,255,.1)",backgroundColor:"rgba(255,255,255,.035)"},
  emptyTitle:{color:"#EEE8F8",fontSize:16,fontWeight:"700",marginTop:15},emptyText:{color:"#918B9F",fontSize:11,lineHeight:18,textAlign:"center",marginTop:8},
  credit:{color:"#6F687F",textAlign:"center",fontSize:8,letterSpacing:1.4,marginTop:28}
});