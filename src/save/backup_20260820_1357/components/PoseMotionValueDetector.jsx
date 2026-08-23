import React from 'react'

// Define the connections to draw the stick-figure skeleton
const POSE_CONNECTIONS = [
  [11,12], [11,13], [13,15], [12,14], [14,16], // Arms & Shoulders
  [23,24], [23,25], [25,27], [24,26], [26,28], // Legs & Hips
  [11,23], [12,24]                             // Torso
]

export default function PoseMotionValueDetector({ onPoseDetected }) {
  const videoRef = React.useRef(null)
  const canvasRef = React.useRef(null)
  const poseRef = React.useRef(null)
  const rafRef = React.useRef(0)
  const waitingGesture = React.useRef(false)
  const startedRef = React.useRef(false)

  // --- Asset Loading Configuration ---
  const PUBLIC_BASE = import.meta.env.BASE_URL; 
  const LOCAL_BASE = new URL(`${PUBLIC_BASE}vendor/mediapipe/`, window.location.href).href
  const CDN_UNPKG = 'https://unpkg.com/@mediapipe/pose@0.5.167/'
  const CDN_JSD   = 'https://cdn.jsdelivr.net/npm/@mediapipe/pose@0.5.167/'
  const BASES = [LOCAL_BASE, CDN_UNPKG, CDN_JSD]

  const loadTag = (src) => new Promise((res, rej) => {
    const s = document.createElement('script')
    s.src = src; s.async = true
    s.onload = () => res(src)
    s.onerror = () => rej(new Error(`Failed to load <script> ${src}`))
    document.head.appendChild(s)
  })

  async function probeBase(base) {
    try {
      const checks = await Promise.all([
        fetch(base + 'pose.js', { cache: 'no-store' }),
        fetch(base + 'pose_solution_packed_assets_loader.js', { cache: 'no-store' }),
        fetch(base + 'pose_solution_packed_assets.data', { cache: 'no-store' }),
      ])
      return checks.every(r => r.ok)
    } catch { return false }
  }

  async function loadPoseFrom(baseHref) {
    if (baseHref === LOCAL_BASE) {
      const ok = await probeBase(baseHref)
      if (!ok) throw new Error(`Local assets missing at ${baseHref}`)
    }
    await loadTag(`${baseHref}pose.js`)
    const PoseNS = window.Pose || window.pose
    const PoseCtor = PoseNS?.Pose || PoseNS
    if (typeof PoseCtor !== 'function') throw new Error('Pose constructor not found')

    const pose = new PoseCtor({ locateFile: (f) => baseHref + f })
    pose.onResults(onResults) 
    if (typeof pose.initialize === 'function') await pose.initialize()
    pose.setOptions({
      selfieMode: true,
      modelComplexity: 0,
      smoothLandmarks: true,
      enableSegmentation: false,
      minDetectionConfidence: 0.4, 
      minTrackingConfidence: 0.4,
    })
    return pose
  }

  async function loadPose() {
    let lastErr = null
    for (const base of BASES) {
      try {
        const p = await loadPoseFrom(base)
        return p
      } catch (e) { lastErr = e }
    }
    throw lastErr || new Error('All pose bases failed')
  }

  // --- Green Motion Drawing Logic ---
  const onResults = React.useCallback((res) => {
    const lm = res.poseLandmarks
    
    if (onPoseDetected) onPoseDetected(lm)

    const canvas = canvasRef.current
    const video = videoRef.current
    if (!canvas || !video) return

    // Keep the internal drawing resolution tied to the camera data
    canvas.width = video.videoWidth || 640
    canvas.height = video.videoHeight || 480
    const ctx = canvas.getContext('2d')
    ctx.clearRect(0, 0, canvas.width, canvas.height)
	
	// 🚨 NEW: Adjust this number to make the skeleton bigger or smaller!
    // 0.5 is half size, 0.7 is 70%, 1.0 is normal size.
    const SKELETON_SCALE = 0.3; 

    ctx.save(); // Save the normal canvas state
    // Move to the center, scale down, and move back
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.scale(SKELETON_SCALE, SKELETON_SCALE);
    ctx.translate(-canvas.width / 2, -canvas.height / 2);

    // Draw the green player skeleton
    if (lm) {
      ctx.fillStyle = '#00ff00'
      ctx.strokeStyle = '#00ff00'
      // Thicker lines since this is scaling up to full screen
      ctx.lineWidth = 10 

      // Draw standard bone connections
      POSE_CONNECTIONS.forEach(([i, j]) => {
        const p1 = lm[i], p2 = lm[j]
        if (p1 && p2 && p1.visibility > 0.5 && p2.visibility > 0.5) {
          ctx.beginPath()
          ctx.moveTo(p1.x * canvas.width, p1.y * canvas.height)
          ctx.lineTo(p2.x * canvas.width, p2.y * canvas.height)
          ctx.stroke()
        }
      })

      // Draw the individual joints
      lm.forEach((p) => {
        if (p && p.visibility > 0.5) {
          ctx.beginPath()
          ctx.arc(p.x * canvas.width, p.y * canvas.height, 12, 0, 2 * Math.PI)
          ctx.fill()
        }
      })
    }
  }, [onPoseDetected])

  // --- Main Loop & Initialization ---
  const loop = React.useCallback(async () => {
    const v = videoRef.current
    if (poseRef.current && v && v.readyState >= 2) {
      try { await poseRef.current.send({ image: v }) } catch {}
    }
    rafRef.current = requestAnimationFrame(loop)
  }, [])

  const start = React.useCallback(async () => {
    if (startedRef.current) return
    startedRef.current = true
    try {
      poseRef.current = await loadPose()
      const v = videoRef.current
      v.playsInline = true; v.muted = true; v.autoplay = true
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode:'user', width:640, height:480 }, audio:false })
      v.srcObject = stream
      await v.play().catch(()=>{})
      for (let i=0;i<2;i++) if (poseRef.current && v.readyState>=2) await poseRef.current.send({ image:v })
      
      rafRef.current = requestAnimationFrame(loop)
    } catch (e) {
      waitingGesture.current = true
      startedRef.current = false
    }
  }, [loop])

  React.useEffect(() => {
    if (!window.isSecureContext && !location.origin.startsWith('http://localhost')) return
    start()
    const retry = () => { if (waitingGesture.current) start() }
    window.addEventListener('pointerdown', retry)
    window.addEventListener('keydown', retry)
    
    return () => {
      window.removeEventListener('pointerdown', retry)
      window.removeEventListener('keydown', retry)
      cancelAnimationFrame(rafRef.current)
      try { poseRef.current?.close() } catch {}
      const s = videoRef.current?.srcObject; if (s) s.getTracks().forEach(t => t.stop())
    }
  }, [start])

  // --- Component Render ---
  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      width: '100vw',
      height: '100vh',
      zIndex: 99999,
      // CRITICAL: pointerEvents 'none' ensures the user can still click 
      // the game scene behind the invisible canvas.
      pointerEvents: 'none', 
    }}>
      {/* 
        Video element feeding the MediaPipe AI. 
        It is now completely invisible, but actively running. 
      */}
      <video
        ref={videoRef}
        style={{ position: 'absolute', opacity: 0, width: '1px', height: '1px' }}
      />
      {/* 
        Canvas overlay drawing the green skeleton.
        objectFit 'cover' scales the drawing perfectly to touch the edges of the screen.
      */}
      <canvas
        ref={canvasRef}
        style={{ 
          position: 'absolute', 
          width: '100%', 
          height: '100%', 
          objectFit: 'cover'
        }}
      />
    </div>
  )
}