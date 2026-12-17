'use client'

import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js'
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js'
import { ThreeMFLoader } from 'three/examples/jsm/loaders/3MFLoader.js'
import { Box, RotateCw } from 'lucide-react'

export interface ModelMetrics {
  xMm: number
  yMm: number
  zMm: number
  volumeCm3: number
}

interface ModelViewer3DProps {
  file?: File | null
  url?: string | null
  fileName?: string
  colorHex?: string
  heightClass?: string
  onMetrics?: (metrics: ModelMetrics) => void
}

export default function ModelViewer3D({
  file,
  url,
  fileName,
  colorHex = '#3B82F6',
  heightClass = 'h-[360px] sm:h-[420px]',
  onMetrics,
}: ModelViewer3DProps) {
  const mountRef = useRef<HTMLDivElement>(null)
  const meshMaterialRef = useRef<THREE.MeshStandardMaterial | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (meshMaterialRef.current) {
      meshMaterialRef.current.color.set(colorHex)
    }
  }, [colorHex])

  useEffect(() => {
    const container = mountRef.current
    if (!container || (!file && !url)) return

    let disposed = false
    const width = container.clientWidth || 480
    const height = container.clientHeight || 380

    const scene = new THREE.Scene()
    scene.background = new THREE.Color('#09090B')

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 2000)
    camera.position.set(160, 120, 160)

    let renderer: THREE.WebGLRenderer | null = null
    let controls: OrbitControls | null = null
    let material: THREE.MeshStandardMaterial | null = null
    let animId = 0

    const initAsync = async () => {
      await Promise.resolve()
      if (disposed) return
      setError(null)
      setLoading(true)

      try {
        renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
      } catch {
        setError('WebGL indisponible dans ce navigateur.')
        setLoading(false)
        return
      }

      renderer.setSize(width, height)
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
      container.innerHTML = ''
      container.appendChild(renderer.domElement)

      controls = new OrbitControls(camera, renderer.domElement)
      controls.enableDamping = true
      controls.dampingFactor = 0.08
      controls.autoRotate = true
      controls.autoRotateSpeed = 1.2

      scene.add(new THREE.AmbientLight(0xffffff, 0.75))
      const keyLight = new THREE.DirectionalLight(0xffffff, 1.35)
      keyLight.position.set(120, 200, 150)
      scene.add(keyLight)
      const rimLight = new THREE.DirectionalLight(0x3b82f6, 0.75)
      rimLight.position.set(-150, 80, -120)
      scene.add(rimLight)

      scene.add(new THREE.GridHelper(240, 24, 0x3b82f6, 0x27272a))

      material = new THREE.MeshStandardMaterial({
        color: new THREE.Color(colorHex),
        roughness: 0.42,
        metalness: 0.12,
      })
      meshMaterialRef.current = material

      const targetName = (file?.name || fileName || url || '').toLowerCase()

      const mountObject = (obj: THREE.Object3D) => {
        if (disposed || !material || !controls) return

        obj.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            const m = child as THREE.Mesh
            m.material = material!
            if (m.geometry && !m.geometry.attributes.normal) {
              m.geometry.computeVertexNormals()
            }
          }
        })

        const box = new THREE.Box3().setFromObject(obj)
        const size = new THREE.Vector3()
        box.getSize(size)

        const xMm = Math.round(size.x * 10) / 10
        const yMm = Math.round(size.y * 10) / 10
        const zMm = Math.round(size.z * 10) / 10
        const approxVol = Math.max(1, (size.x * size.y * size.z * 0.35) / 1000)

        onMetrics?.({
          xMm,
          yMm,
          zMm,
          volumeCm3: Math.round(approxVol * 10) / 10,
        })

        const maxDim = Math.max(size.x, size.y, size.z, 1)
        const scale = 110 / maxDim
        obj.scale.setScalar(scale)

        const scaledBox = new THREE.Box3().setFromObject(obj)
        const scaledCenter = new THREE.Vector3()
        scaledBox.getCenter(scaledCenter)

        obj.position.x -= scaledCenter.x
        obj.position.z -= scaledCenter.z
        obj.position.y -= scaledBox.min.y

        scene.add(obj)

        camera.position.set(130, 95, 130)
        controls.target.set(0, (scaledBox.max.y - scaledBox.min.y) / 2, 0)
        controls.update()
        setLoading(false)
      }

      try {
        let buffer: ArrayBuffer
        if (file) {
          buffer = await file.arrayBuffer()
        } else if (url) {
          const res = await fetch(url)
          if (!res.ok) throw new Error('Impossible de charger le fichier 3D.')
          buffer = await res.arrayBuffer()
        } else {
          return
        }

        if (disposed) return

        if (targetName.endsWith('.stl')) {
          const loader = new STLLoader()
          const geometry = loader.parse(buffer)
          const mesh = new THREE.Mesh(geometry, material)
          mesh.rotation.x = -Math.PI / 2
          mountObject(mesh)
        } else if (targetName.endsWith('.obj')) {
          const loader = new OBJLoader()
          const text = new TextDecoder().decode(buffer)
          const group = loader.parse(text)
          mountObject(group)
        } else if (targetName.endsWith('.3mf')) {
          const loader = new ThreeMFLoader()
          const group = loader.parse(buffer)
          group.rotation.x = -Math.PI / 2
          mountObject(group)
        } else {
          throw new Error('Format 3D non supporté (.STL, .OBJ, .3MF).')
        }
      } catch (err) {
        if (!disposed) {
          setError(err instanceof Error ? err.message : 'Erreur de lecture du modèle 3D.')
          setLoading(false)
        }
        return
      }

      const animate = () => {
        if (disposed || !renderer || !controls) return
        animId = requestAnimationFrame(animate)
        controls.update()
        renderer.render(scene, camera)
      }
      animate()
    }

    initAsync()

    const handleResize = () => {
      if (!container || disposed || !renderer) return
      const w = container.clientWidth || 480
      const h = container.clientHeight || 380
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h)
    }
    window.addEventListener('resize', handleResize)

    return () => {
      disposed = true
      cancelAnimationFrame(animId)
      window.removeEventListener('resize', handleResize)
      controls?.dispose()
      material?.dispose()
      renderer?.dispose()
      if (container) container.innerHTML = ''
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file, url, fileName])

  if (!file && !url) {
    return (
      <div
        className={`flex ${heightClass} flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 bg-[#09090B] p-6 text-center`}
      >
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-500/10 text-[#3B82F6]">
          <Box className="h-7 w-7" />
        </div>
        <p className="mt-3 text-sm font-bold text-white">Visionneuse 3D Interactive</p>
        <p className="mt-1 max-w-xs text-xs text-zinc-400">
          Importez un fichier .STL, .OBJ ou .3MF pour le faire pivoter et vérifier ses proportions.
        </p>
      </div>
    )
  }

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border border-white/10 bg-[#09090B] ${heightClass}`}
    >
      <div ref={mountRef} className="h-full w-full" />
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/70 text-xs font-semibold text-white">
          Chargement du modèle 3D...
        </div>
      )}
      {error && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/85 p-6 text-center text-xs font-semibold text-[#EF4444]">
          {error}
        </div>
      )}
      {!loading && !error && (
        <div className="pointer-events-none absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-black/70 px-2.5 py-1 text-[11px] text-zinc-300 backdrop-blur">
          <RotateCw className="h-3 w-3 text-[#3B82F6]" /> Glisser pour tourner · Molette/Pincer pour
          zoomer
        </div>
      )}
    </div>
  )
}
