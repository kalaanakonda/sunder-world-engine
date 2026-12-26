const takes = {
  vale: [
    1,
    [
      'Incoming! Get to launch control. Stay in the middle of the avenue.',
      'Both Earths are firing. Meridian One is our last ship.',
      'Take this key. Drop the reactor into their core, then get clear.',
      'Missiles crossing your nose. Keep climbing, Meridian.',
    ],
  ],
  mara: [
    179,
    [
      'Reactor secured. Get in the left seat. I’ll cover navigation.',
      'Seals green. Hold on. We’re going straight through the barrage.',
      'There it is. Another Earth. Look at all those launches.',
      'Entering their atmosphere. Keep our heat shield aligned.',
      'There’s the breach. We’re going down through the crust.',
      'Inner core dead ahead. Your key is live. Release the reactor.',
      'Contact! Hit the light drive. Now!',
      'We made it out. Look down.',
    ],
  ],
}
const cues = {
  vale: [
    [0, 5.65],
    [6.47, 5.12],
    [12.11, 5.55],
    [18.52, 5.06],
  ],
  mara: [
    [0, 5.55],
    [6.23, 5.4],
    [12.22, 5.31],
    [19.18, 4.4],
    [25.58, 3.95],
    [30.14, 5.35],
    [36.97, 4.5],
    [44.62, 2.9],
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
    ['street', 'burn', 'vale', 'mara', 'wind', 'score', 'heli', 'hatch', 'blast', 'pass'].map(
      async (name) => {
        try {
          buffers[name] = await ctx.decodeAudioData(
            await (await fetch('audio/' + name + '.mp3')).arrayBuffer(),
          )
        } catch (e) {
          console.warn(name, e)
        }
      },
    ),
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
  function fx(name, v = 1, rate = 1, pan = 0) {
    if (!buffers[name]) return
    const a = node(buffers[name], v, false, rate)
    if (pan) {
      const p = ctx.createStereoPanner()
      p.pan.value = pan
      a.gain.disconnect()
      a.gain.connect(p).connect(master)
    }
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
