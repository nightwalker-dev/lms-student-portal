"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";

export interface SolarSystemOrbitProps {
  className?: string;
  interactive?: boolean;
}

const PLANET_SPECS = [
  { radius: 0.24, orbit: 1.7, speed: 0.85, color: 0x0090d0, tilt: 0.12 },
  { radius: 0.3, orbit: 2.35, speed: 0.64, color: 0x17996a, tilt: -0.15 },
  { radius: 0.22, orbit: 2.95, speed: 0.52, color: 0x38bdf8, tilt: 0.2 },
  { radius: 0.34, orbit: 3.6, speed: 0.41, color: 0x34d399, tilt: -0.1 },
  { radius: 0.27, orbit: 4.25, speed: 0.33, color: 0x60a5fa, tilt: 0.16 },
  { radius: 0.38, orbit: 4.95, speed: 0.26, color: 0xfbbf24, tilt: -0.18, hasRing: true },
  { radius: 0.25, orbit: 5.65, speed: 0.21, color: 0x2dd4bf, tilt: 0.09 },
  { radius: 0.23, orbit: 6.3, speed: 0.17, color: 0x818cf8, tilt: -0.14 },
];

export function SolarSystemOrbit({
  className = "w-full h-full",
  interactive = true,
}: SolarSystemOrbitProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReduced =
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    camera.position.set(0, 4.4, 9.8);
    camera.lookAt(0, 0, 0);

    // Lighting
    const ambient = new THREE.AmbientLight(0xdbeafe, 0.55);
    scene.add(ambient);

    const sunLight = new THREE.PointLight(0x7dd3fc, 3.4, 35);
    sunLight.position.set(0, 0, 0);
    scene.add(sunLight);

    // Central Tech Titans Core Star
    const sunGroup = new THREE.Group();
    const coreGeo = new THREE.SphereGeometry(0.78, 32, 32);
    const coreMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    sunGroup.add(coreMesh);

    const haloGeo = new THREE.SphereGeometry(1.06, 32, 32);
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0x17996a,
      transparent: true,
      opacity: 0.24,
    });
    const haloMesh = new THREE.Mesh(haloGeo, haloMat);
    sunGroup.add(haloMesh);
    scene.add(sunGroup);

    // Starfield particles
    const starCount = 320;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      starPositions[i * 3] = (Math.random() - 0.5) * 28;
      starPositions[i * 3 + 1] = (Math.random() - 0.5) * 16;
      starPositions[i * 3 + 2] = (Math.random() - 0.5) * 22 - 4;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute(
      "position",
      new THREE.BufferAttribute(starPositions, 3)
    );
    const starMat = new THREE.PointsMaterial({
      color: 0xe2e8f0,
      size: 0.06,
      transparent: true,
      opacity: 0.75,
    });
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    // 8 Program Planets + Orbital Rings
    const planets: Array<{
      pivot: THREE.Group;
      mesh: THREE.Mesh;
      speed: number;
      angle: number;
    }> = [];

    const disposables: Array<{ dispose: () => void }> = [
      coreGeo,
      coreMat,
      haloGeo,
      haloMat,
      starGeo,
      starMat,
    ];

    PLANET_SPECS.forEach((spec, idx) => {
      const orbitGroup = new THREE.Group();
      orbitGroup.rotation.x = spec.tilt;
      orbitGroup.rotation.z = spec.tilt * 0.6;
      scene.add(orbitGroup);

      // Thin orbital path ring
      const ringCurveGeo = new THREE.RingGeometry(
        spec.orbit - 0.015,
        spec.orbit + 0.015,
        72
      );
      const ringCurveMat = new THREE.MeshBasicMaterial({
        color: 0x94a3b8,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.18,
      });
      const orbitRing = new THREE.Mesh(ringCurveGeo, ringCurveMat);
      orbitRing.rotation.x = Math.PI / 2;
      orbitGroup.add(orbitRing);
      disposables.push(ringCurveGeo, ringCurveMat);

      const planetGeo = new THREE.SphereGeometry(spec.radius, 24, 24);
      const planetMat = new THREE.MeshStandardMaterial({
        color: spec.color,
        roughness: 0.32,
        metalness: 0.18,
      });
      const planetMesh = new THREE.Mesh(planetGeo, planetMat);
      disposables.push(planetGeo, planetMat);

      if (spec.hasRing) {
        const satRingGeo = new THREE.RingGeometry(
          spec.radius * 1.35,
          spec.radius * 1.95,
          36
        );
        const satRingMat = new THREE.MeshBasicMaterial({
          color: 0xfde68a,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.55,
        });
        const satRing = new THREE.Mesh(satRingGeo, satRingMat);
        satRing.rotation.x = Math.PI / 2.4;
        planetMesh.add(satRing);
        disposables.push(satRingGeo, satRingMat);
      }

      const startAngle = (idx / PLANET_SPECS.length) * Math.PI * 2;
      planetMesh.position.set(
        Math.cos(startAngle) * spec.orbit,
        0,
        Math.sin(startAngle) * spec.orbit
      );
      orbitGroup.add(planetMesh);

      planets.push({
        pivot: orbitGroup,
        mesh: planetMesh,
        speed: spec.speed,
        angle: startAngle,
      });
    });

    let targetMouseX = 0;
    let targetMouseY = 0;

    const onPointerMove = (e: PointerEvent) => {
      if (!interactive) return;
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      targetMouseX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      targetMouseY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });

    const onResize = () => {
      const w = Math.max(container.clientWidth, 1);
      const h = Math.max(container.clientHeight, 1);
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.render(scene, camera);
    };

    onResize();
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(onResize);
      ro.observe(container);
    }

    let animId = 0;
    let lastTime = performance.now();

    const animate = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      planets.forEach((p, idx) => {
        const orbitRadius = PLANET_SPECS[idx]?.orbit ?? 2;
        p.angle += p.speed * dt * 0.55;
        p.mesh.position.x = Math.cos(p.angle) * orbitRadius;
        p.mesh.position.z = Math.sin(p.angle) * orbitRadius;
        p.mesh.rotation.y += dt * 0.9;
      });

      haloMesh.scale.setScalar(1 + Math.sin(now * 0.0025) * 0.06);
      stars.rotation.y += dt * 0.025;

      // Smooth pointer camera parallax
      camera.position.x += (targetMouseX * 1.8 - camera.position.x) * 0.05;
      camera.position.y +=
        (4.4 - targetMouseY * 1.2 - camera.position.y) * 0.05;
      camera.lookAt(0, 0, 0);

      renderer.render(scene, camera);
      animId = requestAnimationFrame(animate);
    };

    if (prefersReduced) {
      renderer.render(scene, camera);
    } else {
      animId = requestAnimationFrame(animate);
    }

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("pointermove", onPointerMove);
      ro?.disconnect();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
    };
  }, [interactive]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`relative overflow-hidden ${className}`}
      style={{
        background:
          "radial-gradient(circle at 50% 50%, #0d1f33 0%, #050911 80%)",
      }}
    />
  );
}

export default SolarSystemOrbit;
