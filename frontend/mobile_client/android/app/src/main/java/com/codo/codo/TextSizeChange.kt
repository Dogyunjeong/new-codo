package com.codo.codo

import android.content.Context
import com.facebook.react.bridge.ReactContext
import com.facebook.react.modules.deviceinfo.DeviceInfoModule
import com.facebook.react.uimanager.DisplayMetricsHolder

/**
 * Makes React Native use the text size of the phone after someone changed it while the app is open.
 *
 * React Native reads the size only once, when the app starts. It tells JavaScript about a new size
 * only when the app comes back to the front, which does not happen when someone changes the size in
 * the quick settings or in split screen. JavaScript has to hear about it last, because it answers
 * by laying out all text again.
 */
internal fun applyNewTextSize(context: Context, reactContext: ReactContext?) {
  DisplayMetricsHolder.initDisplayMetrics(context.applicationContext)
  // Compares the text size with the last one, and sends it to JavaScript when it is different.
  reactContext?.getNativeModule(DeviceInfoModule::class.java)?.onHostResume()
}
