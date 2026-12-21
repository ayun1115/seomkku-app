"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import type { Mesh } from "@/lib/building";

// 좌표(mesh)로 만든 로우폴리 건물을 3D로 보여 준다.
// 섬 화면(동물의 숲처럼)과 같이 낮은 각도로 정면을 바라보는 시점으로 고정한다. 확인용으로만 좌우로 밀어 돌려 볼 수 있다.
export function BuildingViewer({ mesh, label }: { mesh: Mesh; label: string }) {
  const host = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const el = host.current;
    if (!el) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      queueMicrotask(() => setFailed(true)); // 3D를 못 쓰는 기기 (효과 안에서 바로 상태를 바꾸지 않도록 한 박자 뒤에)
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    el.appendChild(renderer.domElement);
    renderer.domElement.style.touchAction = "pan-y"; // 세로 스크롤은 그대로 되게

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 50);

    scene.add(new THREE.AmbientLight(0xffffff, 1.1));
    const sun = new THREE.DirectionalLight(0xffffff, 1.6);
    sun.position.set(3, 5, 4);
    scene.add(sun);

    // 건물: 삼각형마다 꼭짓점을 따로 두어 면이 각져 보이게(플랫 셰이딩) 한다
    const positions = new Float32Array(mesh.faces.length * 9);
    const colors = new Float32Array(mesh.faces.length * 9);
    const tmp = new THREE.Color();
    mesh.faces.forEach((f, i) => {
      tmp.set(f.c);
      f.v.forEach((vi, k) => {
        const p = mesh.vertices[vi];
        positions.set(p, i * 9 + k * 3);
        colors.set([tmp.r, tmp.g, tmp.b], i * 9 + k * 3);
      });
    });
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    geometry.computeVertexNormals();
    const material = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    const building = new THREE.Mesh(geometry, material);

    const groundGeometry = new THREE.CylinderGeometry(0.8, 0.85, 0.08, 10);
    const groundMaterial = new THREE.MeshLambertMaterial({ color: 0x9bd08b });
    const ground = new THREE.Mesh(groundGeometry, groundMaterial);
    ground.position.y = -0.04;

    const group = new THREE.Group();
    group.add(ground, building);
    scene.add(group);

    const height = Math.max(...mesh.vertices.map((v) => v[1]));
    camera.position.set(0, height * 0.55 + 0.5, 2.6); // 동물의 숲처럼 낮은 각도로 정면을 바라본다 (위에서 15~20도쯤)
    camera.lookAt(0, height / 2, 0);

    function resize() {
      const w = el!.clientWidth || 300;
      renderer.setSize(w, w);
      camera.aspect = 1;
      camera.updateProjectionMatrix();
    }
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(el);

    // 손가락·마우스로 돌리기
    let dragging = false;
    let lastX = 0;
    const down = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
    };
    const move = (e: PointerEvent) => {
      if (!dragging) return;
      group.rotation.y += (e.clientX - lastX) * 0.012;
      lastX = e.clientX;
    };
    const up = () => {
      dragging = false;
    };
    renderer.domElement.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);

    let frame = 0;
    const loop = () => {
      renderer.render(scene, camera);
      frame = requestAnimationFrame(loop);
    };
    loop();

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      renderer.domElement.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      geometry.dispose();
      material.dispose();
      groundGeometry.dispose();
      groundMaterial.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [mesh]);

  if (failed) {
    return (
      <p role="alert" className="rounded-xl bg-amber-50 px-3 py-6 text-center text-sm text-amber-800">
        이 기기에서는 3D 화면을 쓸 수 없어요.
      </p>
    );
  }
  return (
    <div
      ref={host}
      role="img"
      aria-label={`${label} 3D 건물 (정면)`}
      className="aspect-square w-full overflow-hidden rounded-2xl bg-gradient-to-b from-sky-100 to-sky-50"
    />
  );
}
