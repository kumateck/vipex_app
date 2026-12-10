package com.vipex.mobile

import android.app.DownloadManager
import android.content.Context
import android.net.Uri
import android.os.Environment
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

/**
 * Saves a picture from the chat to the phone's Pictures/VIPEX folder with the system download
 * manager, which shows its own progress and "download complete" notification.
 */
class MediaSaverModule(private val context: ReactApplicationContext) :
    ReactContextBaseJavaModule(context) {

  override fun getName() = NAME

  @ReactMethod
  fun saveToPictures(url: String, fileName: String, mimeType: String?, promise: Promise) {
    val uri = Uri.parse(url)
    if (uri.scheme != "https" && uri.scheme != "http") {
      promise.reject("E_URL", "Only web addresses can be saved.")
      return
    }
    try {
      val request =
          DownloadManager.Request(uri)
              .setTitle(fileName)
              .setDescription("Saving to Pictures/VIPEX")
              .setNotificationVisibility(
                  DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
              .setDestinationInExternalPublicDir(
                  Environment.DIRECTORY_PICTURES, "$FOLDER/$fileName")
      if (!mimeType.isNullOrBlank()) request.setMimeType(mimeType)
      val manager = context.getSystemService(Context.DOWNLOAD_SERVICE) as DownloadManager
      promise.resolve(manager.enqueue(request).toDouble())
    } catch (error: Exception) {
      promise.reject("E_SAVE", error.message ?: "Could not save the picture.", error)
    }
  }

  companion object {
    const val NAME = "VipexMediaSaver"
    private const val FOLDER = "VIPEX"
  }
}
