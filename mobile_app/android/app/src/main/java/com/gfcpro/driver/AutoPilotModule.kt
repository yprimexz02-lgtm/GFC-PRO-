package com.gfcpro.driver

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.SharedPreferences
import android.provider.Settings
import android.net.Uri
import android.os.Build
import android.os.PowerManager
import com.facebook.react.bridge.*
import com.facebook.react.modules.core.DeviceEventManagerModule
import java.util.ArrayList

class AutoPilotModule(private val reactContext: ReactApplicationContext) : ReactContextBaseJavaModule(reactContext), LifecycleEventListener {

    companion object {
        private const val PREFS_NAME = "GFC_AutoPilot_Prefs"
        private const val LOG_EVENT_NAME = "LOG_EVENT"
        
        fun isAccessibilityServiceEnabled(context: Context, service: Class<*>): Boolean {
            val am = context.getSystemService(Context.ACCESSIBILITY_SERVICE) as android.view.accessibility.AccessibilityManager
            val enabledServices = am.getEnabledAccessibilityServiceList(android.accessibilityservice.AccessibilityServiceInfo.FEEDBACK_ALL_MASK)

            if (enabledServices != null) {
                for (enabledService in enabledServices) {
                    val enabledServiceInfo = enabledService.resolveInfo.serviceInfo
                    if (enabledServiceInfo.packageName == context.packageName && enabledServiceInfo.name == service.name)
                        return true
                }
            }
            return false
        }
    }

    private val logReceiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context, intent: Intent) {
            val msg = intent.getStringExtra("message")
            val type = intent.getStringExtra("type")

            if (msg != null) {
                val params = Arguments.createMap()
                params.putString("message", msg)
                params.putString("type", type ?: "info")
                sendEvent(LOG_EVENT_NAME, params)
            }
        }
    }

    init {
        try {
            reactContext.addLifecycleEventListener(this)
            val filter = IntentFilter("com.gfcpro.LOG_EVENT")
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                reactContext.registerReceiver(logReceiver, filter, Context.RECEIVER_NOT_EXPORTED)
            } else {
                reactContext.registerReceiver(logReceiver, filter)
            }
        } catch (e: Exception) {
            e.printStackTrace()
        }
    }

    override fun getName(): String {
        return "AutoPilotModule"
    }

    // LifecycleEventListener methods
    override fun onHostResume() {
        // Optional: Re-register if needed, but normally init is enough for the module lifespan
    }

    override fun onHostPause() {
        // Optional
    }

    override fun onHostDestroy() {
        try {
            reactContext.unregisterReceiver(logReceiver)
            reactContext.removeLifecycleEventListener(this)
        } catch (e: Exception) {
            // Receiver might not be registered or already unregistered
            e.printStackTrace()
        }
    }

    private fun sendEvent(eventName: String, params: WritableMap?) {
        try {
            if (reactContext.hasActiveCatalystInstance()) {
                reactContext
                    .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
                    .emit(eventName, params)
            }
        } catch (e: Exception) {
            e.printStackTrace()
        }
    }

    @ReactMethod
    fun addListener(eventName: String) {
        // Keep: Required for RN built-in Event Emitter Calls.
    }

    @ReactMethod
    fun removeListeners(count: Int) {
        // Keep: Required for RN built-in Event Emitter Calls.
    }

    @ReactMethod
    fun saveConfig(config: ReadableMap) {
        try {
            val prefs = reactContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            val editor = prefs.edit()

            if (config.hasKey("minPricePerKm"))
                editor.putString("minPricePerKm", config.getDouble("minPricePerKm").toString())

            if (config.hasKey("maxPickupDistance"))
                editor.putString("maxDistance", config.getDouble("maxPickupDistance").toString())

            if (config.hasKey("minTotalValue"))
                editor.putString("minTotal", config.getDouble("minTotalValue").toString())

            if (config.hasKey("apps")) {
                val apps = config.getMap("apps")
                if (apps != null) {
                    if (apps.hasKey("uber")) editor.putBoolean("enabledUber", apps.getBoolean("uber"))
                    if (apps.hasKey("nineNine")) editor.putBoolean("enabled99", apps.getBoolean("nineNine"))
                }
            }
            
            if (config.hasKey("isDirectionalModeEnabled"))
                editor.putBoolean("isDirectionalModeEnabled", config.getBoolean("isDirectionalModeEnabled"))
                
            if (config.hasKey("targetDestination"))
                editor.putString("targetDestination", config.getString("targetDestination"))
                
            if (config.hasKey("bannedDestinations")) {
                try {
                    val array = config.getArray("bannedDestinations")
                    val sb = StringBuilder("[")
                    if (array != null) {
                        for (i in 0 until array.size()) {
                            sb.append("\"").append(array.getString(i)).append("\"")
                            if (i < array.size() - 1) sb.append(",")
                        }
                    }
                    sb.append("]")
                    editor.putString("bannedDestinations", sb.toString())
                } catch (e: Exception) {
                    editor.putString("bannedDestinations", "[]")
                }
            }

            editor.apply()
        } catch (e: Exception) {
            e.printStackTrace()
        }
    }

    @ReactMethod
    fun startService(config: ReadableMap) {
        try {
            saveConfig(config)
            if (!isAccessibilityServiceEnabled()) {
                val intent = Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS)
                intent.flags = Intent.FLAG_ACTIVITY_NEW_TASK
                reactContext.startActivity(intent)
                sendEvent(LOG_EVENT_NAME, createLog("⚠️ Ative 'GFC AutoPilot' nas Acessibilidades", "info"))
            } else {
                sendEvent(LOG_EVENT_NAME, createLog("Serviço já está ativo e escutando.", "success"))
            }
        } catch (e: Exception) {
            sendEvent(LOG_EVENT_NAME, createLog("Erro ao iniciar serviço: ${e.message}", "error"))
        }
    }

    @ReactMethod
    fun stopService() {
        try {
            sendEvent(LOG_EVENT_NAME, createLog("Serviço pausado (lógica interna)", "info"))
        } catch (e: Exception) {
             e.printStackTrace()
        }
    }

    private fun isAccessibilityServiceEnabled(): Boolean {
        var accessibilityEnabled = 0
        try {
            accessibilityEnabled = Settings.Secure.getInt(
                reactContext.contentResolver,
                Settings.Secure.ACCESSIBILITY_ENABLED
            )
        } catch (e: Settings.SettingNotFoundException) {
            return false
        }

        if (accessibilityEnabled == 1) {
            val settingValue = Settings.Secure.getString(
                reactContext.contentResolver,
                Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES
            )
            return settingValue != null && settingValue.contains("com.gfcpro.accessibility.AutoPilotService")
        }
        return false
    }

    private fun createLog(msg: String, type: String): WritableMap {
        val map = Arguments.createMap()
        map.putString("message", msg)
        map.putString("type", type)
        return map
    }

    @ReactMethod
    fun openAccessibilitySettings() {
        try {
            val intent = Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS)
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            reactContext.startActivity(intent)
        } catch (e: Exception) {
            e.printStackTrace()
        }
    }

    @ReactMethod
    fun openOverlaySettings() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            try {
                val intent = Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION)
                intent.data = Uri.parse("package:" + reactContext.packageName)
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                reactContext.startActivity(intent)
            } catch (e: Exception) {
                e.printStackTrace()
            }
        }
    }

    @ReactMethod
    fun requestBatteryOptimization() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            try {
                val intent = Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS)
                intent.data = Uri.parse("package:" + reactContext.packageName)
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                reactContext.startActivity(intent)
            } catch (e: Exception) {
                e.printStackTrace()
            }
        }
    }

    @ReactMethod
    fun checkPermissions(promise: Promise) {
        try {
            val status = Arguments.createMap()

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                status.putBoolean("overlay", Settings.canDrawOverlays(reactContext))
            } else {
                status.putBoolean("overlay", true)
            }

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                val pm = reactContext.getSystemService(Context.POWER_SERVICE) as PowerManager
                status.putBoolean("battery", pm.isIgnoringBatteryOptimizations(reactContext.packageName))
            } else {
                status.putBoolean("battery", true)
            }

            // Updated accessibility check using AutoPilotService class reference
            val accEnabled = isAccessibilityServiceEnabled(reactContext, AutoPilotService::class.java)
            status.putBoolean("accessibility", accEnabled)

            promise.resolve(status)
        } catch (e: Exception) {
            promise.reject("CHECK_PERM_ERROR", e.message)
        }
    }

}
