package com.gfcpro.accessibility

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
    
    // BIOMETRIC PERSISTENCE
    private var biometricOffsetX: Float = 0f
    private var biometricOffsetY: Float = 0f
    


    private fun triggerEmergencyLockdown() {
        val cooldownMs = 10 * 60 * 1000L // 10 Minutos
        lockoutTime = System.currentTimeMillis() + cooldownMs
        
        // Persist Lockout
        prefs.edit().putLong("safety_lockout_timestamp", lockoutTime).apply()
        
        stopAssistiveFeatures()
        
        // Visual/Audio Alert
        playHaptic(VIBE_BAD) // Warn user
        if (tts != null) speakOut("Atenção. Comportamento suspeito detectado. Sistema travado por 10 minutos.")
        
        sendLog("⛔ SHUTDOWN DE EMERGÊNCIA ATIVADO! (Risco Crítico Detectado)", "error")
        sendLog("⏳ Sistema travado até: ${java.util.Date(lockoutTime)}", "info")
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
        const val TAG = "GFC_AutoPilot_V2"
        const val PREFS_NAME = "GFC_AutoPilot_Prefs"
        @Volatile private var isBusy = false
    }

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
        
        // 1. ANTI-FORENSICS (Root / Emulator Check)
        if (!isDeviceSecure()) {
            sendLog("🚨 AMBIENTE INSEGURO DETECTADO (Root/Emulador). Auto-Destruição Iniciada.", "error")
            disableSelf() // Desativa o serviço de acessibilidade programaticamente (API 24+)
            return
        }

        serviceStartTime = System.currentTimeMillis()
        sendLog("🧠 CÉREBRO CONECTADO. Modo Comandante Iniciado. (Uptime Zero)", "success")
        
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
            // Primeiro uso: Criar "Vício de Dedo" único deste usuário
            biometricOffsetX = random.nextInt(30).toFloat() - 15f // -15 a +15
            biometricOffsetY = random.nextInt(30).toFloat() - 15f
            prefs.edit()
                .putFloat("BIOMETRIC_X_OFFSET", biometricOffsetX)
                .putFloat("BIOMETRIC_Y_OFFSET", biometricOffsetY)
                .apply()
            sendLog("🧬 PERCEPTION ENGINE: Padrão Biométrico Gerado (X:$biometricOffsetX, Y:$biometricOffsetY)", "info")
        } else {
            sendLog("🧬 PERCEPTION ENGINE: Padrão Biométrico Carregado.", "info")
        }

        // 2. Init Assistive Services
        vibrator = getSystemService(Context.VIBRATOR_SERVICE) as Vibrator
        tts = TextToSpeech(this, this)
        
        mainHandler.post {
            if (SpeechRecognizer.isRecognitionAvailable(this)) {
                speechRecognizer = SpeechRecognizer.createSpeechRecognizer(this)
                speechRecognizer?.setRecognitionListener(voiceListener)
            } else {
                sendLog("ASR Indisponível neste dispositivo.", "error")
            }
        }

        // 3. WakeLock
        val powerManager = getSystemService(Context.POWER_SERVICE) as android.os.PowerManager
        wakeLock = powerManager.newWakeLock(android.os.PowerManager.PARTIAL_WAKE_LOCK, "GFC:AutoPilotWakeLock")
        wakeLock?.acquire(30 * 60 * 1000L) // 30 min
    }
    
    // --- SECURITY CHECK ---
    private fun isDeviceSecure(): Boolean {
        val isRooted = Build.TAGS != null && Build.TAGS.contains("test-keys")
        val isEmulator = Build.FINGERPRINT.startsWith("generic") || Build.MODEL.contains("google_sdk")
        
        // Para fins de TESTE/DEV, vamos permitir emulador se o usuário pedir (mas logar).
        // Em produção, isso retornaria 'false'.
        if (isEmulator) sendLog("⚠️ ALERTA: Emulador Detectado. Operando em modo DEV.", "info")
        
        return !isRooted // Bloqueia apenas Root real por enquanto para não travar o dev
    }

    override fun onDestroy() {
        super.onDestroy()
        if (wakeLock?.isHeld == true) wakeLock?.release()
        tts?.stop()
        tts?.shutdown()
        speechRecognizer?.destroy()
    }

    override fun onInit(status: Int) {
        if (status == TextToSpeech.SUCCESS) {
            val result = tts?.setLanguage(Locale("pt", "BR"))
            if (result == TextToSpeech.LANG_MISSING_DATA || result == TextToSpeech.LANG_NOT_SUPPORTED) {
                sendLog("TTS: Português não suportado.", "error")
            }
        } else {
            sendLog("TTS: Falha na inicialização.", "error")
        }
    }

    private fun updateConfigFromBridge(prefs: SharedPreferences?) {
        if (prefs == null) return
        val json = prefs.getString("config_json", "{}") 
        // Em produção real, faríamos parsing JSON aqui.
        // Para simplificar neste exemplo Kotlin, vamos assumir que os valores são salvos chave a chave também ou usaríamos Gson.
        // Simulando a leitura:
        val assist = prefs.getBoolean("isAssistiveModeEnabled", false)
        val target = prefs.getString("targetDestination", "") ?: ""
        val isDirectional = prefs.getBoolean("isDirectionalModeEnabled", false)
        
        // Parse Banned List (manual JSON parsing for List<String>)
        val bannedJson = prefs.getString("bannedDestinations", "[]") ?: "[]"
        val bannedList = mutableListOf<String>()
        val clearJson = bannedJson.replace("[", "").replace("]", "").replace("\"", "")
        if (clearJson.isNotEmpty()) {
            clearJson.split(",").forEach { 
                if (it.isNotBlank()) bannedList.add(it.trim()) 
            }
        }
        
        // ... (outros campos)
        
        // O Mutex de Acessibilidade (Easy Off)
        if (currentConfig.isAssistiveModeEnabled && !assist) {
             // Desligou agora
             stopAssistiveFeatures()
        }

        currentConfig = currentConfig.copy(
            isAssistiveModeEnabled = assist,
            targetDestination = target,
            bannedDestinations = bannedList,
            isDirectionalModeEnabled = isDirectional
        )
        
        // 🔒 SAFETY: SINGLE APP MODE ENFORCEMENT
        // Se ambos estiverem ativos por erro do JS, forçamos "Somente Uber" para evitar conflito
        if (currentConfig.enabledUber && currentConfig.enabled99) {
            currentConfig = currentConfig.copy(enabled99 = false)
            Log.w(TAG, "Safety: Ambos apps ativos. Forçando SINGLE MODE (Uber Only).")
        }
        
        // 4. Check Lockout
        val lockedUntil = prefs.getLong("safety_lockout_timestamp", 0L)
        if (System.currentTimeMillis() < lockedUntil) {
            lockoutTime = lockedUntil
            val remainingSeconds = (lockedUntil - System.currentTimeMillis()) / 1000
            sendLog("🔒 SISTEMA TRAVADO POR SEGURANÇA. Retorno em ${remainingSeconds}s", "error")
            stopAssistiveFeatures() // Garante que tudo para
        }

        Log.d(TAG, "Config Atualizada: Assistivo=${currentConfig.isAssistiveModeEnabled}")
    }
    
    // Safety Lockout
    private var lockoutTime: Long = 0L

    private fun stopAssistiveFeatures() {
        tts?.stop()
        mainHandler.post { speechRecognizer?.stopListening() }
        vibrator?.cancel()
        sendLog("🔇 Modo Assistivo Desativado.", "info")
    }

    override fun onAccessibilityEvent(event: AccessibilityEvent?) {
        if (event == null) return
        val pkg = event.packageName?.toString() ?: return

        // --- 0. HANDSHAKE & NOISE ---
        if (pkg == "com.whatsapp" || pkg == "com.google.android.apps.maps") {
            // [CAMUFLAGEM] Ruído de Fundo: Processamos eventos inúteis para parecer atividade normal
            if (random.nextInt(100) < 1) { // 1% de chance de logar para não spammar
                 Log.v(TAG, "[NOISE] Processando atividade de fundo: $pkg")
            }
            return
        }

        if (event.eventType == AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) {
            if (pkg != lastPackageName) {
                lastPackageName = pkg
                when (pkg) {
                    "com.ubercab.driver" -> activeRideApp = "UBER"
                    "com.taxis99.driver" -> activeRideApp = "99"
                    else -> activeRideApp = null
                }
            }
        }

        if (activeRideApp == null) return
        if (activeRideApp == "UBER" && !currentConfig.enabledUber) return
        if (activeRideApp == "99" && !currentConfig.enabled99) return
        
        // 🔒 LOCKOUT CHECK (Safety & Uptime)
        val uptime = System.currentTimeMillis() - serviceStartTime
        if (uptime > MAX_UPTIME) {
             triggerEmergencyLockdown() // Força pausa de 10 min após 4h
             serviceStartTime = System.currentTimeMillis() // Reseta uptime após o trigger
             sendLog("💤 PAUSA OBRIGATÓRIA (4h de Turno). Sistema reinicia em 10min.", "info")
             return
        }
        
        if (System.currentTimeMillis() < lockoutTime) {
            return // Ignora tudo
        }
    private val analysisMutex = kotlinx.coroutines.sync.Mutex()

    // ... (inside onAccessibilityEvent)
    // REMOVIDO: e.isBusy (Agora controlado pelo Mutex dento da coroutine)
    
        if (event.eventType == AccessibilityEvent.TYPE_WINDOW_CONTENT_CHANGED ||
            event.eventType == AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) {
            
            val root = rootInActiveWindow ?: return
            serviceScope.launch {
                // 🔒 MUTEX: Atomicidade Garantida
                if (!analysisMutex.tryLock()) {
                     Log.v(TAG, "Skipping: Analysis already in progress.")
                     return@launch
                }
                try {
                     analyzeScreen(root, pkg)
                } finally {
                     if (analysisMutex.isLocked) analysisMutex.unlock()
                }
            }
        }
    }

    /**
     * NÚCLEO DE ANÁLISE + DECISÃO
     */
    private suspend fun analyzeScreen(root: AccessibilityNodeInfo, pkg: String) {
        // ... (resto da função permanece igual)
        val extractedText = StringBuilder()
        val buttons = mutableListOf<AccessibilityNodeInfo>()
        
        fun traverse(node: AccessibilityNodeInfo) {
            if (!node.text.isNullOrEmpty()) extractedText.append(node.text).append(" | ")
            if (!node.contentDescription.isNullOrEmpty()) extractedText.append(node.contentDescription).append(" | ")
            if (node.isClickable) buttons.add(node)
            for (i in 0 until node.childCount) {
                node.getChild(i)?.let { traverse(it) }
            }
        }
        traverse(root)
        val fullScreenText = extractedText.toString()

        val price = parsePrice(fullScreenText)
        val distance = parseDistance(fullScreenText)

        if (price == 0.0 || distance == 0.0) return

        val currentSignature = "$price-$distance"
        if (currentSignature == lastOfferSignature && (System.currentTimeMillis() - lastOfferTime < 5000)) return
        lastOfferSignature = currentSignature
        lastOfferTime = System.currentTimeMillis()

        // --- DESTINATION PARSING (HEURÍSTICA) ---
        // Pega o maior bloco de texto que NÃO contém números (preço/km) para ser o destino provável
        // Ou simplesmente usa o texto completo se específico demais.
        val destinationText = findBestDestinationCandidate(fullScreenText, price, distance)

        // --- FILTER PIPELINE ---
        
        // 1. RISK CHECK (Blocking)
        if (currentConfig.bannedDestinations.isNotEmpty()) {
            if (SmartMatcher.containsAny(destinationText, currentConfig.bannedDestinations)) {
                sendLog("⛔ RECUSADA: Área de Risco Detectada ($destinationText)", "error")
                // Ação: Tocar som de erro e ignorar
                if (currentConfig.isAssistiveModeEnabled) playHaptic(VIBE_BAD)
                return
            }
        }

        // 2. DIRECTIONAL CHECK (Smart Matching)
        if (currentConfig.isDirectionalModeEnabled && currentConfig.targetDestination.isNotEmpty()) {
            if (!SmartMatcher.matches(destinationText, currentConfig.targetDestination)) {
                // Não deu match
                sendLog("⚠️ IGNORADA: Fora de Rota ($destinationText)", "info")
                return
            } else {
                sendLog("🎯 ALVO DETECTADO: Match com '${currentConfig.targetDestination}'", "success")
            }
        }

        // MOTOR DE DECISÃO (FINANCEIRO)
        val pricePerKm = price / distance
        val isViable = pricePerKm >= currentConfig.minPricePerKm &&
                       distance <= currentConfig.maxDistance &&
                       price >= currentConfig.minTotal

        if (isViable) {
            sendLog("💰 RECEBIDA: R$$price ($distance km) - APROVADA", "success")
            
            // --- MODO ASSISTIVO: Feedback Positivo ---
            if (currentConfig.isAssistiveModeEnabled) {
                // 1. Vibrar (Bom)
                playHaptic(VIBE_GOOD)
                // 2. Falar
                speakOut("Oferta de ${price.toInt()} reais. Diga Aceitar.")
                // 3. Ouvir
                startVoiceListening()
            }

            // --- FATOR HUMANO: DISTRAÇÃO ---
            // 5% de chance de "perder" a corrida por estar olhando pro lado ou distraído.
            // Isso quebra a taxa de aceitação de 100% que bots têm.
            if (random.nextInt(100) < 5) {
                sendLog("🙈 FATOR HUMANO: Distração simulada. Ignorando oferta viável.", "info")
                return 
            }

            val actionButton = findBestButton(buttons, fullScreenText)
            if (actionButton != null) {
                // Se não estivermos esperando voz, clicamos.
                
                isBusy = true
                
                // ATRASO HUMANO VARIÁVEL
                // ATRASO HUMANO VARIÁVEL (PERCEPTION ENGINE)
                // Baseado em modelos comportamentais e incentivo (lucro)
                val profitScore = (pricePerKm * 2) + (price / 10) // Score simples de atratividade
                val calculatedDelay = stealthAnalyzer.generateContextualDelay(profitScore)
                
                // 🚨 TRAVA DE SEGURANÇA (ANTI-BAN)
                // Nunca reagir mais rápido que 800ms, mesmo que a IA queira.
                val finalSafeDelay = maxOf(calculatedDelay, 800L)
                
                delay(finalSafeDelay)   
                
                performStealthClick(actionButton)
                
                // LEARNING LOOP (O robô reflete sobre a ação)
                stealthAnalyzer.updateHesitationProfile(profitScore)
                
                // Pausa pós-clique para evitar ações frenéticas
                delay(3000)
                isBusy = false
            }
        } else {
            Log.i(TAG, "Recusada: R$$price / $distance km")
            // --- MODO ASSISTIVO: Feedback Negativo ---
            if (currentConfig.isAssistiveModeEnabled) {
                // 1. Vibrar (Ruim)
                playHaptic(VIBE_BAD)
                // 2. Falar Motivo (Opcional) ou apenas "Recusada"
                speakOut("Corrida Recusada.")
            }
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

    private fun performStealthClick(node: AccessibilityNodeInfo) {
        val rect = Rect()
        node.getBoundsInScreen(rect)
        
        // 1. BIOMETRIC OFFSET (A "Assinatura" do Usuário)
        // O toque nunca é no centro perfeito, ele tem um desvio sistemático (vício)
        val bioX = biometricOffsetX
        val bioY = biometricOffsetY
        
        // 2. MICRO-JITTER (Tremor Natural)
        // Pequena variação aleatória de momento (±10px) sobre o offset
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
        builder.addStroke(GestureDescription.StrokeDescription(path, 0, random.nextLong(80) + 60)) 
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

    private fun findBestButton(nodes: List<AccessibilityNodeInfo>, context: String): AccessibilityNodeInfo? {
        val keywords = listOf("aceitar", "toque para", "confirmar", "iniciar")
        var best = nodes.find { node ->
            val txt = (node.text ?: "").toString().lowercase()
            keywords.any { txt.contains(it) }
        }
        if (best == null) {
            val metrics = resources.displayMetrics
            best = nodes.filter { 
                val r = Rect(); it.getBoundsInScreen(r)
                r.centerY() > metrics.heightPixels * 0.7 
            }.maxByOrNull { 
                val r = Rect(); it.getBoundsInScreen(r)
                r.width() 
            }
        }
        return best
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
