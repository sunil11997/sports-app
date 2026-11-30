/**
 * Lightweight tactile haptic feedback utility for iOS/Android PWAs & Capacitor WebViews.
 * Gracefully no-ops on unsupported desktop/iOS Safari environments.
 */
export type HapticStyle = 'light' | 'medium' | 'success' | 'warning';

const VIBRATION_PATTERNS: Record<HapticStyle, number | number[]> = {
  light: 8,
  medium: 16,
  success: [10, 30, 12],
  warning: [18, 40, 18],
};

export function triggerHaptic(style: HapticStyle = 'light'): void {
  if (typeof window === 'undefined') return;
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(VIBRATION_PATTERNS[style]);
    }
  } catch {
    // Ignore environments where vibration is blocked or unsupported
  }
}
