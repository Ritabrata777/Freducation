import { useEffect, useRef } from "react";
import * as THREE from "three";

interface AtlasCanvasProps {
  /** Normalized 0..1 page scroll progress, updated without React re-renders. */
  scrollProgressRef: React.MutableRefObject<number>;
  /** Instantaneous normalized scroll velocity for subtle starfield/ring impulse. */
  scrollVelocityRef: React.MutableRefObject<number>;
  /** Respects user's motion preference (`useMotionPref`). */
  motionEnabled: boolean;
}

interface ShardDatum {
  radius: number;
  theta: number;
  phi: number;
  speed: number;
  tiltX: number;
  tiltZ: number;
  tier: number; // -1, 0, 1 for exploded vertical layering
}

function createSoftParticleTexture(): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, "rgba(255, 255, 255, 1)");
  grad.addColorStop(0.28, "rgba(230, 238, 255, 0.72)");
  grad.addColorStop(0.65, "rgba(180, 200, 235, 0.16)");
  grad.addColorStop(1, "rgba(0, 0, 0, 0)");

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function bellCurve(center: number, width: number, x: number): number {
  const d = (x - center) / width;
  return Math.exp(-d * d);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Full-viewport fixed WebGL 3D stage rendering the Freducation "Knowledge Atlas"
 * kinetic astrolabe and orbital shard constellation, choreographed by scroll progress
 * and cursor parallax.
 */
export function AtlasCanvas({
  scrollProgressRef,
  scrollVelocityRef,
  motionEnabled,
}: AtlasCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || typeof window === "undefined") return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      // Gracefully fall back to CSS gradient/aurora background if WebGL is unavailable.
      return;
    }

    const width = window.innerWidth;
    const height = window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x111111, 0.042);

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 100);
    camera.position.set(0, 0.15, 7.4);

    // --- Lighting ---
    const ambient = new THREE.AmbientLight(0xdce6ff, 0.55);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.8);
    keyLight.position.set(5, 7, 6);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 2.1);
    rimLight.position.set(-6, -2, -5);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0xe2e8f0, 1.1);
    fillLight.position.set(4, -5, 3);
    scene.add(fillLight);

    const coreLight = new THREE.PointLight(0xffffff, 3.2, 16, 1.6);
    coreLight.position.set(0, 0, 0);
    scene.add(coreLight);

    // --- Atlas Sculpture Root ---
    const atlasGroup = new THREE.Group();
    scene.add(atlasGroup);

    // 1. Inner Core: faceted obsidian crystal + geodesic wireframe + luminous nucleus
    const coreGeo = new THREE.IcosahedronGeometry(1.08, 1);
    const coreMat = new THREE.MeshPhysicalMaterial({
      color: 0x181a20,
      metalness: 0.82,
      roughness: 0.18,
      clearcoat: 1.0,
      clearcoatRoughness: 0.12,
      emissive: 0x1e293b,
      emissiveIntensity: 0.35,
      flatShading: true,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    atlasGroup.add(coreMesh);

    const coreWireGeo = new THREE.IcosahedronGeometry(1.24, 2);
    const coreWireMat = new THREE.MeshBasicMaterial({
      color: 0xe2e8f0,
      wireframe: true,
      transparent: true,
      opacity: 0.24,
    });
    const coreWire = new THREE.Mesh(coreWireGeo, coreWireMat);
    atlasGroup.add(coreWire);

    const nucleusGeo = new THREE.OctahedronGeometry(0.52, 0);
    const nucleusMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.9,
    });
    const nucleusMesh = new THREE.Mesh(nucleusGeo, nucleusMat);
    atlasGroup.add(nucleusMesh);

    // 2. Three Precision Orbital Gimbal Rings
    const ringMatPrimary = new THREE.MeshStandardMaterial({
      color: 0xdbe2ea,
      metalness: 0.9,
      roughness: 0.22,
    });
    const ringMatSecondary = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      metalness: 0.85,
      roughness: 0.28,
    });

    const ring1Group = new THREE.Group();
    const ring1Geo = new THREE.TorusGeometry(1.78, 0.022, 18, 128);
    const ring1Mesh = new THREE.Mesh(ring1Geo, ringMatPrimary);
    ring1Group.add(ring1Mesh);

    // Precision degree ticks on outer ring
    const tickGeo = new THREE.BoxGeometry(0.018, 0.09, 0.018);
    const tickMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.65,
    });
    const tickCount = 24;
    const ticksMesh = new THREE.InstancedMesh(tickGeo, tickMat, tickCount);
    const tickDummy = new THREE.Object3D();
    for (let i = 0; i < tickCount; i++) {
      const a = (i / tickCount) * Math.PI * 2;
      tickDummy.position.set(Math.cos(a) * 1.88, Math.sin(a) * 1.88, 0);
      tickDummy.rotation.set(0, 0, a + Math.PI / 2);
      tickDummy.updateMatrix();
      ticksMesh.setMatrixAt(i, tickDummy.matrix);
    }
    ring1Group.add(ticksMesh);
    atlasGroup.add(ring1Group);

    const ring2Group = new THREE.Group();
    const ring2Geo = new THREE.TorusGeometry(2.22, 0.016, 16, 128);
    const ring2Mesh = new THREE.Mesh(ring2Geo, ringMatSecondary);
    ring2Group.add(ring2Mesh);
    atlasGroup.add(ring2Group);

    const ring3Group = new THREE.Group();
    const ring3Geo = new THREE.TorusGeometry(2.68, 0.013, 14, 140);
    const ring3Mesh = new THREE.Mesh(ring3Geo, ringMatPrimary);
    ring3Group.add(ring3Mesh);
    atlasGroup.add(ring3Group);

    // 3. Instanced Knowledge Shards (48 floating glass index plates)
    const shardCount = 48;
    const shardGeo = new THREE.BoxGeometry(0.32, 0.44, 0.022);
    const shardMat = new THREE.MeshPhysicalMaterial({
      color: 0xf1f5f9,
      metalness: 0.45,
      roughness: 0.18,
      clearcoat: 0.9,
      transparent: true,
      opacity: 0.78,
    });
    const shardsMesh = new THREE.InstancedMesh(shardGeo, shardMat, shardCount);
    atlasGroup.add(shardsMesh);

    const shards: ShardDatum[] = Array.from({ length: shardCount }, (_, i) => {
      // Deterministic golden-angle distribution for clean aesthetic balance
      const golden = 2.399963229728653;
      const theta = i * golden;
      const phi = Math.acos(1 - (2 * (i + 0.5)) / shardCount);
      return {
        radius: 2.35 + ((i * 7) % 11) * 0.14,
        theta,
        phi,
        speed: 0.14 + (i % 5) * 0.04,
        tiltX: ((i % 7) - 3) * 0.18,
        tiltZ: ((i % 5) - 2) * 0.22,
        tier: (i % 3) - 1, // -1, 0, +1
      };
    });

    // 4. Volumetric Deep-Space Particle Dust
    const particleCount = 950;
    const particlePositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      const r = 4.5 + ((i * 19) % 100) * 0.16;
      const angle = i * 2.399963;
      const y = (((i * 37) % 100) / 100 - 0.5) * 14;
      particlePositions[i * 3] = Math.cos(angle) * r;
      particlePositions[i * 3 + 1] = y;
      particlePositions[i * 3 + 2] = Math.sin(angle) * r - 2.0;
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute("position", new THREE.BufferAttribute(particlePositions, 3));
    const particleTexture = createSoftParticleTexture();
    const particleMat = new THREE.PointsMaterial({
      color: 0xe2e8f0,
      size: 0.085,
      map: particleTexture ?? undefined,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    // --- Interaction & Resize State ---
    const pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };
    const handlePointerMove = (e: PointerEvent) => {
      pointer.targetX = (e.clientX / window.innerWidth - 0.5) * 2;
      pointer.targetY = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener("pointermove", handlePointerMove, { passive: true });

    const handleResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", handleResize);

    // --- Animation Loop ---
    const dummy = new THREE.Object3D();
    const clock = new THREE.Clock();
    let smoothedScroll = scrollProgressRef.current;
    let rafId = 0;

    const renderFrame = (elapsed: number, activeMotion: boolean) => {
      const targetScroll = scrollProgressRef.current;
      smoothedScroll = activeMotion ? lerp(smoothedScroll, targetScroll, 0.085) : targetScroll;
      const p = smoothedScroll;

      const vel = activeMotion ? Math.min(Math.abs(scrollVelocityRef.current) * 0.002, 0.5) : 0;

      pointer.x = activeMotion ? lerp(pointer.x, pointer.targetX, 0.05) : 0;
      pointer.y = activeMotion ? lerp(pointer.y, pointer.targetY, 0.05) : 0;

      // Chapter weights across 0..1 scroll progress:
      // 0.00..0.20 Hero | 0.20..0.46 Dissected Anatomy | 0.46..0.72 Regions Lookbook
      // 0.72..0.88 Protocol Convergence | 0.88..1.00 Portal Zoom
      const explodeFactor = bellCurve(0.33, 0.13, p);
      const sweepFactor = bellCurve(0.59, 0.13, p);
      const convergeFactor = bellCurve(0.79, 0.1, p);
      const portalFactor = smoothstep(0.84, 1.0, p);

      const isMobile = window.innerWidth < 768;
      const responsiveScale = isMobile ? 0.72 : 1.0;

      // Camera choreography
      const camX =
        lerp(0.0, 1.45, explodeFactor) * 0.65 -
        sweepFactor * (isMobile ? 0.5 : 1.25) +
        pointer.x * 0.35;
      const camY =
        0.15 + explodeFactor * 0.25 - convergeFactor * 0.15 - pointer.y * 0.25;
      const camZ =
        lerp(7.35, 8.2, explodeFactor) -
        portalFactor * 3.85 +
        sweepFactor * 0.55;

      camera.position.set(camX, camY, camZ);
      camera.lookAt(
        lerp(0, -0.55, explodeFactor) + sweepFactor * 0.4,
        lerp(0, 0.1, explodeFactor),
        0
      );

      // Atlas root position & gentle rotation
      const baseSpin = activeMotion ? elapsed * 0.14 : 0.4;
      atlasGroup.position.x = isMobile
        ? 0
        : lerp(0.95, -1.15, explodeFactor) + sweepFactor * 1.1 - portalFactor * 0.95;
      atlasGroup.position.y = lerp(0.05, 0.0, portalFactor);
      atlasGroup.scale.setScalar(responsiveScale * (1 + portalFactor * 0.22));
      atlasGroup.rotation.y = baseSpin + p * Math.PI * 2.2 + pointer.x * 0.25;
      atlasGroup.rotation.x = Math.sin(baseSpin * 0.6) * 0.12 - pointer.y * 0.18;

      // Core & wireframe separation on explode
      const coreScale = 1.0 - explodeFactor * 0.18 + portalFactor * 0.15;
      coreMesh.scale.setScalar(coreScale);
      coreMesh.rotation.y = -baseSpin * 1.3;
      coreWire.scale.setScalar(1.0 + explodeFactor * 0.52 + vel * 0.15);
      coreWireMat.opacity = 0.22 + explodeFactor * 0.25 + portalFactor * 0.22;
      nucleusMesh.scale.setScalar(1.0 + explodeFactor * 0.65 + Math.sin(elapsed * 2.2) * 0.06);
      coreLight.intensity = 2.6 + explodeFactor * 2.4 + portalFactor * 4.2;

      // Gimbal Rings choreography:
      // Normally nested as an astrolabe; on explodeFactor they separate vertically into 3 tiers
      ring1Group.position.y = explodeFactor * 1.35;
      ring1Group.rotation.x = lerp(0.85, Math.PI / 2, explodeFactor) + baseSpin * 0.55;
      ring1Group.rotation.y = lerp(0.42, 0.0, explodeFactor) + baseSpin * 0.4;
      ring1Group.rotation.z = p * Math.PI * 1.5;

      ring2Group.position.y = 0;
      ring2Group.rotation.x = lerp(-0.62, Math.PI / 2, explodeFactor) - baseSpin * 0.42;
      ring2Group.rotation.y = lerp(0.78, 0.0, explodeFactor) + baseSpin * 0.35;
      ring2Group.rotation.z = -p * Math.PI * 1.1;

      ring3Group.position.y = -explodeFactor * 1.35;
      ring3Group.rotation.x = lerp(0.32, Math.PI / 2, explodeFactor) + baseSpin * 0.28;
      ring3Group.rotation.y = lerp(-0.55, 0.0, explodeFactor) - baseSpin * 0.25;
      ring3Group.rotation.z = p * Math.PI * 0.85;

      // Knowledge Shards orbital constellation
      for (let i = 0; i < shardCount; i++) {
        const s = shards[i];
        const t = activeMotion ? elapsed * s.speed : i * 0.2;
        const theta = s.theta + t + p * Math.PI * 1.8;

        // Radius expands during Anatomy & Regions, tightens during Protocol & Portal
        const radialScale =
          1 + explodeFactor * 0.48 + sweepFactor * 0.35 - convergeFactor * 0.22 - portalFactor * 0.15;
        const r = s.radius * radialScale;

        // Flattens into layered horizontal bands on explode, flows in wide wave on sweep
        const sphericalY = r * Math.cos(s.phi);
        const tieredY = s.tier * 1.32 + Math.sin(theta * 2) * 0.16;
        const y = lerp(sphericalY, tieredY, explodeFactor * 0.88);
        const horizontalPull = lerp(Math.sin(s.phi), 1.0, explodeFactor * 0.72);

        const x = r * horizontalPull * Math.cos(theta);
        const z = r * horizontalPull * Math.sin(theta);

        dummy.position.set(x, y, z);
        dummy.lookAt(0, y * 0.35, 0);
        dummy.rotateX(s.tiltX + sweepFactor * 0.4);
        dummy.rotateZ(s.tiltZ);
        const sScale = 1 - portalFactor * 0.25 + explodeFactor * 0.12;
        dummy.scale.setScalar(sScale);
        dummy.updateMatrix();
        shardsMesh.setMatrixAt(i, dummy.matrix);
      }
      shardsMesh.instanceMatrix.needsUpdate = true;

      // Subtle background particle drift
      particles.rotation.y = (activeMotion ? elapsed * 0.018 : 0) + p * 0.65;
      particles.rotation.x = p * 0.22;

      renderer.render(scene, camera);
    };

    if (!motionEnabled) {
      // Render a crisp single static frame and update only on scroll/resize when motion is disabled
      renderFrame(0, false);
      const onScrollStatic = () => renderFrame(0, false);
      window.addEventListener("scroll", onScrollStatic, { passive: true });
      return () => {
        window.removeEventListener("scroll", onScrollStatic);
        window.removeEventListener("pointermove", handlePointerMove);
        window.removeEventListener("resize", handleResize);
        disposeScene();
      };
    }

    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      renderFrame(clock.getElapsedTime(), true);
    };
    rafId = window.requestAnimationFrame(animate);

    function disposeScene() {
      window.cancelAnimationFrame(rafId);
      coreGeo.dispose();
      coreMat.dispose();
      coreWireGeo.dispose();
      coreWireMat.dispose();
      nucleusGeo.dispose();
      nucleusMat.dispose();
      ring1Geo.dispose();
      ring2Geo.dispose();
      ring3Geo.dispose();
      ringMatPrimary.dispose();
      ringMatSecondary.dispose();
      tickGeo.dispose();
      tickMat.dispose();
      shardGeo.dispose();
      shardMat.dispose();
      particleGeo.dispose();
      particleMat.dispose();
      particleTexture?.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode) {
        renderer.domElement.parentNode.removeChild(renderer.domElement);
      }
    }

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("resize", handleResize);
      disposeScene();
    };
  }, [motionEnabled, scrollProgressRef, scrollVelocityRef]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none"
    />
  );
}
