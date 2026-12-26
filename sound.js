const takes = {
  vale: [
    1,
    [
      "Pilot, look up. That's Vesper. We have one launch window left.",
      "The avenue's clear. Head straight for the tower. I'll meet you at the gate.",
      "You're carrying the last world engine. Get it into solid rock.",
      "Ignition confirmed. You're clear of the tower.",
      "I've got your signal back. How's the ground out there?",
      'Both worlds are moving. My God, look at that sky.',
    ],
  ],
  mara: [
    179,
    [
      "Flight deck to ground. We've got a pilot. Seal the hatch.",
      'Three. Two. One. Light it.',
      "There's light down there. Along the river. Those are villages.",
      "Heat shield's holding. Keep us inside the corridor.",
      'Crosswind from the west. Line up and brake before touchdown.',
      "We're down. Deploy the engine, then link both magnetic fields.",
      'Two suns. Two stable orbits. We made it.',
    ],
  ],
}
const cues = {
  vale: [
    [0, 5.65],
    [6, 5.65],
    [12.25, 5],
    [19.7, 3.9],
    [26, 3.65],
    [30.1, 5.5],
  ],
  mara: [
    [0.5, 5.15],
    [6.16, 5.46],
    [12.27, 5.5],
    [18.5, 5.12],
    [24.2, 5.5],
    [30.1, 5.6],
    [36.8, 4.9],
  ],
}
export function mixer() {
  const context = new AudioContext(),
    ctx = context,
    master = ctx.createGain(),
    limiter = ctx.createDynamicsCompressor()
  master.connect(limiter).connect(ctx.destination)
  master.gain.value = 0.85
  const buffers = {},
    stems = {},
    voices = {},
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
  const wave = noise.getChannelData(0)
  for (let j = 0; j < wave.length; j++) wave[j] = Math.random() * 2 - 1
  let muted = false,
    serial = 0,
    lastFoot = 0
  const sub = document.getElementById('sub')
  const ready = Promise.all(
    ['street', 'burn', 'vale', 'mara', 'wind', 'score', 'heli', 'hatch', 'drill'].map(async (name) => {
      try {
        buffers[name] = await ctx.decodeAudioData(await (await fetch('audio/' + name + '.mp3')).arrayBuffer())
      } catch (e) {
        console.warn(name, e)
      }
    }),
  )
  function node(buffer, volume, loop = false, rate = 1, cut = 18000, high = false) {
    const src = ctx.createBufferSource(),
      gain = ctx.createGain(),
      filter = ctx.createBiquadFilter()
    src.buffer = buffer
    src.loop = loop
    src.playbackRate.value = rate
    filter.frequency.value = cut
    filter.Q.value = 0.3
    filter.type = high ? 'highpass' : 'lowpass'
    src.connect(filter).connect(gain).connect(master)
    gain.gain.value = volume
    return { src, gain, filter }
  }
  function bed(name, v, rate = 1, fade = 1, from = 0, cut = 18000, end = 0) {
    const now = ctx.currentTime
    if (stems[name]) {
      const a = stems[name]
      a.gain.gain.setTargetAtTime(0, now, fade * 0.24)
      a.src.stop(now + fade * 1.4)
      delete stems[name]
    }
    if (!v || !buffers[name]) return
    let a = (stems[name] = node(buffers[name], 0, true, rate, cut))
    if (end) {
      a.src.loopStart = from
      a.src.loopEnd = end
    }
    a.src.start(now, from)
    a.gain.gain.setTargetAtTime(v, now, fade * 0.3)
  }
  let rotor
  function pass(t, x, z, yaw) {
    if (!rotor) return
    let ang = t * 0.216 + 0.42,
      dx = 8.41 * Math.cos(ang) - x,
      dz = 12.5 - 42.1 * Math.sin(ang) - z
    let range = Math.hypot(dx, 25, dz)
    rotor.gain.gain.setTargetAtTime(0.47 * (24 / range) ** 1.6, ctx.currentTime, 0.12)
    rotor.pan.pan.setTargetAtTime((dx * Math.cos(yaw) - dz * Math.sin(yaw)) / range, ctx.currentTime, 0.1)
  }
  function heli(on) {
    if (rotor) {
      rotor.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.45)
      rotor.src.stop(ctx.currentTime + 2)
      rotor = null
    }
    if (on && buffers.heli) {
      rotor = node(buffers.heli, 0, true, 0.98, 7600)
      const pan = ctx.createStereoPanner()
      rotor.pan = pan
      rotor.gain.disconnect()
      rotor.gain.connect(pan).connect(master)
      rotor.src.loopStart = 0.1
      rotor.src.loopEnd = 6.8
      rotor.src.start()
    }
  }
  function fx(name, v = 1, rate = 1) {
    if (!buffers[name]) return
    const a = node(buffers[name], v, false, rate)
    a.src.start()
    return a
  }
  function impact(power = 1, hz = 170, duration = 0.3, delay = 0) {
    const a = node(noise, power, false, 1, hz),
      now = ctx.currentTime + delay
    a.gain.gain.setValueAtTime(power, now)
    a.gain.gain.exponentialRampToValueAtTime(0.0001, now + duration)
    a.src.start(now)
    a.src.stop(now + duration)
  }
  function tick(f = 1160, d = 0.06, v = 0.045) {
    const src = ctx.createOscillator(),
      gain = ctx.createGain(),
      now = ctx.currentTime
    src.frequency.value = f
    src.connect(gain).connect(master)
    gain.gain.setValueAtTime(v, now)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + d)
    src.start()
    src.stop(now + d)
  }
  let speech = null
  function say(name, i) {
    const id = ++serial
    if (speech) {
      try {
        speech.src.stop()
      } catch {}
      speech = null
    }
    let [off, dur] = cues[name][i],
      now = ctx.currentTime
    sub.innerHTML = '<b>' + (name === 'mara' ? 'MARA' : 'VALE') + '</b>' + takes[name][1][i]
    sub.classList.add('show')
    tick(1230)
    impact(0.08, 8000, 0.1)
    const finish = () => {
      if (serial === id) {
        sub.classList.remove('show')
        tick(820, 0.08, 0.02)
        speech = null
      }
    }
    if (!buffers[name]) {
      setTimeout(finish, dur * 1000)
      return
    }
    let a = (speech = node(buffers[name], 1.05, false, 1, 5300))
    const high = ctx.createBiquadFilter()
    high.type = 'highpass'
    high.frequency.value = 230
    a.src.disconnect()
    a.src.connect(high).connect(a.filter)
    const analyser = ctx.createAnalyser()
    analyser.fftSize = 256
    a.gain.connect(analyser)
    voices[name] = analyser
    a.src.start(now, off, dur)
    a.src.onended = finish
  }
  let arr = new Float32Array(256)
  function level(name) {
    if (!voices[name] || !speech) return 0
    voices[name].getFloatTimeDomainData(arr)
    let x = 0
    for (let v of arr) x += v * v
    return Math.min(1, Math.sqrt(x / 256) * 9)
  }
  function foot(t, speed, desert) {
    if (speed < 0.4 || (t - lastFoot > 0 && t - lastFoot < Math.max(0.245, 0.54 - speed * 0.041))) return
    lastFoot = t
    impact(1.1, 235 + Math.random() * 65, 0.19)
    impact(0.17, desert ? 3800 : 1750, 0.1, 0.019)
    impact(0.12, 890, 0.13, 0.084)
  }
  function mute() {
    muted = !muted
    master.gain.setTargetAtTime(muted ? 0 : 0.85, ctx.currentTime, 0.05)
    return muted
  }
  function stop() {
    heli(false)
    serial++
    if (speech) speech.src.stop()
    sub.classList.remove('show')
    for (let n in stems) bed(n, 0, 1, 0.2)
  }
  return {
    ready,
    fx,
    heli,
    pass,
    bed,
    tick,
    say,
    level,
    foot,
    impact,
    mute,
    stop,
    start: () => ctx.resume(),
    pause: () => ctx.suspend(),
  }
}
