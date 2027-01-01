package com.codo.codo

import android.content.res.Configuration
import android.os.Build
import android.view.View
import android.view.WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
import android.view.inspector.WindowInspector
import androidx.annotation.RequiresApi

/**
 * Gives the status bar icons of every open window the color that is readable in light or dark mode.
 *
 * Each modal is an Android window of its own. React Native copies the icon color of the app into it
 * only when it opens, and expo-status-bar later changes only the window of the app. So without this,
 * a modal that is open during a switch keeps the icons of the old mode. The rule is the same as for
 * `<StatusBar style="auto" />` in app/_layout.tsx.
 */
internal fun matchStatusBarIconsToColorScheme(configuration: Configuration) {
  // Phones got the switch for dark mode in Android 10, the first version with WindowInspector.
  if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
    return
  }

  val nightMode = configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK
  val areIconsDark = nightMode != Configuration.UI_MODE_NIGHT_YES

  WindowInspector.getGlobalWindowViews().forEach { windowView ->
    setStatusBarIconsDark(windowView, areIconsDark)
  }
}

private fun setStatusBarIconsDark(windowView: View, areIconsDark: Boolean) {
  // Android 11 replaced the flag on the view. React Native makes the same distinction for modals.
  if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R) {
    setStatusBarIconsDarkOnAndroid10(windowView, areIconsDark)
    return
  }

  setStatusBarIconsDarkSinceAndroid11(windowView, areIconsDark)
}

@Suppress("DEPRECATION")
private fun setStatusBarIconsDarkOnAndroid10(windowView: View, areIconsDark: Boolean) {
  val otherFlags =
      windowView.systemUiVisibility and View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR.inv()
  val darkIconsFlag = if (areIconsDark) View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR else 0

  windowView.systemUiVisibility = otherFlags or darkIconsFlag
}

@RequiresApi(Build.VERSION_CODES.R)
private fun setStatusBarIconsDarkSinceAndroid11(windowView: View, areIconsDark: Boolean) {
  val appearance = if (areIconsDark) APPEARANCE_LIGHT_STATUS_BARS else 0

  windowView.windowInsetsController?.setSystemBarsAppearance(
      appearance, APPEARANCE_LIGHT_STATUS_BARS)
}
