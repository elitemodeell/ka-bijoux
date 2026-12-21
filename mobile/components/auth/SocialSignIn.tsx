import { useRef, useState } from "react";
import { Alert, Platform, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import * as AppleAuthentication from "expo-apple-authentication";
import { useRouter } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { signInWithGoogle, googleAuthErrorMessage } from "@/services/googleAuth";
import { signInWithApple, appleAuthErrorMessage } from "@/services/appleAuth";
import { GOOGLE_AUTH_CONFIG, APPLE_AUTH_CONFIG } from "@/constants/authProviders";
import { authReturnPath } from "@/lib/auth-return";
import { finishCommerceLogin } from "@/lib/finish-commerce-login";

export function SocialSignIn({ returnTo }: { returnTo?: string }) {
  const router = useRouter(), locked = useRef(false);
  const [busy, setBusy] = useState(false);
  async function login(provider: "google" | "apple") {
    if (locked.current) return;
    if (provider === "google" && !GOOGLE_AUTH_CONFIG.enabled) { Alert.alert("Google indisponível", "Use e-mail e senha ou tente novamente em instantes."); return; }
    locked.current = true; setBusy(true);
    try {
      const result = await (provider === "google" ? signInWithGoogle() : signInWithApple());
      if (result.status !== "authenticated") return;
      if (await finishCommerceLogin(router, returnTo)) return;
      if (authReturnPath(returnTo) === "/acesso-18") router.dismissTo("/acesso-18");
      else router.replace(authReturnPath(returnTo));
    } catch (e) { Alert.alert("Não foi possível entrar", provider === "google" ? googleAuthErrorMessage(e) : appleAuthErrorMessage(e)); }
    finally { locked.current = false; setBusy(false); }
  }
  return <View style={styles.root}>
    {Platform.OS === "ios" && APPLE_AUTH_CONFIG.visible && APPLE_AUTH_CONFIG.enabled && <View pointerEvents={busy ? "none" : "auto"}><AppleAuthentication.AppleAuthenticationButton buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE} buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK} cornerRadius={10} style={styles.button} onPress={() => void login("apple")} /></View>}
    {GOOGLE_AUTH_CONFIG.visible && <TouchableOpacity disabled={busy} accessibilityRole="button" accessibilityLabel="Continuar com Google" style={styles.google} onPress={() => void login("google")}><Ionicons name="logo-google" size={22} color="#4285F4" /><Text style={styles.label}>Continuar com Google</Text></TouchableOpacity>}
  </View>;
}
const styles = StyleSheet.create({root:{gap:12,marginVertical:12},button:{width:"100%",height:52},google:{height:52,borderRadius:12,borderWidth:1,borderColor:"#ecd7df",backgroundColor:"#fff",flexDirection:"row",gap:12,alignItems:"center",justifyContent:"center"},label:{fontSize:15,fontWeight:"700",color:"#621128"}});
