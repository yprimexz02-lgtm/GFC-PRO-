export class SoundManager {
    private static audioContext: AudioContext | null = null;

    private static getContext(): AudioContext {
        if (!this.audioContext) {
            this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
        }
        return this.audioContext!;
    }

    private static async playTone(frequency: number, type: OscillatorType, duration: number, startTime = 0) {
        const ctx = this.getContext();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = type;
        osc.frequency.setValueAtTime(frequency, ctx.currentTime + startTime);

        gain.gain.setValueAtTime(0.1, ctx.currentTime + startTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + startTime + duration);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(ctx.currentTime + startTime);
        osc.stop(ctx.currentTime + startTime + duration);
    }

    public static playSuccess() {
        // "Coin" sound: High pitch rapid arpeggio
        this.playTone(1200, 'sine', 0.1, 0);
        this.playTone(1600, 'square', 0.2, 0.1);
    }

    public static playError() {
        // "Buzz" sound: Low pitch saw
        this.playTone(150, 'sawtooth', 0.3);
    }

    public static playNotification() {
        // "Ding": Clean bell
        this.playTone(800, 'sine', 0.5);
    }

    public static playMoney() {
        // "Cash Register": Multi-tone
        this.playTone(2000, 'square', 0.1, 0);
        this.playTone(2500, 'sine', 0.2, 0.05);
        this.playTone(3000, 'sine', 0.3, 0.1);
    }
}
