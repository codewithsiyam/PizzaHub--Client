"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { ChevronDown, ChevronUp, RotateCcw } from "lucide-react";

type PizzaStyle = "margherita" | "pepperoni" | "truffle";
type CameraPreset = "hero" | "top" | "macro";

const _vec3 = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2");
    if (!gl) return true;
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createCrustTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#D8A567";
  ctx.fillRect(0, 0, 512, 512);

  // Subtle baked dough variation and leopard-spot charring
  for (let i = 0; i < 900; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 1 + Math.random() * 5;
    ctx.fillStyle =
      Math.random() > 0.85
        ? "rgba(42, 24, 14, 0.55)"
        : Math.random() > 0.45
        ? "rgba(186, 126, 62, 0.35)"
        : "rgba(235, 198, 142, 0.32)";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createOakWoodTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#8C5D38";
  ctx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 3) {
    ctx.fillStyle =
      y % 6 === 0 ? "rgba(62, 36, 18, 0.22)" : "rgba(170, 122, 76, 0.14)";
    ctx.fillRect(0, y, 512, 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createSauceTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#B32417";
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 650; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 2 + Math.random() * 8;
    ctx.fillStyle =
      Math.random() > 0.5
        ? "rgba(138, 18, 11, 0.45)"
        : "rgba(220, 58, 38, 0.35)";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  const grad = ctx.createRadialGradient(128, 128, 18, 128, 128, 124);
  grad.addColorStop(0, "rgba(15, 10, 8, 0.62)");
  grad.addColorStop(0.65, "rgba(15, 10, 8, 0.22)");
  grad.addColorStop(1, "rgba(15, 10, 8, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(canvas);
}

export function PizzaShowcase3D() {
  const mountRef = useRef<HTMLDivElement>(null);
  const [styleMode, setStyleMode] = useState<PizzaStyle>("margherita");
  const [explode, setExplode] = useState(0);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>("hero");
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  const stateRef = useRef({
    styleMode: "margherita" as PizzaStyle,
    explodeTarget: 0,
    explodeCurrent: 0,
    camTargetPos: new THREE.Vector3(0, 3.6, 4.4),
    camTargetLook: new THREE.Vector3(0, 0.25, 0),
    camTransitioning: false,
  });

  const triggerRenderRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    stateRef.current.styleMode = styleMode;
    triggerRenderRef.current?.();
  }, [styleMode]);

  useEffect(() => {
    stateRef.current.explodeTarget = explode;
    triggerRenderRef.current?.();
  }, [explode]);

  const applyCameraPreset = (preset: CameraPreset) => {
    setCameraPreset(preset);
    if (preset === "hero") {
      stateRef.current.camTargetPos.set(0, 3.6, 4.4);
      stateRef.current.camTargetLook.set(0, 0.25, 0);
    } else if (preset === "top") {
      stateRef.current.camTargetPos.set(0, 5.4, 0.35);
      stateRef.current.camTargetLook.set(0, 0.2, 0);
    } else {
      stateRef.current.camTargetPos.set(2.2, 1.5, 2.3);
      stateRef.current.camTargetLook.set(0.4, 0.35, 0.2);
    }
    stateRef.current.camTransitioning = true;
    triggerRenderRef.current?.();
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const width = container.clientWidth || 800;
    const height = container.clientHeight || 480;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#181311");
    scene.fog = new THREE.FogExp2("#181311", 0.045);

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 60);
    camera.position.copy(stateRef.current.camTargetPos);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: "high-performance",
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => setContextLost(false);
    renderer.domElement.addEventListener("webglcontextlost", onContextLost);
    renderer.domElement.addEventListener("webglcontextrestored", onContextRestored);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const crustTex = createCrustTexture(maxAniso);
    const oakTex = createOakWoodTexture(maxAniso);
    const sauceTex = createSauceTexture(maxAniso);
    const shadowTex = createContactShadowTexture();

    // Studio 3-point warm/cool lighting rig
    const hemiLight = new THREE.HemisphereLight("#BFD9FF", "#3A2218", 0.65);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight("#FFF0DA", 2.1);
    keyLight.position.set(4.5, 6.5, 3.8);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.left = -4;
    keyLight.shadow.camera.right = 4;
    keyLight.shadow.camera.top = 4;
    keyLight.shadow.camera.bottom = -4;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight("#FF8A4C", 1.15);
    rimLight.position.set(-4.0, 3.2, -3.5);
    scene.add(rimLight);

    // Table surface + soft contact shadow grounding
    const tableGeo = new THREE.CylinderGeometry(7, 7, 0.3, 48);
    const tableMat = new THREE.MeshStandardMaterial({
      color: "#221C19",
      roughness: 0.88,
      metalness: 0.04,
    });
    const tableMesh = new THREE.Mesh(tableGeo, tableMat);
    tableMesh.position.y = -0.15;
    tableMesh.receiveShadow = true;
    scene.add(tableMesh);

    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(4.8, 4.8),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.72,
      })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.01;
    scene.add(shadowPlane);

    // Composite Pizza Assembly Group (bottom-center grounded at y=0.02)
    const pizzaRoot = new THREE.Group();
    scene.add(pizzaRoot);

    // Layer 0: Carved Wooden Peel Board (ExtrudeGeometry with bevels)
    const peelGroup = new THREE.Group();
    const peelShape = new THREE.Shape();
    peelShape.absarc(0, 0, 1.88, 0.18, Math.PI * 2 - 0.18, false);
    peelShape.lineTo(2.95, -0.22);
    peelShape.quadraticCurveTo(3.15, 0, 2.95, 0.22);
    peelShape.closePath();

    const peelGeo = new THREE.ExtrudeGeometry(peelShape, {
      depth: 0.07,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 3,
      curveSegments: 36,
    });
    peelGeo.rotateX(Math.PI / 2);
    const peelMat = new THREE.MeshStandardMaterial({
      map: oakTex,
      roughness: 0.74,
      metalness: 0.02,
    });
    const peelMesh = new THREE.Mesh(peelGeo, peelMat);
    peelMesh.position.y = 0.09;
    peelMesh.castShadow = true;
    peelMesh.receiveShadow = true;
    peelGroup.add(peelMesh);
    pizzaRoot.add(peelGroup);

    // Layer 1: Artisan Crust + Puffed Cornicione Rim (LatheGeometry)
    const crustGroup = new THREE.Group();
    const crustPoints = [
      new THREE.Vector2(0, 0.0),
      new THREE.Vector2(1.42, 0.0),
      new THREE.Vector2(1.62, 0.02),
      new THREE.Vector2(1.74, 0.14),
      new THREE.Vector2(1.68, 0.27),
      new THREE.Vector2(1.52, 0.28),
      new THREE.Vector2(1.38, 0.13),
      new THREE.Vector2(0, 0.09),
    ];
    const crustGeo = new THREE.LatheGeometry(crustPoints, 56);
    const crustMat = new THREE.MeshStandardMaterial({
      map: crustTex,
      roughness: 0.82,
      metalness: 0.0,
    });
    const crustMesh = new THREE.Mesh(crustGeo, crustMat);
    crustMesh.position.y = 0.11;
    crustMesh.castShadow = true;
    crustMesh.receiveShadow = true;
    crustGroup.add(crustMesh);
    pizzaRoot.add(crustGroup);

    // Layer 2: Sauce / Truffle Cream Base
    const sauceGroup = new THREE.Group();
    const sauceGeo = new THREE.CylinderGeometry(1.4, 1.4, 0.035, 48);
    const sauceMat = new THREE.MeshPhysicalMaterial({
      map: sauceTex,
      roughness: 0.22,
      metalness: 0.0,
      clearcoat: 0.4,
      clearcoatRoughness: 0.25,
    });
    const sauceMesh = new THREE.Mesh(sauceGeo, sauceMat);
    sauceMesh.position.y = 0.215;
    sauceMesh.receiveShadow = true;
    sauceGroup.add(sauceMesh);
    pizzaRoot.add(sauceGroup);

    // Layer 3: Melted Mozzarella Pools (InstancedMesh)
    const cheeseGroup = new THREE.Group();
    const cheeseGeo = new THREE.CylinderGeometry(0.24, 0.27, 0.03, 18);
    const cheeseMat = new THREE.MeshPhysicalMaterial({
      color: "#FFF6E3",
      roughness: 0.28,
      metalness: 0.0,
      clearcoat: 0.35,
      clearcoatRoughness: 0.3,
    });
    const cheeseCount = 22;
    const cheeseInst = new THREE.InstancedMesh(cheeseGeo, cheeseMat, cheeseCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < cheeseCount; i++) {
      const angle = (i / cheeseCount) * Math.PI * 2 * 2.4;
      const radius = 0.22 + ((i * 37) % 100) / 100 * 1.02;
      dummy.position.set(
        Math.cos(angle) * radius,
        0.24 + (i % 3) * 0.004,
        Math.sin(angle) * radius
      );
      dummy.scale.set(0.75 + (i % 4) * 0.15, 1, 0.72 + ((i + 2) % 4) * 0.16);
      dummy.rotation.y = angle;
      dummy.updateMatrix();
      cheeseInst.setMatrixAt(i, dummy.matrix);
    }
    cheeseInst.instanceMatrix.needsUpdate = true;
    cheeseInst.computeBoundingSphere();
    cheeseInst.castShadow = true;
    cheeseGroup.add(cheeseInst);
    pizzaRoot.add(cheeseGroup);

    // Layer 4A: Cupped Pepperoni Slices (InstancedMesh)
    const pepperoniGroup = new THREE.Group();
    const pepPoints = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.14, 0.005),
      new THREE.Vector2(0.16, 0.032),
      new THREE.Vector2(0.145, 0.038),
      new THREE.Vector2(0.11, 0.014),
      new THREE.Vector2(0, 0.012),
    ];
    const pepGeo = new THREE.LatheGeometry(pepPoints, 20);
    const pepMat = new THREE.MeshStandardMaterial({
      color: "#9E1F1B",
      roughness: 0.34,
      metalness: 0.04,
    });
    const pepCount = 21;
    const pepInst = new THREE.InstancedMesh(pepGeo, pepMat, pepCount);
    for (let i = 0; i < pepCount; i++) {
      const angle = i * 2.39996;
      const radius = 0.2 + Math.sqrt(i / pepCount) * 1.08;
      dummy.position.set(Math.cos(angle) * radius, 0.265, Math.sin(angle) * radius);
      dummy.scale.setScalar(0.85 + (i % 3) * 0.12);
      dummy.rotation.set(0, angle, 0);
      dummy.updateMatrix();
      pepInst.setMatrixAt(i, dummy.matrix);
    }
    pepInst.instanceMatrix.needsUpdate = true;
    pepInst.computeBoundingSphere();
    pepInst.castShadow = true;
    pepperoniGroup.add(pepInst);
    pizzaRoot.add(pepperoniGroup);

    // Layer 4B: Roasted Cremini Mushroom Slices (InstancedMesh for Truffle mode)
    const mushroomGroup = new THREE.Group();
    const mushCapGeo = new THREE.SphereGeometry(0.14, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55);
    const mushMat = new THREE.MeshStandardMaterial({
      color: "#6B4E3D",
      roughness: 0.72,
      metalness: 0.02,
    });
    const mushCount = 22;
    const mushInst = new THREE.InstancedMesh(mushCapGeo, mushMat, mushCount);
    for (let i = 0; i < mushCount; i++) {
      const angle = i * 2.39996 + 0.5;
      const radius = 0.18 + Math.sqrt(i / mushCount) * 1.1;
      dummy.position.set(Math.cos(angle) * radius, 0.262, Math.sin(angle) * radius);
      dummy.scale.set(1.0, 0.5, 0.8 + (i % 3) * 0.15);
      dummy.rotation.set(0.1, angle, 0.08);
      dummy.updateMatrix();
      mushInst.setMatrixAt(i, dummy.matrix);
    }
    mushInst.instanceMatrix.needsUpdate = true;
    mushInst.computeBoundingSphere();
    mushInst.castShadow = true;
    mushroomGroup.add(mushInst);
    pizzaRoot.add(mushroomGroup);

    // Layer 5: Fresh Basil Leaves (ExtrudeGeometry)
    const basilGroup = new THREE.Group();
    const leafShape = new THREE.Shape();
    leafShape.moveTo(0, 0);
    leafShape.quadraticCurveTo(0.14, 0.12, 0, 0.34);
    leafShape.quadraticCurveTo(-0.14, 0.12, 0, 0);
    const leafGeo = new THREE.ExtrudeGeometry(leafShape, {
      depth: 0.01,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.004,
      bevelSegments: 2,
    });
    const leafMat = new THREE.MeshStandardMaterial({
      color: "#2D6A2E",
      roughness: 0.68,
      metalness: 0.0,
    });
    const basilPositions = [
      [0, 0.29, 0, 0.2],
      [0.55, 0.29, 0.32, 1.3],
      [-0.62, 0.29, 0.28, -1.1],
      [0.35, 0.29, -0.58, 2.4],
      [-0.45, 0.29, -0.48, -2.5],
      [0.82, 0.29, -0.18, 0.7],
    ];
    basilPositions.forEach(([bx, by, bz, rot]) => {
      const leaf = new THREE.Mesh(leafGeo, leafMat);
      leaf.position.set(bx, by, bz);
      leaf.rotation.set(Math.PI / 2 - 0.15, rot, 0.1);
      leaf.castShadow = true;
      basilGroup.add(leaf);
    });
    pizzaRoot.add(basilGroup);

    // Accent Prop: Brushed Stainless Steel & Walnut Pizza Cutter Wheel resting on table
    const cutterGroup = new THREE.Group();
    const wheelMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.28, 0.02, 32),
      new THREE.MeshPhysicalMaterial({
        color: "#D6DCE2",
        metalness: 0.94,
        roughness: 0.18,
        clearcoat: 0.2,
      })
    );
    wheelMesh.rotation.z = Math.PI / 2;
    wheelMesh.rotation.y = 0.5;
    wheelMesh.position.set(-2.2, 0.03, 1.3);
    wheelMesh.castShadow = true;

    const cutterHandle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.065, 0.08, 0.85, 16),
      new THREE.MeshStandardMaterial({
        color: "#4F2D19",
        roughness: 0.65,
        metalness: 0.05,
      })
    );
    cutterHandle.rotation.z = Math.PI / 2;
    cutterHandle.rotation.y = 0.5;
    cutterHandle.position.set(-2.65, 0.08, 1.54);
    cutterHandle.castShadow = true;

    cutterGroup.add(wheelMesh, cutterHandle);
    scene.add(cutterGroup);

    // OrbitControls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.maxPolarAngle = Math.PI / 2 - 0.08;
    controls.minDistance = 2.2;
    controls.maxDistance = 8.5;
    controls.target.copy(stateRef.current.camTargetLook);
    controls.update();

    controls.addEventListener("start", () => {
      stateRef.current.camTransitioning = false;
    });

    // Coalesced On-Demand Rendering + Smooth Damping
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function requestRender() {
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        renderDirty = false;
        const now = performance.now();
        const dt = Math.min((now - lastTime) / 1000, 0.1);
        lastTime = now;

        const st = stateRef.current;

        // Style visibility & material adaptation
        if (st.styleMode === "margherita") {
          sauceMat.color.set("#FFFFFF");
          sauceMat.map = sauceTex;
          pepperoniGroup.visible = false;
          mushroomGroup.visible = false;
          basilGroup.visible = true;
        } else if (st.styleMode === "pepperoni") {
          sauceMat.color.set("#FFFFFF");
          sauceMat.map = sauceTex;
          pepperoniGroup.visible = true;
          mushroomGroup.visible = false;
          basilGroup.visible = true;
        } else {
          sauceMat.color.set("#EFE7D6");
          sauceMat.map = null;
          pepperoniGroup.visible = false;
          mushroomGroup.visible = true;
          basilGroup.visible = true;
        }
        sauceMat.needsUpdate = true;

        // Smoothly damp exploded layers
        st.explodeCurrent = THREE.MathUtils.damp(
          st.explodeCurrent,
          st.explodeTarget,
          8,
          dt
        );
        const e = st.explodeCurrent;
        crustGroup.position.y = e * 0.25;
        sauceGroup.position.y = e * 0.55;
        cheeseGroup.position.y = e * 0.85;
        pepperoniGroup.position.y = e * 1.18;
        mushroomGroup.position.y = e * 1.18;
        basilGroup.position.y = e * 1.48;

        // Smoothly damp camera preset transitions
        if (st.camTransitioning) {
          camera.position.x = THREE.MathUtils.damp(camera.position.x, st.camTargetPos.x, 7, dt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, st.camTargetPos.y, 7, dt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, st.camTargetPos.z, 7, dt);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, st.camTargetLook.x, 7, dt);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, st.camTargetLook.y, 7, dt);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, st.camTargetLook.z, 7, dt);

          const dist =
            _vec3.copy(camera.position).distanceTo(st.camTargetPos) +
            controls.target.distanceTo(st.camTargetLook);
          if (dist < 0.015) {
            st.camTransitioning = false;
          }
        }

        const stillMoving =
          Math.abs(st.explodeCurrent - st.explodeTarget) > 0.003 || st.camTransitioning;

        controls.update();
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty || stillMoving) {
            requestRender();
          }
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    triggerRenderRef.current = requestRender;
    controls.addEventListener("change", requestRender);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 800;
      const h = container.clientHeight || 480;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    window.addEventListener("resize", onResize);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    requestRender();

    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener("resize", onResize);
      renderer.domElement.removeEventListener("webglcontextlost", onContextLost);
      renderer.domElement.removeEventListener("webglcontextrestored", onContextRestored);
      controls.dispose();
      crustGeo.dispose();
      crustMat.dispose();
      peelGeo.dispose();
      peelMat.dispose();
      sauceGeo.dispose();
      sauceMat.dispose();
      cheeseGeo.dispose();
      cheeseMat.dispose();
      pepGeo.dispose();
      pepMat.dispose();
      mushCapGeo.dispose();
      mushMat.dispose();
      leafGeo.dispose();
      leafMat.dispose();
      tableGeo.dispose();
      tableMat.dispose();
      crustTex.dispose();
      oakTex.dispose();
      sauceTex.dispose();
      shadowTex.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="relative w-full h-[460px] sm:h-[520px] rounded-2xl overflow-hidden border border-stone-800 bg-[#181311]">
      {/* Isolated WebGL canvas mount container */}
      <div ref={mountRef} className="w-full h-full" />

      {contextLost && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#181311]/95 text-stone-200 text-sm">
          3D Studio paused — WebGL context restoring...
        </div>
      )}

      {/* Minimal Top-Left Title Badge */}
      <div className="absolute top-4 left-4 pointer-events-none">
        <div className="rounded-lg bg-[#181311]/90 border border-stone-700/80 px-3.5 py-2">
          <p className="font-display text-sm font-semibold text-stone-100">
            Interactive 3D Wood-Fired Craft Studio
          </p>
          <p className="text-xs text-stone-400">
            Drag to orbit · Scroll to zoom · Inspect artisanal layers
          </p>
        </div>
      </div>

      {/* Collapsible Bottom Control Dock (solid/rgba without backdrop-filter over WebGL) */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 w-[min(780px,94%)] flex flex-col items-center">
        <button
          type="button"
          onClick={() => setDockCollapsed((c) => !c)}
          className="mb-1.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-t-lg bg-[#1C1715]/95 border border-b-0 border-stone-700 text-xs font-medium text-stone-300 hover:text-white"
        >
          {dockCollapsed ? (
            <>
              <ChevronUp className="w-3.5 h-3.5" /> Show Studio Controls
            </>
          ) : (
            <>
              <ChevronDown className="w-3.5 h-3.5" /> Hide Controls
            </>
          )}
        </button>

        {!dockCollapsed && (
          <div className="w-full rounded-xl bg-[#1C1715]/95 border border-stone-700/90 px-4 py-3 flex flex-wrap items-center justify-between gap-4 shadow-xl">
            {/* Style Presets */}
            <div className="flex items-center gap-1.5">
              {(
                [
                  ["margherita", "Margherita"],
                  ["pepperoni", "Diavola"],
                  ["truffle", "Truffle"],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setStyleMode(key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    styleMode === key
                      ? "bg-[#C83222] text-white"
                      : "bg-stone-800 text-stone-300 hover:text-white"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Exploded Layers Slider */}
            <label className="flex items-center gap-2.5 text-xs text-stone-300">
              <span className="whitespace-nowrap">Explode Layers</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={explode}
                onChange={(e) => setExplode(Number(e.target.value))}
                className="w-24 accent-[#C83222] cursor-pointer"
              />
            </label>

            {/* Camera Angles */}
            <div className="flex items-center gap-1.5">
              {(
                [
                  ["hero", "45° Hero"],
                  ["top", "Overhead"],
                  ["macro", "Crust Macro"],
                ] as const
              ).map(([preset, label]) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => applyCameraPreset(preset)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    cameraPreset === preset
                      ? "bg-amber-600 text-white"
                      : "bg-stone-800 text-stone-300 hover:text-white"
                  }`}
                >
                  {label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setExplode(0);
                  applyCameraPreset("hero");
                }}
                aria-label="Reset 3D view"
                className="p-1.5 rounded-lg bg-stone-800 text-stone-300 hover:text-white"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
