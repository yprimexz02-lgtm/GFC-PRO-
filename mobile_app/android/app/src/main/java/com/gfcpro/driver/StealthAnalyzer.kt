package com.gfcpro.driver

import android.util.Log
import kotlin.math.pow
import kotlin.math.sqrt

/**
 * 🛡️ STEALTH ANALYZER (Módulo de Forense Comportamental)
 * Monitora se o comportamento do robô é humano o suficiente.
 */
class StealthAnalyzer {

    data class ClickEvent(
        val x: Float,
        val y: Float,
        val reactionTime: Long,
        val timestamp: Long = System.currentTimeMillis()
    )

    data class AnalysisResult(
        val safetyScore: Int, // 0-100%
        val riskFlag: String, // "LOW", "WARNING", "CRITICAL"
        val averageReactionTime: Long,
        val jitterX: Float,
        val jitterY: Float
    )

    private val eventHistory = ArrayDeque<ClickEvent>()
    private val MAX_HISTORY = 10

    fun registerClick(x: Float, y: Float, reactionTime: Long) {
        if (eventHistory.size >= MAX_HISTORY) {
            eventHistory.removeFirst()
        }
        eventHistory.add(ClickEvent(x, y, reactionTime))
        Log.d("StealthAnalyzer", "Click Registered: ($x, $y) in ${reactionTime}ms")
    }

    fun calculateSafetyScore(): AnalysisResult {
        if (eventHistory.isEmpty()) {
            return AnalysisResult(100, "LOW", 0, 100f, 100f)
        }

        // 1. STATS CALCULATION
        val avgReaction = eventHistory.map { it.reactionTime }.average()
        
        // Jitter (Standard Deviation calculation)
        val avgX = eventHistory.map { it.x }.average()
        val avgY = eventHistory.map { it.y }.average()

        val varianceX = eventHistory.map { (it.x - avgX).pow(2) }.average()
        val varianceY = eventHistory.map { (it.y - avgY).pow(2) }.average()

        val stdDevX = sqrt(varianceX).toFloat()
        val stdDevY = sqrt(varianceY).toFloat()

        // 2. RISK RULES
        var score = 100
        var flags = mutableListOf<String>()

        // RULE A: Super-Human Speed (< 500ms consistent average)
        if (avgReaction < 500) {
            score -= 40
            flags.add("SPEED_ALERT")
        } else if (avgReaction < 800) {
            score -= 10
        }

        // RULE B: Machine Precision (Jitter < 5px)
        // Se temos histórico suficiente (ex: > 3 clicks) e o desvio é muito baixo
        if (eventHistory.size > 3) {
            if (stdDevX < 5.0 || stdDevY < 5.0) {
                score -= 50
                flags.add("PRECISION_DETECTED")
            }
        }

        // 3. FINAL VERDICT
        val riskLevel = when {
            score >= 80 -> "LOW"
            score >= 50 -> "WARNING"
            else -> "CRITICAL"
        }

        return AnalysisResult(
            safetyScore = score.coerceIn(0, 100),
            riskFlag = riskLevel,
            averageReactionTime = avgReaction.toLong(),
            jitterX = stdDevX,
            jitterY = stdDevY
        )
    }
    // --- PERCEPTION ENGINE (BEHAVIORAL MODELING) ---
    
    data class HesitationProfile(
        var avgDelay: Long = 2000L,
        var variance: Long = 500L,
        var learningRate: Float = 0.1f
    )
    private var hesitationProfile = HesitationProfile()

    /**
     * Atualiza o perfil de hesitação com base no "sucesso" da última ação.
     * Se a corrida foi muito boa (profit alto), o robô "aprende" a ser mais rápido (menor delay),
     * mas sem despertar suspeita (mantendo variância).
     */
    fun updateHesitationProfile(profitScore: Double) {
        // Lógica de Reforço: Lucro alto reduz o tempo médio de reação (entusiasmo)
        // Lucro baixo aumenta a hesitação (cautela)
        val targetDelay = if (profitScore > 8.0) 1200L else 2500L
        
        hesitationProfile.avgDelay = ((hesitationProfile.avgDelay * (1 - hesitationProfile.learningRate)) + 
                                     (targetDelay * hesitationProfile.learningRate)).toLong()
                                     
        Log.d("StealthAnalyzer", "Perfil Atualizado | Novo Delay Médio: ${hesitationProfile.avgDelay}ms")
    }

    /**
     * Gera um atraso contextual baseado no perfil aprendido e no incentivo atual.
     * Aplica Curva de Sino (Gaussian) para naturalidade.
     */
    fun generateContextualDelay(profitScore: Double): Long {
        val baseDelay = hesitationProfile.avgDelay
        
        // Fator de Urgência: Corridas muito rentáveis aceleram o "batimento cardíaco" do bot
        val urgencyFactor = if (profitScore > 10.0) 300 else 0
        
        // Variação Gaussiana (Curva de Sino)
        val gaussian = java.util.Random().nextGaussian() // Média 0.0, Desvio 1.0
        val variation = (gaussian * hesitationProfile.variance).toLong()
        
        val calculatedDelay = baseDelay - urgencyFactor + variation
        
        // O caller (AutoPilotService) deve aplicar o SAFE LOCK de 800ms.
        // Retornamos o valor "puro" da intenção comportamental.
        return calculatedDelay
    }
}
