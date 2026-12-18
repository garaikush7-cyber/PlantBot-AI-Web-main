import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

/**
 * Interactive 3D botanical leaf specimen rendered with Three.js
 * inside the landing page AI Vision Scanner viewport.
 */
const Leaf3DViewer = () => {
  const mountRef = useRef(null);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch (err) {
      console.warn('WebGL unavailable for 3D leaf viewer:', err);
      setWebglFailed(true);
      return;
    }

    const width = container.clientWidth || 380;
    const height = container.clientHeight || 320;
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(0, 0.3, 4.7);
    camera.lookAt(0, 0.02, 0);

    // Lighting for realistic botanical sheen + futuristic emerald rim
    const ambientLight = new THREE.AmbientLight(0xd1fae5, 0.95);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.0);
    keyLight.position.set(2.5, 4.0, 3.5);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x34d399, 1.8);
    rimLight.position.set(-3.0, -1.5, -2.5);
    scene.add(rimLight);

    const underLight = new THREE.PointLight(0x10b981, 1.3, 10);
    underLight.position.set(0, -2.0, 2.0);
    scene.add(underLight);

    // Leaf root group (slightly tilted toward viewer, framed cleanly inside HUD)
    const leafRoot = new THREE.Group();
    leafRoot.scale.setScalar(0.8);
    leafRoot.position.y = -0.03;
    leafRoot.rotation.x = 0.32;
    leafRoot.rotation.z = -0.18;
    scene.add(leafRoot);

    // 1. Build parametric 3D leaf blade with organic curvature, cupping & serrated edge
    const segU = 44; // along length (base -> tip)
    const segV = 28; // across width (left -> right)
    const leafLength = 2.35;
    const maxHalfWidth = 0.88;

    const positions = [];
    const colors = [];
    const indices = [];

    const cCenter = new THREE.Color('#059669');
    const cMid = new THREE.Color('#10b981');
    const cEdge = new THREE.Color('#4ade80');
    const cTip = new THREE.Color('#86efac');
    const tempColor = new THREE.Color();

    for (let i = 0; i <= segU; i++) {
      const u = i / segU; // 0 = base, 1 = tip
      // Ovate-lanceolate leaf profile: widest around u = 0.35
      const baseProfile = Math.sin(Math.pow(u, 0.72) * Math.PI);
      const serration = 1 + 0.032 * Math.sin(u * Math.PI * 16) * Math.sin(u * Math.PI);
      const halfWidth = maxHalfWidth * baseProfile * serration;

      // Graceful longitudinal arch along midrib
      const y = (u - 0.48) * leafLength;
      const archZ = Math.sin(u * Math.PI) * 0.22 - Math.pow(u, 2.2) * 0.16;

      for (let j = 0; j <= segV; j++) {
        const vNorm = (j / segV) * 2 - 1; // -1 .. +1
        const x = vNorm * halfWidth;

        // Lateral V-fold cupping + gentle wave along margin
        const cupZ = Math.abs(vNorm) * 0.16 * Math.sin(u * Math.PI);
        const rippleZ = Math.sin(u * 12 + Math.abs(vNorm) * 4) * 0.015 * Math.abs(vNorm);
        const z = archZ + cupZ + rippleZ;

        positions.push(x, y, z);

        // Rich gradient coloring from midrib to serrated margin and tip
        const edgeMix = Math.abs(vNorm);
        tempColor.copy(cCenter).lerp(cMid, edgeMix * 0.75);
        tempColor.lerp(cEdge, Math.pow(edgeMix, 1.8) * 0.65);
        tempColor.lerp(cTip, Math.pow(u, 2.5) * 0.35);
        colors.push(tempColor.r, tempColor.g, tempColor.b);
      }
    }

    for (let i = 0; i < segU; i++) {
      for (let j = 0; j < segV; j++) {
        const a = i * (segV + 1) + j;
        const b = a + 1;
        const c = (i + 1) * (segV + 1) + j;
        const d = c + 1;
        indices.push(a, c, b);
        indices.push(b, c, d);
      }
    }

    const bladeGeo = new THREE.BufferGeometry();
    bladeGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    bladeGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    bladeGeo.setIndex(indices);
    bladeGeo.computeVertexNormals();

    const bladeMat = new THREE.MeshPhysicalMaterial({
      vertexColors: true,
      roughness: 0.34,
      metalness: 0.05,
      clearcoat: 0.45,
      clearcoatRoughness: 0.25,
      side: THREE.DoubleSide,
    });

    const bladeMesh = new THREE.Mesh(bladeGeo, bladeMat);
    leafRoot.add(bladeMesh);

    // Subtle futuristic wireframe scan overlay on the 3D leaf
    const wireMat = new THREE.MeshBasicMaterial({
      color: 0x34d399,
      wireframe: true,
      transparent: true,
      opacity: 0.14,
    });
    const wireMesh = new THREE.Mesh(bladeGeo, wireMat);
    wireMesh.position.z = 0.004;
    leafRoot.add(wireMesh);

    // 2. Central midrib + petiole stem
    const midribPoints = [];
    for (let k = -4; k <= 20; k++) {
      const u = k / 20;
      const y = (u - 0.48) * leafLength;
      const z =
        u >= 0
          ? Math.sin(u * Math.PI) * 0.22 - Math.pow(u, 2.2) * 0.16
          : u * 0.18;
      const x = u < 0 ? Math.sin(u * 3) * 0.03 : 0;
      midribPoints.push(new THREE.Vector3(x, y, z + 0.008));
    }
    const midribCurve = new THREE.CatmullRomCurve3(midribPoints);
    const midribGeo = new THREE.TubeGeometry(midribCurve, 40, 0.022, 8, false);
    const veinMat = new THREE.MeshStandardMaterial({
      color: 0xa7f3d0,
      emissive: 0x10b981,
      emissiveIntensity: 0.35,
      roughness: 0.4,
    });
    const midribMesh = new THREE.Mesh(midribGeo, veinMat);
    leafRoot.add(midribMesh);

    // 3. Symmetrical lateral leaf veins
    const veinLevels = [0.16, 0.28, 0.41, 0.54, 0.67, 0.79];
    veinLevels.forEach((uStart) => {
      [-1, 1].forEach((side) => {
        const veinPts = [];
        const steps = 8;
        for (let s = 0; s <= steps; s++) {
          const t = s / steps;
          const u = Math.min(0.96, uStart + t * 0.15);
          const baseProfile = Math.sin(Math.pow(u, 0.72) * Math.PI);
          const halfW = maxHalfWidth * baseProfile * 0.88;
          const x = side * t * halfW;
          const y = (u - 0.48) * leafLength;
          const archZ = Math.sin(u * Math.PI) * 0.22 - Math.pow(u, 2.2) * 0.16;
          const cupZ = Math.abs(t * 0.88) * 0.16 * Math.sin(u * Math.PI);
          veinPts.push(new THREE.Vector3(x, y, archZ + cupZ + 0.01));
        }
        const curve = new THREE.CatmullRomCurve3(veinPts);
        const geo = new THREE.TubeGeometry(curve, 12, 0.0085 * (1 - uStart * 0.35), 6, false);
        const mesh = new THREE.Mesh(geo, veinMat);
        leafRoot.add(mesh);
      });
    });

    // 4. Floating scanner bio-particles
    const particleCount = 42;
    const pPositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      pPositions[i * 3] = (Math.random() - 0.5) * 3.2;
      pPositions[i * 3 + 1] = (Math.random() - 0.5) * 2.6;
      pPositions[i * 3 + 2] = (Math.random() - 0.5) * 1.8;
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    const particleMat = new THREE.PointsMaterial({
      color: 0x34d399,
      size: 0.035,
      transparent: true,
      opacity: 0.65,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    // Interactive drag-to-rotate state
    let isDragging = false;
    let prevX = 0;
    let prevY = 0;
    let targetRotY = 0;
    let targetRotX = 0.32;

    const domElem = renderer.domElement;
    domElem.style.cursor = 'grab';

    const onPointerDown = (e) => {
      isDragging = true;
      prevX = e.clientX;
      prevY = e.clientY;
      domElem.style.cursor = 'grabbing';
    };

    const onPointerMove = (e) => {
      if (!isDragging) return;
      const dx = e.clientX - prevX;
      const dy = e.clientY - prevY;
      prevX = e.clientX;
      prevY = e.clientY;
      targetRotY += dx * 0.012;
      targetRotX = Math.max(-0.8, Math.min(1.1, targetRotX + dy * 0.008));
    };

    const onPointerUp = () => {
      isDragging = false;
      domElem.style.cursor = 'grab';
    };

    domElem.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    // Resize observer
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 380;
      const h = container.clientHeight || 320;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    // Animation loop
    let animId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();

      if (!isDragging) {
        targetRotY += 0.0085;
      }

      leafRoot.rotation.y += (targetRotY - leafRoot.rotation.y) * 0.1;
      leafRoot.rotation.x += (targetRotX - leafRoot.rotation.x) * 0.1;
      leafRoot.position.y = -0.03 + Math.sin(elapsed * 1.6) * 0.04;

      particles.rotation.y = elapsed * 0.08;
      wireMat.opacity = 0.1 + 0.08 * Math.sin(elapsed * 2.5);

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(animId);
      domElem.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('resize', handleResize);

      bladeGeo.dispose();
      bladeMat.dispose();
      wireMat.dispose();
      midribGeo.dispose();
      veinMat.dispose();
      particleGeo.dispose();
      particleMat.dispose();
      renderer.dispose();

      if (domElem.parentNode === container) {
        container.removeChild(domElem);
      }
    };
  }, []);

  if (webglFailed) {
    return (
      <div className="w-full h-full flex items-center justify-center">
        <svg viewBox="0 0 120 140" className="w-36 h-36 drop-shadow-[0_0_24px_rgba(16,185,129,0.55)]">
          <path
            d="M60 10 C95 32, 105 78, 60 116 C15 78, 25 32, 60 10 Z"
            fill="url(#leafGradFallback)"
            stroke="#34d399"
            strokeWidth="2"
          />
          <path d="M60 16 L60 132" stroke="#a7f3d0" strokeWidth="2.5" strokeLinecap="round" />
          <defs>
            <linearGradient id="leafGradFallback" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#059669" />
              <stop offset="100%" stopColor="#4ade80" />
            </linearGradient>
          </defs>
        </svg>
      </div>
    );
  }

  return <div ref={mountRef} className="w-full h-full relative z-10" title="Drag to rotate 3D leaf" />;
};

export default Leaf3DViewer;
