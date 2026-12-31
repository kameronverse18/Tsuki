import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useTSUKITheme } from "../theme";

const genres = ["All", "Action", "Adventure", "Comedy", "Drama", "Fantasy", "Romance", "Sci-Fi"];
export default function ExploreScreen() {
  const { theme } = useTSUKITheme();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState("All");
  return <View style={[s.root, { backgroundColor: theme.background }]}>
    <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
      <Text style={s.brand}>☾  TSUKI</Text>
      <Text style={s.title}>Explore</Text>
      <Text style={s.sub}>Find a world that feels like yours.</Text>
      <View style={s.search}><Ionicons name="search" color="#A99BC8" size={18}/><TextInput value={query} onChangeText={setQuery} placeholder="Search anime..." placeholderTextColor="#817B90" style={s.input}/><Ionicons name="options-outline" color="#CDB9F3" size={19}/></View>
      <Text style={s.label}>BROWSE GENRES</Text>
      <View style={s.chips}>{genres.map(g=><Text key={g} onPress={()=>setActive(g)} style={[s.chip,active===g&&s.selected]}>{g}</Text>)}</View>
      <View style={s.empty}><Ionicons name="planet-outline" color="#BCA7E6" size={34}/><Text style={s.emptyTitle}>Your discovery starts here</Text><Text style={s.emptyText}>Anime catalogue and live metadata will appear here once the official data source is connected.</Text></View>
    </ScrollView>
  </View>;
}
const s=StyleSheet.create({root:{flex:1,backgroundColor:"#090A12"},content:{padding:23,paddingTop:65,paddingBottom:120},brand:{color:"#D8C5FF",fontSize:13,letterSpacing:3,fontWeight:"800"},title:{color:"#F7F3FF",fontSize:36,fontWeight:"700",marginTop:35},sub:{color:"#9691A4",fontSize:13,marginTop:7},search:{height:53,borderRadius:16,borderWidth:1,borderColor:"rgba(255,255,255,.13)",backgroundColor:"rgba(255,255,255,.05)",flexDirection:"row",alignItems:"center",paddingHorizontal:14,gap:10,marginTop:25},input:{flex:1,color:"#F4F0FA",fontSize:13},label:{color:"#A99BC8",fontSize:9,letterSpacing:2,fontWeight:"700",marginTop:30,marginBottom:13},chips:{flexDirection:"row",flexWrap:"wrap",gap:9},chip:{color:"#AAA4B8",fontSize:11,paddingHorizontal:14,paddingVertical:9,borderRadius:18,backgroundColor:"rgba(255,255,255,.055)",overflow:"hidden"},selected:{color:"#21182F",backgroundColor:"#DCCAFF"},empty:{marginTop:48,alignItems:"center",padding:27,borderRadius:22,borderWidth:1,borderColor:"rgba(255,255,255,.1)",backgroundColor:"rgba(255,255,255,.035)"},emptyTitle:{color:"#EEE8F8",fontSize:16,fontWeight:"700",marginTop:15},emptyText:{color:"#918B9F",fontSize:11,lineHeight:18,textAlign:"center",marginTop:8}});
