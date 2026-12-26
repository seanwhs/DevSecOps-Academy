// 3D scene — Pipeline Defense (lazy-loaded; WebGL fallback handled by parent).
import { useRef, useState, useMemo } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import type { Group, Mesh } from "three";

export interface Package3D {
  id: number;
  lane: number;      // -1..1 across the pipe width
  z: number;         // progress along the pipeline
  speed: number;
  malicious: boolean;
  kind: string;      // "dependency" | "secret" | "commit"
  caught: boolean;
}

export interface GameSnapshot {
  packages: Package3D[];
  score: number;
  missed: number;
  caught: number;
  round: number;
  timeLeft: number;
}

const LANES = [-0.8, 0, 0.8];
const PIPE_LENGTH = 9;

function Pipeline({ hitFlash }: { hitFlash: boolean }) {
  return (
    <group>
      {/* pipeline bed */}
      <mesh position={[0, -0.4, 0]} receiveShadow>
        <boxGeometry args={[3.2, 0.3, PIPE_LENGTH]} />
        <meshStandardMaterial color={hitFlash ? "#5a2a24" : "#132c42"} />
      </mesh>
      {/* production gate at the far end */}
      <mesh position={[0, 0.4, -PIPE_LENGTH / 2 - 0.6]}>
        <boxGeometry args={[3.4, 1.6, 0.7]} />
        <meshStandardMaterial color="#1a3550" emissive="#37dcf2" emissiveIntensity={0.25} />
      </mesh>
      <mesh position={[0, 0.4, -PIPE_LENGTH / 2 - 0.24]}>
        <planeGeometry args={[3.0, 1.2]} />
        <meshBasicMaterial color="#37dcf2" transparent opacity={0.18} />
      </mesh>
    </group>
  );
}

function PackageMesh({ pkg, onClick }: { pkg: Package3D; onClick: (id: number) => void }) {
  const ref = useRef<Mesh>(null);
  const color = pkg.caught ? "#3a4a58" : pkg.malicious ? "#e36c5c" : pkg.kind === "secret" ? "#ff862f" : "#37dcf2";
  useFrame(() => {
    if (ref.current) {
      ref.current.position.set(pkg.lane, 0.05, pkg.z);
      ref.current.rotation.y += 0.02;
    }
  });
  return (
    <mesh
      ref={ref}
      castShadow
      onPointerDown={(e) => {
        e.stopPropagation();
        onClick(pkg.id);
      }}
    >
      <boxGeometry args={[0.55, 0.55, 0.55]} />
      <meshStandardMaterial color={color} emissive={pkg.malicious && !pkg.caught ? "#e36c5c" : "#000000"} emissiveIntensity={pkg.malicious && !pkg.caught ? 0.55 : 0} />
    </mesh>
  );
}

function CameraRig() {
  useFrame(({ camera }) => {
    camera.position.set(0, 4.2, PIPE_LENGTH / 2 + 3.4);
    camera.lookAt(0, 0, 0.3); // keeps both the spawn point and the gate in frame
  });
  return null;
}

export default function Scene({ snapshot, onCatch }: { snapshot: GameSnapshot; onCatch: (id: number) => void }) {
  const [hitFlash] = useState(false);
  const groupRef = useRef<Group>(null);
  const active = useMemo(() => snapshot.packages.filter((p) => !p.caught), [snapshot.packages]);

  return (
    <Canvas
      shadows
      dpr={[1, 1.5]}
      camera={{ fov: 55 }}
      gl={{ antialias: true }}
      onCreated={({ gl }) => {
        gl.domElement.addEventListener("webglcontextlost", (e) => e.preventDefault(), false);
      }}
      aria-label="3D pipeline defense scene"
    >
      <color attach="background" args={["#0b1c2c"]} />
      <ambientLight intensity={0.7} />
      <directionalLight position={[4, 8, 4]} intensity={1.1} castShadow />
      <CameraRig />
      <group ref={groupRef}>
        <Pipeline hitFlash={hitFlash} />
        {active.map((p) => (
          <PackageMesh key={p.id} pkg={p} onClick={onCatch} />
        ))}
      </group>
      {/* lane markers */}
      {LANES.map((x) => (
        <mesh key={x} position={[x, -0.22, 0]}>
          <boxGeometry args={[0.05, 0.02, PIPE_LENGTH]} />
          <meshBasicMaterial color="#37dcf2" opacity={0.35} transparent />
        </mesh>
      ))}
    </Canvas>
  );
}

export { LANES, PIPE_LENGTH };
