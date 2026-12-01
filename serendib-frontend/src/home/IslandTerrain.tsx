import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import { BufferGeometry, Color, Float32BufferAttribute, MathUtils, Vector3, type Group } from 'three';
import { coast, dem, inRing, terrainPosition, type MapMarker } from './islandGeography';

const water = new Color('#14313a');
const lowland = new Color('#638365');
const highland = new Color('#e4bd83');

function terrainGeometry() {
  const positions: number[] = [];
  const colors: number[] = [];
  const triangles: number[] = [];
  const landVertices: boolean[] = [];
  const [west, south, east, north] = dem.bounds;
  for (let row = 0; row < dem.height; row++) {
    for (let col = 0; col < dem.width; col++) {
      const point = {
        longitude: MathUtils.lerp(west, east, col / (dem.width - 1)),
        latitude: MathUtils.lerp(north, south, row / (dem.height - 1)),
      };
      const [x, height, z] = terrainPosition(point);
      const land = coast.some(ring => inRing(point, ring));
      positions.push(x, land ? height : -.02, z);
      landVertices.push(land);
      const tint = land ? lowland.clone().lerp(highland, Math.min(1, height * 1.65)) : water;
      colors.push(tint.r, tint.g, tint.b);

    }
  }
  for (let row = 0; row < dem.height - 1; row++) {
    for (let col = 0; col < dem.width - 1; col++) {
      const a = row * dem.width + col, b = a + dem.width;
      if (landVertices[a] || landVertices[b] || landVertices[a + 1]) triangles.push(a, b, a + 1);
      if (landVertices[b] || landVertices[b + 1] || landVertices[a + 1]) triangles.push(b, b + 1, a + 1);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
  geometry.setIndex(triangles);
  geometry.computeVertexNormals();
  return geometry;
}

function TerrainScene({ markers, selected, choose, angle, zoom, playing, region, onUnavailable }: {
  markers: MapMarker[]; selected?: MapMarker; choose: (id: number) => void;
  angle: number; zoom: number; playing: boolean; region?: number[][][]; onUnavailable: () => void;
}) {
  const geometry = useMemo(() => terrainGeometry(), []);
  const boundaries = useMemo(() => region?.map(ring => Float32Array.from(ring.flatMap(([longitude, latitude]) => {
    const [x, y, z] = terrainPosition({ longitude, latitude });
    return [x, y + .04, z];
  }))), [region]);
  const roots = useRef<Group>(null);
  const target = useRef(new Vector3());
  const focusPosition = useRef(new Vector3());
  const viewPosition = useRef(new Vector3());
  const { gl } = useThree();
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => {
    gl.domElement.addEventListener('webglcontextlost', onUnavailable);
    return () => gl.domElement.removeEventListener('webglcontextlost', onUnavailable);
  }, [gl, onUnavailable]);

  useFrame(({ camera, invalidate }, delta) => {
    const focus = selected ? terrainPosition(selected.coordinates) : [0, 0, 0];
    const smoothing = playing ? 1 - Math.exp(-Math.max(.016, delta) * 4) : 1;
    focusPosition.current.set(focus[0] * .52, 0, focus[2] * .42);
    target.current.lerp(focusPosition.current, smoothing);
    const distance = 8.9 / zoom;
    viewPosition.current.set(
      target.current.x + Math.sin(angle) * distance * .68,
      distance * .72,
      target.current.z + Math.cos(angle) * distance * .68,
    );
    camera.position.lerp(viewPosition.current, smoothing);
    camera.lookAt(target.current);
    if (roots.current) roots.current.position.y = MathUtils.lerp(roots.current.position.y, 0, smoothing * .72);
    if (playing && (camera.position.distanceToSquared(viewPosition.current) > .000025 ||
      target.current.distanceToSquared(focusPosition.current) > .000025 || Math.abs(roots.current?.position.y ?? 0) > .005)) {
      invalidate();
    }
  });

  return <>
    <ambientLight intensity={1.42} />
    <directionalLight position={[-4, 7, -3]} intensity={2.3} color="#ffe0b4" />
    <gridHelper args={[26, 52, '#517b7f', '#25444d']} position={[0, -.055, 0]} />
    <group ref={roots} position={[0, playing ? -.7 : 0, 0]}>
      <mesh geometry={geometry}>
        <meshStandardMaterial vertexColors roughness={.88} metalness={.03} />
      </mesh>
      {boundaries?.map((ring, index) => <lineLoop key={index}>
        <bufferGeometry><bufferAttribute attach="attributes-position" args={[ring, 3]} /></bufferGeometry>
        <lineBasicMaterial color="#fbe2a6" />
      </lineLoop>)}
      {markers.map(({ place, coordinates }) => {
        const [x, y, z] = terrainPosition(coordinates);
        const active = selected?.place.id === place.id;
        return <group key={place.id} position={[x, y, z]}>
          <mesh position={[0, .14, 0]} onClick={event => { event.stopPropagation(); choose(place.id); }}>
            <sphereGeometry args={[active ? .095 : .06, 12, 10]} />
            <meshBasicMaterial color={active ? '#fff6d7' : '#ffce83'} />
          </mesh>
          <mesh position={[0, .058, 0]}>
            <cylinderGeometry args={[.011, .011, .12, 6]} />
            <meshBasicMaterial color="#edbf7b" />
          </mesh>
        </group>;
      })}
    </group>
  </>;
}

export default function IslandTerrain(props: {
  markers: MapMarker[]; selected?: MapMarker; choose: (id: number) => void;
  angle: number; zoom: number; playing: boolean; region?: number[][][];
}) {
  const [lost, setLost] = useState(false);
  if (lost) return null;
  return <div className="island-terrain" aria-hidden="true">
    <Canvas frameloop="demand" dpr={[.8, 1.45]} camera={{ position: [1, 5.4, 7], fov: 49 }}
      gl={{ alpha: true, antialias: true, powerPreference: 'low-power' }}>
      <TerrainScene {...props} onUnavailable={() => setLost(true)} />
    </Canvas>
  </div>;
}
