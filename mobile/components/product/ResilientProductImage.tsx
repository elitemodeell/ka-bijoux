import { memo, useMemo } from "react";
import { useRecyclingState } from '@shopify/flash-list';
import { Platform, StyleSheet, View, type ImageStyle, type StyleProp, type ViewStyle } from "react-native";
import { Image } from "expo-image";
import * as Application from "expo-application";
import { reviewedProductThumbnail, safeNativeProductMedia, isPrivateNativePhoto } from "@/lib/product-media-policy";
import { traceFirst } from "@/lib/performance-trace";
import { useAuthStore } from "@/stores/authStore";
import { privateMediaEpoch, registerPrivateImagePurge } from '@/lib/private-catalog-cache';
registerPrivateImagePurge(() => { void Image.clearMemoryCache(); });

const imageOrigin = process.env.EXPO_PUBLIC_API_URL || (__DEV__ ? "http://127.0.0.1:3000" : "https://kabijoux.com.br");

type Props = {
  sources: Array<string | null | undefined>;
  style?: StyleProp<ImageStyle>;
  placeholderStyle?: StyleProp<ViewStyle>;
  contentFit?: "contain" | "cover";
  compact?: boolean;
  accessibilityLabel?: string;
  onImageDimensions?: (width: number, height: number) => void;
  performanceScope?: string;
};

function ProductImage({
  sources,
  style,
  placeholderStyle,
  contentFit = "contain",
  accessibilityLabel,
  onImageDimensions,
  performanceScope,
  compact=false,
}: Props) {
  const token = useAuthStore(state => state.token);
  const customerId = useAuthStore(state => state.customer?.id);
  const candidates = useMemo(
    () => [...new Set(sources.filter((source): source is string => safeNativeProductMedia(source))
      .map((source) => source.startsWith("/") ? `${imageOrigin.replace(/\/$/, "")}${source}` : source)
      .map(source=>{if(compact && /^\/api\/(?:app-store|mobile)\/adult-media\//.test(new URL(source).pathname)){const u=new URL(source);u.searchParams.set("w","256");return u.toString();}const owner=compact&&Platform.OS==='ios'?new URL(source).pathname.match(/\/products\/catalog\/products\/([^/]+)\//)?.[1]:null;return owner?reviewedProductThumbnail(owner,source,256)??source:source;}))],
    [sources.join("|"),compact],
  );
  const [candidateIndex, setCandidateIndex] = useRecyclingState(0,[candidates.join('|'),token,customerId]);

  const uri = candidates[candidateIndex];
  const privatePhoto = Boolean(uri && new URL(uri).origin === "https://kabijoux.com.br" && isPrivateNativePhoto(uri));

  return (
    <View style={[styles.frame, style as StyleProp<ViewStyle>]}>
      <View style={[StyleSheet.absoluteFill, styles.placeholder, placeholderStyle]} />
      {uri && (!privatePhoto || token) ? (
        <Image
          source={{ uri, ...(privatePhoto && token ? { cacheKey: `${customerId}:${privateMediaEpoch()}:${uri}`, headers: { Authorization: `Bearer ${token}`, "x-ka-reviewed-catalog": "reviewed-v1", ...(Platform.OS === "android" && Application.nativeBuildVersion ? { "x-ka-android-version-code": Application.nativeBuildVersion } : {}) } } : {}) }}
          style={StyleSheet.absoluteFill}
          contentFit={contentFit}
          cachePolicy={privatePhoto ? "memory" : "memory-disk"}
          transition={160}
          allowDownscaling
          enforceEarlyResizing
          recyclingKey={privatePhoto ? `${uri}:${customerId ?? "anonymous"}` : uri}
          onDisplay={() => {if(performanceScope)traceFirst(`${performanceScope}.first_product_image`);}}
          accessibilityLabel={accessibilityLabel}
          onLoad={(event) => {
            const { width, height } = event.source;
            if (width > 0 && height > 0) onImageDimensions?.(width, height);
          }}
          onError={() => {
            if (candidateIndex + 1 < candidates.length) {
              setCandidateIndex((current) => current + 1);
            }
          }}
        />
      ) : null}
    </View>
  );
}
export const ResilientProductImage=memo(ProductImage);

const styles = StyleSheet.create({
  frame: { overflow: "hidden", backgroundColor: "#fff7fa" },
  placeholder: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fff4f8",
    borderColor: "#fce7f3",
  },
  hidden: { opacity: 0 },
});
