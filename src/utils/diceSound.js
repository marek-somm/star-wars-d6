import diceRollUrl from "@/assets/audio/dice-roll.mp3";

const IMPACT_SECONDS = 0.18;

export function createDiceSound() {
	// Wuzzy, "Wooden dice on wodden table roll" (OpenGameArt, CC0 1.0), take 3.
	const recordingData = fetch(diceRollUrl)
		.then((response) => response.ok ? response.arrayBuffer() : null)
		.catch(() => null);
	const activeSources = new Set();
	let context;
	let recording;
	let mixer;
	let playbackGroup = 0;

	function unlock() {
		if (!window.AudioContext) return;
		try {
			if (!context) {
				context = new window.AudioContext();
				mixer = context.createDynamicsCompressor();
				mixer.threshold.value = -8;
				mixer.knee.value = 6;
				mixer.ratio.value = 12;
				mixer.connect(context.destination);
				recording = recordingData
					.then((data) => data && context.state !== "closed" ? context.decodeAudioData(data) : null)
					.catch(() => null);
			}
			if (context.state !== "running") void context.resume().catch(() => {});
		} catch {
			// The roll can continue when audio is unavailable.
		}
	}

	async function play(duration, diceCount, delay = 0, impactOnly = false) {
		const requestedStart = performance.now() + delay * 1000;
		const group = playbackGroup;
		const buffer = await recording;
		if (!buffer || group !== playbackGroup || context.state !== "running") return;

		const secondsUntilStart = (requestedStart - performance.now()) / 1000;
		const skippedTime = Math.max(0, -secondsUntilStart);
		const remaining = duration - skippedTime;
		if (remaining <= 0) return;

		const start = context.currentTime + Math.max(0, secondsUntilStart);
		const end = start + remaining;
		const speed = impactOnly ? 1 : buffer.duration / duration;
		const gain = context.createGain();
		const level = 1.1 / Math.sqrt(diceCount);
		gain.gain.setValueAtTime(level, start);
		gain.gain.setValueAtTime(level, Math.max(start, end - 0.03));
		gain.gain.linearRampToValueAtTime(0, end);
		gain.connect(mixer);

		const source = context.createBufferSource();
		source.buffer = buffer;
		source.playbackRate.value = speed;
		source.connect(gain);
		source.onended = () => {
			activeSources.delete(source);
			source.disconnect();
			gain.disconnect();
		};
		source.start(start, skippedTime * speed);
		source.stop(end);
		activeSources.add(source);
	}

	function playRoll(durationMs, diceCount) {
		if (durationMs > 0) void play(durationMs / 1000, diceCount);
	}

	function playImpacts(diceCount) {
		for (let index = 0; index < diceCount; index += 1) {
			void play(IMPACT_SECONDS, diceCount, index * 0.04, true);
		}
	}

	function stop() {
		playbackGroup += 1;
		for (const source of activeSources) source.stop();
		activeSources.clear();
	}

	function close() {
		stop();
		if (context && context.state !== "closed") void context.close().catch(() => {});
	}

	return { unlock, playRoll, playImpacts, stop, close };
}
