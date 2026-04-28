package com.gfcpro.autopilot;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.SharedPreferences;
import android.provider.Settings;
import androidx.annotation.Nullable;

import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;
import com.facebook.react.bridge.ReadableMap;
import com.facebook.react.modules.core.DeviceEventManagerModule;
import com.facebook.react.bridge.WritableMap;
import com.facebook.react.bridge.Arguments;

/**
 * BRIDGE: Java Module <-> React Native
 * Functionaly:
 * 1. Saves Config to SharedPrefs (for Service to read)
 * 2. Listens to Broadcasts from Service (to send to RN)
 * 3. Starts/Stops Service (actually manages Accessibility Intent)
 */
public class AutoPilotModule extends ReactContextBaseJavaModule {

    private static final String PREFS_NAME = "GFC_AutoPilot_Prefs";
    private static final String LOG_EVENT_NAME = "LOG_EVENT";
    private final ReactApplicationContext reactContext;

    public AutoPilotModule(ReactApplicationContext reactContext) {
        super(reactContext);
        this.reactContext = reactContext;
        
        // Registra o Receiver para escutar o Kotlin Service
        IntentFilter filter = new IntentFilter("com.gfcpro.LOG_EVENT");
        reactContext.registerReceiver(logReceiver, filter);
    }

    @Override
    public String getName() {
        return "AutoPilotModule";
    }

    // --- RECEIVER (Ouvido do Java) ---
    private final BroadcastReceiver logReceiver = new BroadcastReceiver() {
        @Override
        public void onReceive(Context context, Intent intent) {
            String msg = intent.getStringExtra("message");
            String type = intent.getStringExtra("type");

            if (msg != null) {
                WritableMap params = Arguments.createMap();
                params.putString("message", msg);
                params.putString("type", type != null ? type : "info");
                
                sendEvent(LOG_EVENT_NAME, params);
            }
        }
    };

    private void sendEvent(String eventName, @Nullable WritableMap params) {
        if (reactContext.hasActiveCatalystInstance()) {
            reactContext
                .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter.class)
                .emit(eventName, params);
        }
    }

    // --- EXPOSED METHODS (Falados pelo JS) ---

    @ReactMethod
    public void saveConfig(ReadableMap config) {
        SharedPreferences prefs = reactContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        SharedPreferences.Editor editor = prefs.edit();

        // 1. Parse Flat Values (Matching JS names)
        if (config.hasKey("minPricePerKm")) 
            editor.putString("minPricePerKm", String.valueOf(config.getDouble("minPricePerKm")));
            
        if (config.hasKey("maxPickupDistance")) 
            editor.putString("maxDistance", String.valueOf(config.getDouble("maxPickupDistance"))); // Maps to maxDistance internal
            
        if (config.hasKey("minTotalValue")) 
            editor.putString("minTotal", String.valueOf(config.getDouble("minTotalValue"))); // Maps to minTotal internal

        // 2. Parse Nested 'apps' Object
        if (config.hasKey("apps")) {
            ReadableMap apps = config.getMap("apps");
            if (apps != null) {
                if (apps.hasKey("uber")) editor.putBoolean("enabledUber", apps.getBoolean("uber"));
                if (apps.hasKey("nineNine")) editor.putBoolean("enabled99", apps.getBoolean("nineNine"));
            }
        }

        // 3. New Destination Filters
        if (config.hasKey("isDirectionalModeEnabled"))
            editor.putBoolean("isDirectionalModeEnabled", config.getBoolean("isDirectionalModeEnabled"));
            
        if (config.hasKey("targetDestination"))
            editor.putString("targetDestination", config.getString("targetDestination"));
            
        if (config.hasKey("bannedDestinations")) {
            // Convert Array to rudimentary JSON String since we are lazy with Gson availability
            try {
                com.facebook.react.bridge.ReadableArray array = config.getArray("bannedDestinations");
                StringBuilder sb = new StringBuilder("[");
                if (array != null) {
                    for (int i = 0; i < array.size(); i++) {
                        sb.append("\"").append(array.getString(i)).append("\"");
                        if (i < array.size() - 1) sb.append(",");
                    }
                }
                sb.append("]");
                editor.putString("bannedDestinations", sb.toString());
            } catch (Exception e) {
                // Ignore parsing errors
                editor.putString("bannedDestinations", "[]");
            }
        }

        editor.apply();
        // sendEvent(LOG_EVENT_NAME, createLog("Config Sincronizada!", "info"));
    }

    @ReactMethod
    public void startService(ReadableMap config) {
        // 1. Salva Config Primeiro
        saveConfig(config);

        // 2. Tenta "iniciar" (Na vdd, abre a tela de Acessibilidade se precisar)
        // Em Android, acessibilidade só ativa pelo usuário.
        // O app pode checar se está ativo.
        // Se já estiver ativo, mandamos um sinal de "Wake Up" (opcional)
        
        // Para este demo, vamos supor que o user vai ativar manualmente ou já está ativo.
        // Podemos abrir a tela de settings como conveniência.
        if (!isAccessibilityServiceEnabled()) {
            Intent intent = new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS);
            intent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            reactContext.startActivity(intent);
            sendEvent(LOG_EVENT_NAME, createLog("⚠️ Ative 'GFC AutoPilot' nas Acessibilidades", "info"));
        } else {
             sendEvent(LOG_EVENT_NAME, createLog("Serviço já está ativo e escutando.", "success"));
        }
    }

    @ReactMethod
    public void stopService() {
        // Não dá para parar programaticamente, mas podemos limpar a flag no SharedPrefs
        // ou mandar um Broadcast de "PAUSE" se implementarmos isso no Service.
        // Por hora, apenas logamos.
        sendEvent(LOG_EVENT_NAME, createLog("Serviço pausado (lógica interna)", "info"));
    }

    // --- UTILS ---

    private boolean isAccessibilityServiceEnabled() {
        int accessibilityEnabled = 0;
        try {
            accessibilityEnabled = Settings.Secure.getInt(
                    reactContext.getContentResolver(),
                    android.provider.Settings.Secure.ACCESSIBILITY_ENABLED);
        } catch (Settings.SettingNotFoundException e) {
            return false;
        }

        if (accessibilityEnabled == 1) {
            String settingValue = Settings.Secure.getString(
                    reactContext.getContentResolver(),
                    Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES);
            
            // Checa se o nosso serviço está na lista
            return settingValue != null && settingValue.contains("com.gfcpro.accessibility.AutoPilotService");
        }
        return false;
    }

    private WritableMap createLog(String msg, String type) {
        WritableMap map = Arguments.createMap();
        map.putString("message", msg);
        map.putString("type", type);
        return map;
    }
    
    // Cleanup receiver to avoid leaks (though Module is singleton usually)
    // React Native doesn't always call this reliably on reload, but good practice.
    // @Override
    // public void onCatalystInstanceDestroy() {
    //    try { reactContext.unregisterReceiver(logReceiver); } catch(Exception e) {}
    // }
    // --- PERMISSION HELPERS (Wizard) ---
    @ReactMethod
    public void openAccessibilitySettings() {
        Intent intent = new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS);
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        reactContext.startActivity(intent);
    }

    @ReactMethod
    public void openOverlaySettings() {
        if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.M) {
            Intent intent = new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION);
            intent.setData(android.net.Uri.parse("package:" + reactContext.getPackageName()));
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            reactContext.startActivity(intent);
        }
    }

    @ReactMethod
    public void requestBatteryOptimization() {
        if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.M) {
            Intent intent = new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS);
            intent.setData(android.net.Uri.parse("package:" + reactContext.getPackageName()));
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            reactContext.startActivity(intent);
        }
    }
    // --- PERMISSION CHECKS (Guard) ---
    @ReactMethod
    public void checkPermissions(com.facebook.react.bridge.Promise promise) {
        WritableMap status = Arguments.createMap();
        
        // 1. Overlay
        if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.M) {
            status.putBoolean("overlay", Settings.canDrawOverlays(reactContext));
        } else {
            status.putBoolean("overlay", true); // Old Android implies true 
        }

        // 2. Battery (ignoring optimization = true)
        if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.M) {
            android.os.PowerManager pm = (android.os.PowerManager) reactContext.getSystemService(Context.POWER_SERVICE);
            status.putBoolean("battery", pm.isIgnoringBatteryOptimizations(reactContext.getPackageName()));
        } else {
            status.putBoolean("battery", true);
        }

        // 3. Accessibility
        boolean accEnabled = isAccessibilityServiceEnabled(reactContext, com.gfcpro.autopilot.AutoPilotService.class);
        status.putBoolean("accessibility", accEnabled);

        promise.resolve(status);
    }
    
    // Helper
    public static boolean isAccessibilityServiceEnabled(Context context, Class<?> service) {
        android.view.accessibility.AccessibilityManager am = (android.view.accessibility.AccessibilityManager) context.getSystemService(Context.ACCESSIBILITY_SERVICE);
        java.util.List<android.accessibilityservice.AccessibilityServiceInfo> enabledServices = am.getEnabledAccessibilityServiceList(android.accessibilityservice.AccessibilityServiceInfo.FEEDBACK_ALL_MASK);
        
        if (enabledServices != null) {
            for (android.accessibilityservice.AccessibilityServiceInfo enabledService : enabledServices) {
                android.content.pm.ServiceInfo enabledServiceInfo = enabledService.getResolveInfo().serviceInfo;
                if (enabledServiceInfo.packageName.equals(context.getPackageName()) && enabledServiceInfo.name.equals(service.getName()))
                    return true;
            }
        }
        return false;
    }
}
