import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import * as WebBrowser from "expo-web-browser";
import { CodeChallengeMethod, ResponseType, exchangeCodeAsync, makeRedirectUri, useAuthRequest } from "expo-auth-session";
import { useEffect, useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import { useTSUKITheme } from "./theme";

WebBrowser.maybeCompleteAuthSession();
const DISCORD_DISCOVERY = { authorizationEndpoint:"https://discord.com/oauth2/authorize", tokenEndpoint:"https://discord.com/api/oauth2/token" };
const MAL_DISCOVERY = { authorizationEndpoint:"https://myanimelist.net/v1/oauth2/authorize", tokenEndpoint:"https://myanimelist.net/v1/oauth2/token" };
const REDIRECT = makeRedirectUri({ scheme:"tsuki", path:"oauth" });
const DISCORD_ID_KEY="tsuki.discord.clientId";
const MAL_ID_KEY="tsuki.mal.clientId";

export default function ConnectionsScreen(){
 const {theme}=useTSUKITheme();
 const [discordId,setDiscordId]=useState("");
 const [malId,setMalId]=useState("");
 const [discordConnected,setDiscordConnected]=useState(false);
 const [malConnected,setMalConnected]=useState(false);
 const [busy,setBusy]=useState("");
 useEffect(()=>{(async()=>{setDiscordId((await AsyncStorage.getItem(DISCORD_ID_KEY))||"");setMalId((await AsyncStorage.getItem(MAL_ID_KEY))||"");setDiscordConnected(!!(await SecureStore.getItemAsync("tsuki.discord.token")));setMalConnected(!!(await SecureStore.getItemAsync("tsuki.mal.token")))})()},[]);
 const [discordRequest,discordResponse,discordPrompt]=useAuthRequest({clientId:discordId,redirectUri:REDIRECT,responseType:ResponseType.Code,scopes:["identify"],usePKCE:true,codeChallengeMethod:CodeChallengeMethod.S256},DISCORD_DISCOVERY);
 const [malRequest,malResponse,malPrompt]=useAuthRequest({clientId:malId,redirectUri:REDIRECT,responseType:ResponseType.Code,scopes:[],usePKCE:true,codeChallengeMethod:CodeChallengeMethod.S256},MAL_DISCOVERY);

 useEffect(()=>{if(discordResponse?.type!=="success")return;const verifier=discordRequest?.codeVerifier;if(typeof verifier!=="string"||!verifier)return;let live=true;(async()=>{try{setBusy("discord");const token=await exchangeCodeAsync({clientId:discordId,code:discordResponse.params.code || "",redirectUri:REDIRECT,extraParams:{code_verifier:verifier}},DISCORD_DISCOVERY);const accessToken=token.accessToken;if(typeof accessToken!=="string"||!accessToken)throw new Error("Discord did not return an access token");await SecureStore.setItemAsync("tsuki.discord.token",accessToken);if(live)setDiscordConnected(true)}catch{Alert.alert("Discord sign-in failed","Check the Discord Client ID and redirect URI, then try again.")}finally{if(live)setBusy("")}})();return()=>{live=false}},[discordResponse]);
 useEffect(()=>{if(malResponse?.type!=="success")return;const verifier=malRequest?.codeVerifier;if(typeof verifier!=="string"||!verifier)return;let live=true;(async()=>{try{setBusy("mal");const token=await exchangeCodeAsync({clientId:malId,code:malResponse.params.code || "",redirectUri:REDIRECT,extraParams:{code_verifier:verifier}},MAL_DISCOVERY);const accessToken=token.accessToken;if(typeof accessToken!=="string"||!accessToken)throw new Error("MyAnimeList did not return an access token");await SecureStore.setItemAsync("tsuki.mal.token",accessToken);if(live)setMalConnected(true)}catch{Alert.alert("MyAnimeList sign-in failed","Check the MAL Client ID and redirect URI, then try again.")}finally{if(live)setBusy("")}})();return()=>{live=false}},[malResponse]);

 const saveIds=async()=>{await AsyncStorage.multiSet([[DISCORD_ID_KEY,discordId.trim()],[MAL_ID_KEY,malId.trim()]]);Alert.alert("Saved","OAuth Client IDs saved on this device.")};
 const disconnect=async(which:"discord"|"mal")=>{await SecureStore.deleteItemAsync("tsuki."+which+".token");which==="discord"?setDiscordConnected(false):setMalConnected(false)};
 return <View style={[s.root,{backgroundColor:theme.background}]}>
  <ScrollView contentContainerStyle={s.content}>
   <Pressable onPress={()=>router.back()} style={s.back}><Ionicons name="chevron-back" color={theme.accent} size={22}/><Text style={s.backText}>Profile</Text></Pressable>
   <Text style={[s.eyebrow,{color:theme.accent}]}>ACCOUNT LINKS</Text><Text style={s.title}>Connections</Text>
   <Text style={s.intro}>Connect your own accounts securely. TSUKI never needs your account password.</Text>
   <View style={s.card}>
    <View style={s.row}><Ionicons name="logo-discord" size={25} color="#C7B5FF"/><View style={s.flex}><Text style={s.name}>Discord</Text><Text style={s.desc}>Sign in with Discord to link your community profile.</Text></View><View style={[s.dot,{backgroundColor:discordConnected?"#79D7A5":"#807A91"}]}/></View>
    <Text style={s.label}>DISCORD APPLICATION CLIENT ID</Text>
    <TextInput value={discordId} onChangeText={setDiscordId} placeholder="Paste your Discord Client ID" placeholderTextColor="#817B90" style={s.input} autoCapitalize="none"/>
    <Pressable disabled={!discordId.trim()||busy==="discord"} onPress={()=>{AsyncStorage.setItem(DISCORD_ID_KEY,discordId.trim());discordPrompt()}} style={[s.button,{backgroundColor:theme.accent,opacity:!discordId.trim()||busy==="discord"?.5:1}]}><Text style={s.buttonText}>{busy==="discord"?"Connecting…":discordConnected?"Reconnect Discord":"Continue with Discord"}</Text></Pressable>
    {discordConnected?<Pressable onPress={()=>disconnect("discord")}><Text style={s.disconnect}>Disconnect Discord</Text></Pressable>:null}
   </View>
   <View style={s.card}>
    <View style={s.row}><Ionicons name="list-outline" size={25} color="#C7B5FF"/><View style={s.flex}><Text style={s.name}>MyAnimeList</Text><Text style={s.desc}>Authorise TSUKI to access your MAL account.</Text></View><View style={[s.dot,{backgroundColor:malConnected?"#79D7A5":"#807A91"}]}/></View>
    <Text style={s.label}>MYANIMELIST CLIENT ID</Text>
    <TextInput value={malId} onChangeText={setMalId} placeholder="Paste your MAL Client ID" placeholderTextColor="#817B90" style={s.input} autoCapitalize="none"/>
    <Pressable disabled={!malId.trim()||busy==="mal"} onPress={()=>{AsyncStorage.setItem(MAL_ID_KEY,malId.trim());malPrompt()}} style={[s.button,{backgroundColor:theme.accent,opacity:!malId.trim()||busy==="mal"?.5:1}]}><Text style={s.buttonText}>{busy==="mal"?"Connecting…":malConnected?"Reconnect MyAnimeList":"Continue with MyAnimeList"}</Text></Pressable>
    {malConnected?<Pressable onPress={()=>disconnect("mal")}><Text style={s.disconnect}>Disconnect MyAnimeList</Text></Pressable>:null}
   </View>
   <Pressable onPress={saveIds} style={s.save}><Text style={s.saveText}>Save Client IDs</Text></Pressable>
   <Text style={s.hint}>Setup note: create OAuth applications in Discord Developer Portal and MyAnimeList, then register this redirect URI in each app: {REDIRECT}. Client IDs are public identifiers; never paste a client secret here.</Text>
  </ScrollView>
 </View>
}
const s=StyleSheet.create({root:{flex:1},content:{padding:22,paddingTop:60,paddingBottom:100},back:{flexDirection:"row",alignItems:"center",gap:5,marginBottom:28},backText:{color:"#D8CDEA",fontSize:12},eyebrow:{fontSize:9,letterSpacing:2,fontWeight:"800"},title:{color:"#F7F3FF",fontSize:34,fontWeight:"800",marginTop:8},intro:{color:"#A09AAC",fontSize:12,lineHeight:18,marginTop:8,marginBottom:22},card:{padding:16,borderRadius:20,borderWidth:1,borderColor:"rgba(255,255,255,.12)",backgroundColor:"rgba(255,255,255,.045)",marginBottom:14},row:{flexDirection:"row",alignItems:"center",gap:12},flex:{flex:1},name:{color:"#F2EDFA",fontSize:14,fontWeight:"800"},desc:{color:"#A09AAC",fontSize:10,lineHeight:15,marginTop:4},dot:{width:8,height:8,borderRadius:4},label:{color:"#A99BC8",fontSize:8,letterSpacing:1.2,fontWeight:"800",marginTop:18,marginBottom:8},input:{height:45,borderRadius:12,paddingHorizontal:12,color:"#F4EFFB",fontSize:11,backgroundColor:"rgba(0,0,0,.2)",borderWidth:1,borderColor:"rgba(255,255,255,.1)"},button:{height:45,borderRadius:13,alignItems:"center",justifyContent:"center",marginTop:12},buttonText:{color:"#1A1426",fontSize:11,fontWeight:"800"},disconnect:{color:"#D99AA8",fontSize:10,textAlign:"center",marginTop:13},save:{borderRadius:13,borderWidth:1,borderColor:"rgba(255,255,255,.16)",padding:14,alignItems:"center"},saveText:{color:"#EAE2F6",fontSize:11,fontWeight:"700"},hint:{color:"#817A90",fontSize:9,lineHeight:15,marginTop:16}});
