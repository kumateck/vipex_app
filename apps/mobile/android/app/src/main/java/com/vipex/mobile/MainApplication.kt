package com.vipex.mobile

import android.app.Application
import android.app.NotificationChannel
import android.app.NotificationManager
import android.os.Build
import com.facebook.react.PackageList
import com.facebook.react.ReactApplication
import com.facebook.react.ReactHost
import com.facebook.react.ReactNativeApplicationEntryPoint.loadReactNative
import com.facebook.react.defaults.DefaultReactHost.getDefaultReactHost

class MainApplication : Application(), ReactApplication {

  override val reactHost: ReactHost by lazy {
    getDefaultReactHost(
      context = applicationContext,
      packageList = PackageList(this).packages.apply { add(MobileUpdatePackage()) },
    )
  }

  override fun onCreate() {
    super.onCreate()
    createNotificationChannels()
    loadReactNative(this)
  }

  /**
   * Channels for push notifications (ids match the server's FCM sender). High importance so
   * messages and calls pop up on screen; people can change each one in the system settings.
   */
  private fun createNotificationChannels() {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
    val manager = getSystemService(NotificationManager::class.java) ?: return
    manager.createNotificationChannel(
      NotificationChannel("messages", "Messages", NotificationManager.IMPORTANCE_HIGH).apply {
        description = "Mentions and new messages in chats"
      },
    )
    manager.createNotificationChannel(
      NotificationChannel("calls", "Calls", NotificationManager.IMPORTANCE_HIGH).apply {
        description = "Incoming calls"
      },
    )
  }
}
