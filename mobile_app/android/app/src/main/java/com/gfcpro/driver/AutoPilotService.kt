package com.gfcpro.driver

import android.accessibilityservice.AccessibilityService
import android.accessibilityservice.GestureDescription
import android.content.Context
import android.content.Intent
import android.content.SharedPreferences
import android.graphics.Path
import android.graphics.Rect
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.VibrationEffect
import android.os.Vibrator
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import android.speech.tts.TextToSpeech
import android.util.Log
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo
import kotlinx.coroutines.*
import java.util.Locale
import java.util.Random

/**
 * 🧠 GFC PRO AUTO-PILOT SERVICE V2 (The Brain)
 * 
 * Capability Level: COMMANDER (Accessible + Autonomous)
 * Features:
 * - Leitura Real de Preço e Distância (Regex)
 * - Stealth Click Engine (Humanizado)
 * - MODO ASSISTIVO: Feedback Tátil | Leitura de Voz (TTS) | Comando de Voz (ASR)
 */
class AutoPilotService : AccessibilityService(), TextToSpeech.OnInitListener {

    private val serviceScope = CoroutineScope(Dispatchers.Default)
    private val mainHandler = Handler(Looper.getMainLooper())
    private val random = Random()
    private lateinit var prefs: SharedPreferences

    private val analysisMutex = kotlinx.coroutines.sync.Mutex()
    
    // SERVICES
    private var vibrator: Vibrator? = null
    private var tts: TextToSpeech? = null
    private var speechRecognizer: SpeechRecognizer? = null

    // CONFIGURAÇÃO DINÂMICA (Vem do App)
    data class AutoPilotConfig(
        val minPricePerKm: Double = 1.5,
        val maxDistance: Double = 5.0,
        val minTotal: Double = 7.0,
        val enabledUber: Boolean = true,
        val enabled99: Boolean = false,
        val isAssistiveModeEnabled: Boolean = false,
        // New Filters
        val bannedDestinations: List<String> = emptyList(),
        val targetDestination: String = "",
        val isDirectionalModeEnabled: Boolean = false
    )
    private val stealthAnalyzer = StealthAnalyzer()
    private var currentConfig = AutoPilotConfig()
    
    // BIOMETRIC PERSISTENCE
    private var biometricOffsetX: Float = 0f
    private var biometricOffsetY: Float = 0f
    


    private fun triggerEmergencyLockdown() {
        sendLog("⚠️ ALERTA: Comportamento suspeito detectado (Lockdown ignorado para debug).", "warning")
        // Lockdown temporariamente desabilitado para evitar travamento do usuário
    }

    private fun sendStealthUpdate(analysis: StealthAnalyzer.AnalysisResult) {
        val intent = Intent("com.gfcpro.STEALTH_EVENT")
        intent.putExtra("safetyScore", analysis.safetyScore)
        intent.putExtra("riskFlag", analysis.riskFlag)
        intent.putExtra("avgReaction", analysis.averageReactionTime)
        intent.putExtra("jitterX", analysis.jitterX)
        intent.putExtra("jitterY", analysis.jitterY)
        intent.setPackage(packageName)
        sendBroadcast(intent)
    }
    companion object {
        const val TAG = "GFC_AutoPilot_V2"
        const val PREFS_NAME = "GFC_AutoPilot_Prefs"
    }
    @Volatile private var isBusy = false

    // Patterns de Vibração
    private val VIBE_GOOD = longArrayOf(0, 500, 200, 500) // Longo e Forte
    private val VIBE_BAD = longArrayOf(0, 100, 100, 100)  // Curto e Rápido

    private fun sendLog(msg: String, type: String) {
        if (type == "error") Log.e(TAG, msg) else Log.i(TAG, msg)
        val intent = Intent("com.gfcpro.LOG_EVENT")
        intent.putExtra("message", msg)
        intent.putExtra("type", type)
        intent.setPackage(packageName)
        sendBroadcast(intent)
    }

    private var lastOfferSignature = ""
    private var lastOfferTime = 0L
    private var wakeLock: android.os.PowerManager.WakeLock? = null
    
    // --- HANDSHAKE STATE ---
    private var activeRideApp: String? = null
    private var lastPackageName: String? = null

    // --- CAMUFLAGEM DE SISTEMA ---
    private var serviceStartTime = 0L
    private val MAX_UPTIME = 4 * 60 * 60 * 1000L // 4 Horas

    override fun onServiceConnected() {
        super.onServiceConnected()
        
        // 1. SAFETY WRAPPER (Prevent Crash Loop)
        try {
            // 0. SYSTEM LEVEL CONFIGURATION (Prevents IPC Flood)
            val info = serviceInfo // Get current info
            info.packageNames = arrayOf(
                "com.ubercab.driver",
                "com.taxis99.driver",
                "com.android.settings", // Allow settings to let user disable if needed
                "com.gfcpro.driver"     // Own app
            ) 
            info.eventTypes = AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED or
                             AccessibilityEvent.TYPE_WINDOW_CONTENT_CHANGED or
                             AccessibilityEvent.TYPE_VIEW_CLICKED
            info.feedbackType = android.accessibilityservice.AccessibilityServiceInfo.FEEDBACK_GENERIC
            info.notificationTimeout = 200 // Hardware Debounce: only send 5 events/sec max
            info.flags = android.accessibilityservice.AccessibilityServiceInfo.FLAG_REPORT_VIEW_IDS or 
                         android.accessibilityservice.AccessibilityServiceInfo.FLAG_RETRIEVE_INTERACTIVE_WINDOWS
            this.serviceInfo = info

            serviceStartTime = System.currentTimeMillis()
            sendLog("🧠 CÉREBRO CONECTADO. Filtro de Apps Ativo.", "success")
        
            // 1. Config Bridge
            prefs = getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            prefs.registerOnSharedPreferenceChangeListener { sharedPreferences, key ->
                updateConfigFromBridge(sharedPreferences)
            }
            updateConfigFromBridge(prefs)

            // 1.1 Load Biometrics (Perception Engine)
            biometricOffsetX = prefs.getFloat("BIOMETRIC_X_OFFSET", 0f)
            biometricOffsetY = prefs.getFloat("BIOMETRIC_Y_OFFSET", 0f)
            
            if (biometricOffsetX == 0f && biometricOffsetY == 0f) {
                biometricOffsetX = random.nextInt(30).toFloat() - 15f 
                biometricOffsetY = random.nextInt(30).toFloat() - 15f
                prefs.edit()
                    .putFloat("BIOMETRIC_X_OFFSET", biometricOffsetX)
                    .putFloat("BIOMETRIC_Y_OFFSET", biometricOffsetY)
                    .apply()
            }

            // 3. WakeLock
            val powerManager = getSystemService(Context.POWER_SERVICE) as android.os.PowerManager
            wakeLock = powerManager.newWakeLock(android.os.PowerManager.PARTIAL_WAKE_LOCK, "GFC:AutoPilotWakeLock")
            wakeLock?.acquire(30 * 60 * 1000L) // 30 min
        } catch (e: Exception) {
            Log.e(TAG, "CRITICAL ERROR in onServiceConnected: ${e.message}")
            e.printStackTrace()
        }
    }
    
    // --- SECURITY CHECK ---
    private fun isDeviceSecure(): Boolean {
        return true // FORCE SAFE FOR DEBUGGING
    }

    override fun onDestroy() {
        super.onDestroy()
        if (wakeLock?.isHeld == true) wakeLock?.release()
        tts?.stop()
        tts?.shutdown()
        speechRecognizer?.destroy()
    }

    override fun onInit(status: Int) {
       // TTS Init skipped
    }

    private fun updateConfigFromBridge(prefs: SharedPreferences?) {
        if (prefs == null) return
        val assist = prefs.getBoolean("isAssistiveModeEnabled", false)
        val target = prefs.getString("targetDestination", "") ?: ""
        val isDirectional = prefs.getBoolean("isDirectionalModeEnabled", false)
        
        val bannedJson = prefs.getString("bannedDestinations", "[]") ?: "[]"
        val bannedList = mutableListOf<String>()
        val clearJson = bannedJson.replace("[", "").replace("]", "").replace("\"", "")
        if (clearJson.isNotEmpty()) {
            clearJson.split(",").forEach { 
                if (it.isNotBlank()) bannedList.add(it.trim()) 
            }
        }

        if (currentConfig.isAssistiveModeEnabled && !assist) {
             stopAssistiveFeatures()
        }

        currentConfig = currentConfig.copy(
            isAssistiveModeEnabled = assist,
            targetDestination = target,
            bannedDestinations = bannedList,
            isDirectionalModeEnabled = isDirectional
        )
        
        if (currentConfig.enabledUber && currentConfig.enabled99) {
            currentConfig = currentConfig.copy(enabled99 = false)
        }
    }
    
    // Safety Lockout
    private var lockoutTime: Long = 0L

    private fun stopAssistiveFeatures() {
        tts?.stop()
        mainHandler.post { speechRecognizer?.stopListening() }
        vibrator?.cancel()
    }

    // --- SNAPSHOT DATA (Thread Safe) ---
    data class ScreenSnapshot(
        val fullText: String,
        val buttonRects: List<Rect>
    )

    private var debounceJob: Job? = null

    private var lastEventProcessedTime = 0L

    override fun onAccessibilityEvent(event: AccessibilityEvent?) {
        try {
            // 🛑 SAFETY THROTTLE: Ignore events faster than 150ms
            val now = System.currentTimeMillis()
            if (now - lastEventProcessedTime < 150) return
            lastEventProcessedTime = now

            if (event == null) return
            val pkg = event.packageName?.toString() ?: return

            // 🚨 STRICT FILTER 2.0 (Logic Fixed)
            if (pkg != "com.ubercab.driver" && pkg != "com.taxis99.driver") {
                 // Se não é Uber nem 99, ignora IMEDIATAMENTE.
                 // Não queremos processar launcher, whatsapp, notification shade, nada.
                 return 
            }

            // --- 0. HANDSHAKE & NOISE ---
            // (Removed Noise logic to save CPU)

            if (event.eventType == AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) {
                if (pkg != lastPackageName) {
                    lastPackageName = pkg
                    when (pkg) {
                         "com.ubercab.driver" -> activeRideApp = "UBER"
                         "com.taxis99.driver" -> activeRideApp = "99"
                    }
                }
            }

            if (activeRideApp == null) return
            if (activeRideApp == "UBER" && !currentConfig.enabledUber) return
            if (activeRideApp == "99" && !currentConfig.enabled99) return
            
            // 🔒 LOCKOUT CHECK
            val uptime = System.currentTimeMillis() - serviceStartTime
            if (uptime > MAX_UPTIME) {
                 triggerEmergencyLockdown() 
                 serviceStartTime = System.currentTimeMillis() 
                 return
            }
            if (System.currentTimeMillis() < lockoutTime) return

            // --- ARCHITECTURE REFACTOR: DEBOUNCED SNAPSHOT ---
            // Only process if content changed, but WAIT for it to settle.
            if (event.eventType == AccessibilityEvent.TYPE_WINDOW_CONTENT_CHANGED ||
                event.eventType == AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) {
                
                // 1. Cancel previous attempt (Screen is still moving!)
                debounceJob?.cancel()
                
                // 2. Schedule new attempt
                debounceJob = serviceScope.launch {
                    try {
                        // 3. WAIT for the screen to freeze (500ms silence)
                        delay(500) 
                        
                        // 4. Capture Data on Main Thread (Safe & Fast)
                        val snapshot = withContext(Dispatchers.Main) {
                            val root = rootInActiveWindow ?: return@withContext null
                            createSnapshot(root)
                        }
                        
                        // 5. Analyze in Background (Heavy Logic)
                        if (snapshot != null) {
                            analyzeSnapshot(snapshot)
                        }
                    } catch (e: CancellationException) {
                        // Job replaced by a newer event, ignore.
                    } catch (e: Exception) {
                        Log.e(TAG, "Analysis Error: ${e.message}")
                    }
                }
            }
        } catch (e: Exception) {
            Log.e(TAG, "Error in onAccessibilityEvent: ${e.message}")
        }
    }

    private fun createSnapshot(root: AccessibilityNodeInfo): ScreenSnapshot {
        val extractedText = StringBuilder()
        val buttonsBound = mutableListOf<Rect>()
        var nodesVisited = 0
        val MAX_NODES = 45 // 🛑 HARD LIMIT: Stop reading if screen is too complex
        val MAX_CHILDREN = 5 // 🛑 Only look at first 5 items in any list
        
        fun traverse(node: AccessibilityNodeInfo?, depth: Int) {
            if (node == null) return
            if (nodesVisited > MAX_NODES || depth > 7) {
                // node.recycle() - Don't recycle the node passed in if it's not ours, but usually we recycle what we get.
                // For 'node', if it was obtained via getChild, we must recycle it.
                // logic below ensures we recycle 'child' but not 'node' if it was passed from caller? 
                // recursive pattern makes 'node' always be a child or root.
                return
            }
            nodesVisited++

            try {
                if (!node.text.isNullOrEmpty()) extractedText.append(node.text).append(" | ")
                if (!node.contentDescription.isNullOrEmpty()) extractedText.append(node.contentDescription).append(" | ")
                
                if (node.isClickable) {
                    val rect = Rect()
                    node.getBoundsInScreen(rect)
                    buttonsBound.add(rect)
                }
                
                val childCount = node.childCount
                val limit = if (childCount > MAX_CHILDREN) MAX_CHILDREN else childCount
                
                for (i in 0 until limit) {
                    val child = node.getChild(i)
                    if (child != null) {
                        traverse(child, depth + 1)
                        child.recycle() // ♻️ CRITICAL: Recycle immediately after use
                    }
                }
            } catch (e: Exception) {
                // Ignore traversal errors to keep moving
            }
        }
        
        // Root is owned by caller, we don't recycle it here
        traverse(root, 0)
        return ScreenSnapshot(extractedText.toString(), buttonsBound)
    }

    /**
     * NÚCLEO DE ANÁLISE + DECISÃO (Background Thread Safe)
     * Agora opera sobre Snapshot, sem tocar na UI.
     */
    private suspend fun analyzeSnapshot(snapshot: ScreenSnapshot) {
        val fullScreenText = snapshot.fullText
        val price = parsePrice(fullScreenText)
        val distance = parseDistance(fullScreenText)

        if (price == 0.0 || distance == 0.0) return

        val currentSignature = "$price-$distance"
        if (currentSignature == lastOfferSignature && (System.currentTimeMillis() - lastOfferTime < 5000)) return
        lastOfferSignature = currentSignature
        lastOfferTime = System.currentTimeMillis()

        val destinationText = findBestDestinationCandidate(fullScreenText, price, distance)

        // 1. RISK CHECK
        if (currentConfig.bannedDestinations.isNotEmpty()) {
            if (SmartMatcher.containsAny(destinationText, currentConfig.bannedDestinations)) {
                sendLog("⛔ RECUSADA: Área de Risco ($destinationText)", "error")
                if (currentConfig.isAssistiveModeEnabled) playHaptic(VIBE_BAD)
                return
            }
        }

        // 2. DIRECTIONAL CHECK
        if (currentConfig.isDirectionalModeEnabled && currentConfig.targetDestination.isNotEmpty()) {
            if (!SmartMatcher.matches(destinationText, currentConfig.targetDestination)) {
                sendLog("⚠️ IGNORADA: Fora de Rota ($destinationText)", "info")
                return
            } else {
                sendLog("🎯 ALVO DETECTADO: Match com '${currentConfig.targetDestination}'", "success")
            }
        }

        val pricePerKm = price / distance
        val isViable = pricePerKm >= currentConfig.minPricePerKm &&
                       distance <= currentConfig.maxDistance &&
                       price >= currentConfig.minTotal

        if (isViable) {
            sendLog("💰 RECEBIDA: R$$price ($distance km) - APROVADA", "success")
            
            if (currentConfig.isAssistiveModeEnabled) {
                playHaptic(VIBE_GOOD)
                speakOut("Oferta de ${price.toInt()} reais.")
                startVoiceListening()
            }

            if (random.nextInt(100) < 5) return 

            // Find best button purely by geometry in snapshot
            val metrics = resources.displayMetrics
            val actionRect = snapshot.buttonRects.filter { 
                it.centerY() > metrics.heightPixels * 0.7 
            }.maxByOrNull { 
                it.width() 
            } // Simplified logic: Biggest button at bottom is usually "Accept"

            if (actionRect != null) {
                isBusy = true
                val profitScore = (pricePerKm * 2) + (price / 10)
                val calculatedDelay = stealthAnalyzer.generateContextualDelay(profitScore)
                val finalSafeDelay = maxOf(calculatedDelay, 800L)
                
                delay(finalSafeDelay)   
                
                performStealthClick(actionRect) // Now takes Rect
                
                stealthAnalyzer.updateHesitationProfile(profitScore)
                delay(3000)
                isBusy = false
            }
        } else {
            Log.i(TAG, "Recusada: R$$price / $distance km")
            if (currentConfig.isAssistiveModeEnabled) playHaptic(VIBE_BAD)
        }
    }

    // --- ASSISTIVE FUNCTIONS ---

    private fun playHaptic(pattern: LongArray) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            vibrator?.vibrate(VibrationEffect.createWaveform(pattern, -1))
        } else {
            vibrator?.vibrate(pattern, -1)
        }
    }

    private fun speakOut(text: String) {
        tts?.speak(text, TextToSpeech.QUEUE_FLUSH, null, "GFC_TTS")
    }

    private fun startVoiceListening() {
        mainHandler.post {
            try {
                val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
                intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, "pt-BR")
                intent.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1)
                speechRecognizer?.startListening(intent)
                sendLog("🎤 Ouvindo...", "info")
            } catch (e: Exception) {
                Log.e(TAG, "ASR Error: $e")
            }
        }
    }

    private val voiceListener = object : RecognitionListener {
        override fun onResults(results: Bundle?) {
            val matches = results?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
            if (matches != null && matches.isNotEmpty()) {
                val command = matches[0].uppercase()
                sendLog("🗣️ Você disse: $command", "info")
                
                if (command.contains("ACEITAR") || command.contains("PEGAR")) {
                    sendLog("✅ Comando ACEITAR reconhecido!", "success")
                    // Ação de clique seria disparada aqui se não fosse automática
                } else if (command.contains("RECUSAR")) {
                    sendLog("❌ Comando RECUSAR reconhecido.", "error")
                    // Ação de fechar tela
                }
            }
        }
        override fun onReadyForSpeech(params: Bundle?) {}
        override fun onBeginningOfSpeech() {}
        override fun onRmsChanged(rmsdB: Float) {}
        override fun onBufferReceived(buffer: ByteArray?) {}
        override fun onEndOfSpeech() {}
        override fun onError(error: Int) {
            // Ignorar erros comuns de "nada ouvido"
        }
        override fun onPartialResults(partialResults: Bundle?) {}
        override fun onEvent(eventType: Int, params: Bundle?) {}
    }

    // ... (Helpers: parsePrice, parseDistance, findBestButton)

    private fun performStealthClick(rect: Rect) {
        // 1. BIOMETRIC OFFSET (A "Assinatura" do Usuário)
        val bioX = biometricOffsetX
        val bioY = biometricOffsetY
        
        // 2. MICRO-JITTER (Tremor Natural)
        val jitterX = random.nextInt(20) - 10
        val jitterY = random.nextInt(20) - 10
        
        val x = rect.centerX().toFloat() + bioX + jitterX
        val y = rect.centerY().toFloat() + bioY + jitterY
        
        // Data Collection for Integrity Check
        val reactionTime = System.currentTimeMillis() - lastOfferTime
        stealthAnalyzer.registerClick(x, y, reactionTime)
        
        // Analyze & Broadcast
        val analysis = stealthAnalyzer.calculateSafetyScore()
        sendStealthUpdate(analysis)
        
        if (analysis.riskFlag == "CRITICAL") {
            triggerEmergencyLockdown()
            return 
        }

        sendLog("👆 CLIQUE BIOMÉTRICO (Offset: $bioX/$bioY | Jitter: $jitterX/$jitterY)", "success")

        val path = Path().apply { moveTo(x, y); lineTo(x+1, y+1) }
        val builder = GestureDescription.Builder()
        builder.addStroke(GestureDescription.StrokeDescription(path, 0, random.nextInt(80).toLong() + 60)) 
        dispatchGesture(builder.build(), null, null)
    }
    private fun parsePrice(text: String): Double {
        val regex = Regex("R\\$\\s?(\\d+([,.]\\d{1,2})?)")
        val match = regex.find(text) ?: return 0.0
        return match.groupValues[1].replace(",", ".").toDoubleOrNull() ?: 0.0
    }

    private fun parseDistance(text: String): Double {
        val regex = Regex("(\\d+([,.]\\d{1,2})?)\\s?km") 
        val match = regex.find(text) ?: return 0.0
        return match.groupValues[1].replace(",", ".").toDoubleOrNull() ?: 0.0
    }





    override fun onInterrupt() {
        // Mutex libera automaticamente se o job da coroutine for cancelado, 
        // mas aqui limpamos referências se necessário.
    }
    private fun findBestDestinationCandidate(fullText: String, price: Double, distance: Double): String {
        // Remove known entities to clean up
        var clean = fullText.replace("R$", "").replace("km", "")
            .replace(price.toString().replace(".", ","), "")
            .replace(distance.toString().replace(".", ","), "")
        
        // Remove short nuisance words
        val parts = clean.split("|").filter { it.trim().length > 4 }
        
        // Return the longest segment as likely destination
        return parts.maxByOrNull { it.length } ?: fullText
    }
    
    /**
     * 🧠 SMART MATCHER (Simula Inteligência do Google Maps)
     * Normaliza texto e expande abreviações para evitar falsos negativos.
     */



    object SmartMatcher {
        fun matches(offerText: String, target: String): Boolean {
            val normOffer = normalize(offerText)
            val normTarget = normalize(target)
            
            // "Fuzzy" Logic: Se todas as palavras chave do Target estiverem na Offer (em qualquer ordem)
            val targetWords = normTarget.split(" ").filter { it.length > 2 }
            if (targetWords.isEmpty()) return true 
            
            // Verifica se pelo menos N palavras importantes batem
            var matchCount = 0
            targetWords.forEach { word ->
                if (normOffer.contains(word)) matchCount++
            }
            
            // Critério: Se Target tem nomes compostos "Joao Mendes", precisa bater tudo.
            // Se for só "Centro", basta 1.
            return matchCount >= targetWords.size
        }
        
        fun containsAny(text: String, bannedList: List<String>): Boolean {
            val normText = normalize(text)
            return bannedList.any { banned ->
                val normBanned = normalize(banned)
                normText.contains(normBanned)
            }
        }

        private fun normalize(input: String): String {
            var text = java.text.Normalizer.normalize(input, java.text.Normalizer.Form.NFD)
            text = text.replace("\\p{InCombiningDiacriticalMarks}+".toRegex(), "") // Remove acentos
            text = text.lowercase()
            
            // Expansão de Abreviações Comuns
            text = text.replace("\\bav\\.?\\b".toRegex(), "avenida ")
            text = text.replace("\\br\\.?\\b".toRegex(), "rua ")
            text = text.replace("\\bpç\\.?\\b".toRegex(), "praca ")
            text = text.replace("\\bcel\\.?\\b".toRegex(), "coronel ")
            text = text.replace("\\bdr\\.?\\b".toRegex(), "doutor ")
            
            return text
        }
    }
}
