import { LinearGradient } from "expo-linear-gradient";
import { useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { ScrollView, StyleSheet, Text, View, Pressable, TextInput } from "react-native";

const shows = [
  { title: "Solo Leveling", genre: "ACTION  •  FANTASY", tint: "#38264f" },
  { title: "Frieren", genre: "ADVENTURE  •  DRAMA", tint: "#24414b" },
  { title: "Jujutsu Kaisen", genre: "ACTION  •  SUPERNATURAL", tint: "#48283f" }
];
const trending = [
  { title: "Dandadan", info: "Season 2  •  12 episodes", tint: "#493047" },
  { title: "Blue Lock", info: "Season 2  •  14 episodes", tint: "#1c3c54" },
  { title: "The Apothecary Diaries", info: "Season 2  •  24 episodes", tint: "#4a3b29" }
];

export default function HomeScreen() {
  const [slide, setSlide] = useState(0);
  const [tab, setTab] = useState("Home");
  const [query, setQuery] = useState("");
  const show = shows[slide];
  return <View style={s.root}>
    <SafeAreaView style={s.safe}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.content}>
        <View style={s.header}>
          <View style={s.brand}><View style={s.moon}><Text style={s.moonText}>☾</Text></View><View><Text style={s.logo}>TSUKI</Text><Text style={s.tagline}>YOUR ANIME UNIVERSE</Text></View></View>
          <Pressable style={s.avatar}><Ionicons name="person" size={19} color="#d9d8ec"/></Pressable>
        </View>
        <View style={s.search}><Ionicons name="search" size={18} color="#85849d"/><TextInput value={query} onChangeText={setQuery} placeholder="Search anime, genres, studios..." placeholderTextColor="#77768d" style={s.searchInput}/><Ionicons name="options-outline" size={19} color="#aaa8c0"/></View>
        <View style={s.heading}><View><Text style={s.eyebrow}>CURATED FOR YOU</Text><Text style={s.title}>Tonight's spotlight</Text></View><Text style={s.discover}>✦ DISCOVER</Text></View>
        <View style={[s.hero,{backgroundColor:show.tint}]}>
          <LinearGradient colors={["#0a0a13","rgba(10,10,19,0.72)","rgba(10,10,19,0.1)"]} start={{x:0,y:0.5}} end={{x:1,y:0.5}} style={StyleSheet.absoluteFill}/>
          <View style={s.orb}/><View style={s.heroText}><Text style={s.pill}>✧  FEATURED SERIES</Text><Text style={s.heroTitle}>{show.title}</Text><Text style={s.meta}>{show.genre}</Text><Text style={s.copy}>Find your next world to get lost in.</Text><Pressable style={s.cta}><Ionicons name="play" size={13} color="#171323"/><Text style={s.ctaText}>Explore anime</Text></Pressable></View>
          <View style={s.dots}>{shows.map((item,i)=><Pressable key={item.title} onPress={()=>setSlide(i)} style={[s.dot,i===slide&&s.dotActive]}/>)}</View>
          <Text style={s.ep}>FEATURED</Text>
        </View>
        <View style={s.heading}><View><Text style={s.eyebrow}>THE COMMUNITY'S PICKS</Text><Text style={s.title}>Trending now</Text></View><Text style={s.see}>See all  →</Text></View>
        {trending.map((item,i)=><Pressable key={item.title} style={s.row}><View style={[s.poster,{backgroundColor:item.tint}]}><Text style={s.posterMoon}>☾</Text><Text style={s.number}>0{i+1}</Text></View><View style={s.info}><Text style={s.animeTitle}>{item.title}</Text><Text style={s.detail}>{item.info}</Text><Text style={s.popular}>POPULAR</Text></View><Ionicons name="chevron-forward" size={18} color="#77768d"/></Pressable>)}
        <View style={{height:90}}/>
      </ScrollView>
      <View style={s.nav}>{[["Home","home"],["Explore","compass-outline"],["Schedule","calendar-outline"],["Watchlist","bookmark-outline"],["Profile","person-outline"]].map(([name,icon])=><Pressable key={name} onPress={()=>setTab(name)} style={s.navItem}><Ionicons name={icon as any} size={20} color={tab===name?"#d9c3ff":"#77768d"}/><Text style={[s.navLabel,tab===name&&s.active]}>{name}</Text>{tab===name&&<View style={s.indicator}/>}</Pressable>)}</View>
    </SafeAreaView>
  </View>;
}
const s=StyleSheet.create({
 root:{flex:1,backgroundColor:"#080912"},safe:{flex:1},content:{paddingHorizontal:20,paddingTop:8},header:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",marginBottom:22},brand:{flexDirection:"row",alignItems:"center",gap:10},moon:{width:39,height:39,borderRadius:14,backgroundColor:"rgba(176,139,255,.13)",borderWidth:1,borderColor:"rgba(205,180,255,.28)",alignItems:"center",justifyContent:"center"},moonText:{fontSize:29,color:"#d9c3ff"},logo:{fontSize:19,fontWeight:"900",letterSpacing:3,color:"#f5f2ff"},tagline:{fontSize:8,letterSpacing:1.7,color:"#85839d"},avatar:{width:39,height:39,borderRadius:14,backgroundColor:"#171725",borderWidth:1,borderColor:"#333044",alignItems:"center",justifyContent:"center"},
 search:{height:48,borderRadius:16,backgroundColor:"rgba(255,255,255,.055)",borderWidth:1,borderColor:"rgba(255,255,255,.09)",flexDirection:"row",alignItems:"center",paddingHorizontal:14,gap:10,marginBottom:28},searchInput:{flex:1,color:"#f5f2ff",fontSize:12},heading:{flexDirection:"row",alignItems:"flex-end",justifyContent:"space-between",marginBottom:13},eyebrow:{fontSize:9,letterSpacing:2,color:"#9b83c7",fontWeight:"700",marginBottom:5},title:{fontSize:21,fontWeight:"800",color:"#f5f2ff"},discover:{fontSize:8,letterSpacing:1,color:"#aaa0c3",marginBottom:4},
 hero:{height:224,borderRadius:23,overflow:"hidden",marginBottom:30,borderWidth:1,borderColor:"rgba(255,255,255,.13)",justifyContent:"center"},orb:{position:"absolute",width:190,height:190,borderRadius:95,right:-26,top:16,backgroundColor:"rgba(193,148,255,.16)",borderWidth:1,borderColor:"rgba(225,202,255,.14)"},heroText:{paddingHorizontal:19,width:"80%"},pill:{alignSelf:"flex-start",fontSize:8,letterSpacing:1,color:"#e0d3ff",backgroundColor:"rgba(255,255,255,.12)",padding:7,borderRadius:12,overflow:"hidden"},heroTitle:{fontSize:27,fontWeight:"900",color:"#fff",marginTop:13},meta:{fontSize:8,color:"#c6b7e3",letterSpacing:1.2,marginTop:5,fontWeight:"700"},copy:{fontSize:11,color:"#c2bfd0",marginTop:9},cta:{marginTop:14,alignSelf:"flex-start",backgroundColor:"#d9c3ff",borderRadius:11,paddingHorizontal:13,paddingVertical:9,flexDirection:"row",alignItems:"center",gap:7},ctaText:{fontSize:10,fontWeight:"800",color:"#171323"},dots:{position:"absolute",bottom:15,left:19,flexDirection:"row",gap:5},dot:{width:5,height:5,borderRadius:3,backgroundColor:"rgba(255,255,255,.35)"},dotActive:{width:17,backgroundColor:"#d9c3ff"},ep:{position:"absolute",right:13,bottom:13,fontSize:8,color:"#eee8ff",backgroundColor:"rgba(8,9,18,.5)",padding:7,borderRadius:8,overflow:"hidden"},
 see:{fontSize:10,color:"#bda5ee",marginBottom:4},row:{flexDirection:"row",alignItems:"center",gap:13,paddingVertical:10,borderBottomWidth:1,borderBottomColor:"rgba(255,255,255,.055)"},poster:{width:59,height:72,borderRadius:12,alignItems:"center",justifyContent:"center",overflow:"hidden",borderWidth:1,borderColor:"rgba(255,255,255,.13)"},posterMoon:{fontSize:34,color:"rgba(255,255,255,.78)"},number:{position:"absolute",bottom:4,right:6,fontSize:8,color:"#bbb"},info:{flex:1},animeTitle:{fontSize:13,color:"#f1effa",fontWeight:"800"},detail:{fontSize:10,color:"#88869d",marginTop:5},popular:{alignSelf:"flex-start",marginTop:7,paddingHorizontal:7,paddingVertical:3,borderRadius:5,backgroundColor:"rgba(166,132,225,.12)",fontSize:7,color:"#bda5ee",letterSpacing:1,fontWeight:"800"},
 nav:{position:"absolute",bottom:7,left:14,right:14,height:64,borderRadius:20,backgroundColor:"rgba(29,28,44,.97)",borderWidth:1,borderColor:"rgba(255,255,255,.12)",flexDirection:"row",alignItems:"center",justifyContent:"space-around"},navItem:{flex:1,alignItems:"center",justifyContent:"center",gap:4,height:"100%"},navLabel:{fontSize:8,color:"#77768d",fontWeight:"600"},active:{color:"#d9c3ff"},indicator:{position:"absolute",top:0,width:19,height:2,borderRadius:2,backgroundColor:"#c9a9ff"}
});