import { useEffect, useRef } from 'react'
import * as THREE from 'three'

/** Purely decorative Three.js scene. No data, no network, no GPU-heavy work. */
export function CoreScene({ className = '' }: { className?: string }) {
  const hostRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const host = hostRef.current
    if (!host) return
    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true })
    } catch {
      return
    }

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100)
    camera.position.set(0, 0, 7.5)

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75))
    renderer.setClearColor(0x000000, 0)
    host.appendChild(renderer.domElement)
    renderer.domElement.style.width = '100%'
    renderer.domElement.style.height = '100%'
    renderer.domElement.style.display = 'block'

    const group = new THREE.Group()
    scene.add(group)

    const accent = new THREE.Color('#39ff14')
    const cyan = new THREE.Color('#22d3ee')

    const shell = new THREE.Mesh(
      new THREE.IcosahedronGeometry(2.1, 1),
      new THREE.MeshBasicMaterial({ color: accent, wireframe: true, transparent: true, opacity: 0.28 }),
    )
    group.add(shell)

    const inner = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.15, 0),
      new THREE.MeshBasicMaterial({ color: cyan, wireframe: true, transparent: true, opacity: 0.5 }),
    )
    group.add(inner)

    const ringGeometry = new THREE.BufferGeometry()
    const ringPoints: number[] = []
    for (let i = 0; i <= 128; i += 1) {
      const angle = (i / 128) * Math.PI * 2
      ringPoints.push(Math.cos(angle) * 2.7, Math.sin(angle) * 0.32, Math.sin(angle) * 2.7)
    }
    ringGeometry.setAttribute('position', new THREE.Float32BufferAttribute(ringPoints, 3))
    const ring = new THREE.Line(
      ringGeometry,
      new THREE.LineBasicMaterial({ color: cyan, transparent: true, opacity: 0.4 }),
    )
    group.add(ring)

    const starGeometry = new THREE.BufferGeometry()
    const positions = new Float32Array(360 * 3)
    for (let i = 0; i < 360; i += 1) {
      const radius = 4 + Math.random() * 3
      const theta = Math.random() * Math.PI * 2
      const phi = Math.acos(2 * Math.random() - 1)
      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta)
      positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta)
      positions[i * 3 + 2] = radius * Math.cos(phi)
    }
    starGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    const stars = new THREE.Points(
      starGeometry,
      new THREE.PointsMaterial({ color: accent, size: 0.025, transparent: true, opacity: 0.7 }),
    )
    scene.add(stars)

    const pointer = { x: 0, y: 0 }
    const onPointer = (event: PointerEvent) => {
      const rect = host.getBoundingClientRect()
      pointer.x = ((event.clientX - rect.left) / rect.width - 0.5) * 2
      pointer.y = ((event.clientY - rect.top) / rect.height - 0.5) * 2
    }
    window.addEventListener('pointermove', onPointer)

    const resize = () => {
      const width = host.clientWidth || 480
      const height = host.clientHeight || 420
      renderer.setSize(width, height, false)
      camera.aspect = width / height
      camera.updateProjectionMatrix()
    }
    const observer = new ResizeObserver(resize)
    observer.observe(host)
    resize()

    let frame = 0
    let raf = 0
    const animate = () => {
      frame += 1
      group.rotation.y += 0.0035
      group.rotation.x = pointer.y * 0.25
      group.rotation.z = pointer.x * 0.12
      inner.rotation.y -= 0.007
      inner.rotation.x += 0.004
      stars.rotation.y -= 0.0006
      ring.rotation.y += 0.0015
      renderer.render(scene, camera)
      raf = requestAnimationFrame(animate)
    }
    animate()

    return () => {
      cancelAnimationFrame(raf)
      observer.disconnect()
      window.removeEventListener('pointermove', onPointer)
      renderer.dispose()
      shell.geometry.dispose()
      ;(shell.material as THREE.Material).dispose()
      inner.geometry.dispose()
      ;(inner.material as THREE.Material).dispose()
      ringGeometry.dispose()
      ;(ring.material as THREE.Material).dispose()
      starGeometry.dispose()
      ;(stars.material as THREE.Material).dispose()
      if (renderer.domElement.parentElement === host) host.removeChild(renderer.domElement)
    }
  }, [])

  return <div ref={hostRef} className={`relative ${className}`} aria-hidden="true" />
}
