import { useContext } from "react";
import { Platform, useWindowDimensions } from "react-native";
import { SafeAreaFrameContext } from "react-native-safe-area-context";

export const MODAL_SUPPORTED_ORIENTATIONS = [
  "portrait",
  "portrait-upside-down",
  "landscape",
  "landscape-left",
  "landscape-right",
] as const;

export function useIPadLayout() {
  const windowDims = useWindowDimensions();
  const frame = useContext(SafeAreaFrameContext);
  const width = frame && frame.width > 0 ? frame.width : windowDims.width;
  const height = frame && frame.height > 0 ? frame.height : windowDims.height;
  const isPad =
    Platform.OS === "ios" && Boolean((Platform as { isPad?: boolean }).isPad);
  const isLandscape = width > height;
  const isWideLandscape =
    isLandscape && (isPad || (Platform.OS !== "ios" && width >= 900));
  const requiresRotate = isPad && !isLandscape;

  return {
    isPad,
    isLandscape,
    isWideLandscape,
    requiresRotate,
    width,
    height,
  };
}
