package com.vipex.mobile

import android.app.Activity
import android.content.Intent
import android.provider.OpenableColumns
import android.util.Base64
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.BaseActivityEventListener
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import java.io.ByteArrayOutputStream

class TicketAttachmentPickerModule(private val context: ReactApplicationContext) :
    ReactContextBaseJavaModule(context) {
  private var pending: Promise? = null

  init {
    context.addActivityEventListener(object : BaseActivityEventListener() {
      override fun onActivityResult(activity: Activity, requestCode: Int, resultCode: Int, data: Intent?) {
        if (requestCode != REQUEST_CODE) return
        val promise = pending ?: return
        pending = null
        val uri = data?.data
        if (resultCode != Activity.RESULT_OK || uri == null) {
          promise.resolve(null)
          return
        }

        Thread {
          try {
            val resolver = context.contentResolver
            val mime = resolver.getType(uri) ?: "application/octet-stream"
            val name = resolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)
                ?.use { if (it.moveToFirst()) it.getString(0) else null } ?: "Attachment"
            val bytes = resolver.openInputStream(uri)?.use { stream ->
              val output = ByteArrayOutputStream()
              val chunk = ByteArray(8192)
              while (true) {
                val size = stream.read(chunk)
                if (size < 0) break
                if (output.size() + size > MAX_BYTES) throw IllegalArgumentException("Choose a file under 5 MB")
                output.write(chunk, 0, size)
              }
              output.toByteArray()
            } ?: throw IllegalArgumentException("Cannot read the selected file")
            promise.resolve(Arguments.createMap().apply {
              putString("fileName", name)
              putString("mimeType", mime)
              putString("base64", Base64.encodeToString(bytes, Base64.NO_WRAP))
              putInt("sizeBytes", bytes.size)
            })
          } catch (error: Exception) {
            promise.reject("FILE_READ_FAILED", error.message, error)
          }
        }.start()
      }
    })
  }

  override fun getName() = "TicketAttachmentPicker"

  @ReactMethod
  fun pick(kind: String, promise: Promise) {
    val activity = context.currentActivity
    if (activity == null) {
      promise.reject("NO_ACTIVITY", "Open the app before selecting an attachment")
      return
    }
    activity.runOnUiThread {
      if (pending != null) {
        promise.reject("PICKER_BUSY", "A file selection is already open")
        return@runOnUiThread
      }
      pending = promise
      try {
        val intent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
          addCategory(Intent.CATEGORY_OPENABLE)
          type = if (kind == "audio") "audio/*" else "image/*"
        }
        activity.startActivityForResult(intent, REQUEST_CODE)
      } catch (error: Exception) {
        pending = null
        promise.reject("PICKER_FAILED", error.message, error)
      }
    }
  }

  companion object {
    private const val REQUEST_CODE = 49162
    private const val MAX_BYTES = 5 * 1024 * 1024
  }
}
