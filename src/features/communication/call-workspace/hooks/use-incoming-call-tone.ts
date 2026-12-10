import { useEffect } from 'react';

export function useIncomingCallTone(audible: boolean) {
  useEffect(() => {
    if (!audible || typeof AudioContext === 'undefined') return;
    const audio = new AudioContext();
    const ring = () => {
      if (audio.state !== 'running') return;
      const start = audio.currentTime;
      for (const [time, frequency] of [
        [start, 440],
        [start + 0.19, 554],
      ] as const) {
        const tone = audio.createOscillator();
        const volume = audio.createGain();
        tone.frequency.value = frequency;
        volume.gain.setValueAtTime(0.06, time);
        volume.gain.exponentialRampToValueAtTime(0.001, time + 0.14);
        tone.connect(volume).connect(audio.destination);
        tone.start(time);
        tone.stop(time + 0.15);
      }
    };
    void audio
      .resume()
      .then(ring)
      .catch(() => undefined);
    const timer = window.setInterval(ring, 2200);
    return () => {
      window.clearInterval(timer);
      void audio.close().catch(() => undefined);
    };
  }, [audible]);
}
