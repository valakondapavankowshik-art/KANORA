import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

export default function ThreeDMathsLab() {
  const mountRef = useRef(null);
  const [shape, setShape] = useState('cube'); // cube | sphere | cone | torus
  const [scale, setScale] = useState(1.0);
  const [rotSpeed, setRotSpeed] = useState(0.015);
  const [webglOk, setWebglOk] = useState(true);

  const stateRef = useRef({ scale, rotSpeed });
  stateRef.current = { scale, rotSpeed };

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    let renderer;
    let animId;
    try {
      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0xfbf8f1);
      const camera = new THREE.PerspectiveCamera(45, el.clientWidth / 260, 0.1, 100);
      camera.position.z = 4.2;

      renderer = new THREE.WebGLRenderer({ antialias: true });
      renderer.setSize(el.clientWidth, 260);
      el.innerHTML = '';
      el.appendChild(renderer.domElement);

      const light = new THREE.DirectionalLight(0xffffff, 1.2);
      light.position.set(3, 4, 5);
      scene.add(light);
      scene.add(new THREE.AmbientLight(0xffffff, 0.6));

      let geo;
      if (shape === 'sphere') geo = new THREE.SphereGeometry(1.05, 24, 18);
      else if (shape === 'cone') geo = new THREE.ConeGeometry(1.0, 1.8, 24);
      else if (shape === 'torus') geo = new THREE.TorusGeometry(0.9, 0.35, 16, 40);
      else geo = new THREE.BoxGeometry(1.4, 1.4, 1.4);

      const mat = new THREE.MeshStandardMaterial({ color: 0xff6330, roughness: 0.35, metalness: 0.1 });
      const mesh = new THREE.Mesh(geo, mat);
      const wire = new THREE.LineSegments(
        new THREE.EdgesGeometry(geo),
        new THREE.LineBasicMaterial({ color: 0x202020 })
      );
      mesh.add(wire);
      scene.add(mesh);

      const animate = () => {
        animId = requestAnimationFrame(animate);
        mesh.rotation.x += stateRef.current.rotSpeed;
        mesh.rotation.y += stateRef.current.rotSpeed * 1.3;
        mesh.scale.setScalar(stateRef.current.scale);
        renderer.render(scene, camera);
      };
      animate();
    } catch {
      setWebglOk(false);
    }

    return () => {
      if (animId) cancelAnimationFrame(animId);
      renderer?.dispose();
    };
  }, [shape]);

  return (
    <div className="editorial-card bg-cream-soft p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="font-display font-bold text-base text-charcoal">
          Interactive 3D Geometry (Three.js WebGL)
        </div>
        <div className="flex flex-wrap gap-1.5">
          {['cube', 'sphere', 'cone', 'torus'].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setShape(s)}
              className={`px-2.5 py-1 rounded-full border border-charcoal text-xs font-bold capitalize ${
                shape === s ? 'bg-orange text-cream-soft' : 'bg-white'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {webglOk ? (
        <div ref={mountRef} className="w-full h-[260px] rounded-2xl border-[1.5px] border-charcoal overflow-hidden bg-white" />
      ) : (
        <div className="p-6 rounded-2xl bg-white border border-charcoal text-center text-xs text-muted">
          WebGL unavailable on this device — 2D fallback active above.
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-bold">
        <label className="block">
          Scale: <span className="font-mono">{scale.toFixed(1)}x</span>
          <input type="range" min="0.5" max="1.6" step="0.1" value={scale} onChange={(e) => setScale(Number(e.target.value))} className="w-full accent-orange" />
        </label>
        <label className="block">
          Rotation Speed: <span className="font-mono">{rotSpeed.toFixed(3)}</span>
          <input type="range" min="0" max="0.06" step="0.005" value={rotSpeed} onChange={(e) => setRotSpeed(Number(e.target.value))} className="w-full accent-lavender" />
        </label>
      </div>
    </div>
  );
}
