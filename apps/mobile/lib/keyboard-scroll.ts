import { useCallback, useEffect, useState, type RefObject } from "react";
import { findNodeHandle, Keyboard, Platform, ScrollView, TextInput } from "react-native";

/** Rola o ScrollView até o TextInput focado ficar acima do teclado. */
export function scrollFocusedInputIntoView(
  scrollRef: RefObject<ScrollView | null>,
  extraOffset = 28
) {
  if (Platform.OS === "web" || !scrollRef.current) return;

  requestAnimationFrame(() => {
    const focused = TextInput.State.currentlyFocusedInput?.();
    if (!focused) return;

    const handle = findNodeHandle(focused as unknown as Parameters<typeof findNodeHandle>[0]);
    if (!handle) return;

    const responder = scrollRef.current?.getScrollResponder?.();
    responder?.scrollResponderScrollNativeHandleToKeyboard?.(handle, extraOffset, true);
  });
}

/**
 * Padding extra no fim do scroll (Android edge-to-edge) + auto-scroll ao abrir teclado.
 */
export function useKeyboardAwareScroll(scrollRef: RefObject<ScrollView | null>) {
  const [keyboardPad, setKeyboardPad] = useState(0);

  const scrollToFocused = useCallback(() => {
    const delay = Platform.OS === "android" ? 80 : 0;
    setTimeout(() => scrollFocusedInputIntoView(scrollRef), delay);
  }, [scrollRef]);

  useEffect(() => {
    if (Platform.OS === "web") return;

    const showEvent = Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent = Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";

    const showSub = Keyboard.addListener(showEvent, (e) => {
      if (Platform.OS === "android") {
        setKeyboardPad(e.endCoordinates.height);
      }
      scrollToFocused();
    });
    const hideSub = Keyboard.addListener(hideEvent, () => {
      if (Platform.OS === "android") setKeyboardPad(0);
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [scrollToFocused]);

  return { keyboardPad, scrollToFocused };
}
