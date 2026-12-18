'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { assetPath } from '@/lib/assetPath';
import { config, createCoverage, createSurveyPath } from '@/lib/flight/survey';
import type { FlightAssets } from '@/types/researchProject';
import type { SensingMode } from './RemoteSensingPanel';
import { createSensingLayer, layerIndex } from './SensingLayer';

type CameraMode = 'overview' | 'orbit' | 'follow';

function LayerLegend({ mode }: { mode: SensingMode }) {
    const id = useId();
    if (mode === 'rgb') return <span>RGB · Natural color</span>;
    if (mode === 'hyperspectral') return <span>Hyperspectral swath</span>;
    const height = mode === 'lidar';
    const colors = height ? ['#000080','#0000ff','#0080ff','#00ffff','#80ff80','#ffff00','#ff8000','#ff0000','#800000'] : ['#db3817','#ffe042','#038a40'];
    return <svg viewBox="0 0 176 22" width="176" height="22" role="img" aria-label={height ? 'Canopy height from 0 to 30 meters' : 'Simulated NDVI from low to high vigor'}>
        <defs><linearGradient id={id}>{colors.map((color, i) => <stop key={color} offset={i/(colors.length-1)} stopColor={color} />)}</linearGradient></defs>
        <g fill="currentColor" fontSize="12">
            <text x="0" y="15">{height ? 'Height' : 'NDVI'}</text>
            <text x="61" y="15" textAnchor="end">{height ? '0' : 'Low'}</text>
            <rect x="67" y="7" width="68" height="8" rx="3" fill={`url(#${id})`} />
            <text x="141" y="15">{height ? '30 m' : 'High'}</text>
        </g>
    </svg>;
}

// Project a rotation-invariant octagonal envelope around the drone's world
// position so spinning rotors and yaw turns never jitter the marker box.
function createMarker(drone: THREE.Object3D, marker: HTMLDivElement) {
    const corner = new THREE.Vector3();
    const projection = new THREE.Matrix4();
    const angles = Array.from({ length: 8 }, (_, i) => i * Math.PI / 4);
    return (camera: THREE.Camera, width: number, height: number, follow: boolean) => {
        marker.style.visibility = 'hidden';
        if (follow) return;
        projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
        const scale = drone.scale.x;
        const radius = 3.45 * scale;
        const minY = -0.95 * scale, maxY = 0.55 * scale;
        let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
        for (const angle of angles) {
            const dx = Math.cos(angle) * radius;
            const dz = Math.sin(angle) * radius;
            for (const dy of [minY, maxY]) {
                corner.set(drone.position.x + dx, drone.position.y + dy, drone.position.z + dz)
                    .applyMatrix4(projection);
                if (Math.abs(corner.z) > 1) return;
                const x = (1 + corner.x) * width / 2, y = (1 - corner.y) * height / 2;
                left = Math.min(left, x);
                right = Math.max(right, x);
                top = Math.min(top, y);
                bottom = Math.max(bottom, y);
            }
        }
        if (left < 3 || right > width-3 || bottom > height-3 || top < 3 || right-left > width/3) return;
        marker.style.width = `${(right - left + 6).toFixed(1)}px`;
        marker.style.height = `${(bottom - top + 6).toFixed(1)}px`;
        marker.style.transform = `translate3d(${(left - 3).toFixed(1)}px, ${(top - 3).toFixed(1)}px, 0)`;
        marker.style.setProperty('--label-y', top >= 22 ? '-18px' : '0px');
        marker.style.setProperty('--label-x', `${Math.min(0, width-left-36)}px`);
        marker.style.visibility = 'visible';
    };
}

export default function FlightViewer({ assets, preview, mode }: { assets: FlightAssets; preview: boolean; mode: SensingMode }) {
    const host = useRef<HTMLDivElement>(null);
    const droneLabel = useRef<HTMLDivElement>(null);
    const invalidate = useRef(() => {});
    const playback = useRef({ time: 0, playing: false, speed: 1, camera: 'overview' as CameraMode, zoom: 1, mode });
    const [playing, setPlaying] = useState(false);
    const [ready, setReady] = useState(false);
    const [error, setError] = useState('');
    const [time, setTime] = useState(0);
    const [coverage, setCoverage] = useState(0);
    const [cameraMode, setCameraMode] = useState<CameraMode>('overview');

    useEffect(() => {
        playback.current.mode = mode;
        invalidate.current();
    }, [mode]);

    useEffect(() => {
        const container = host.current;
        const label = droneLabel.current;
        if (!container || !label) return;
        const state = playback.current;
        let disposed = false, visible = false, loaded = false;
        let frame = 0, last = 0, lastUI = -1, width = 1, height = 1;
        let lastCamera: CameraMode = 'overview';
        const scene = new THREE.Scene();
        const sky = new THREE.Color();
        scene.background = sky;
        const camera = new THREE.PerspectiveCamera(42, 1, .5, 1200);
        const overview = new THREE.Vector3(175, 180, 220);
        camera.position.copy(overview);
        camera.lookAt(0, -12, 0);
        let renderer: THREE.WebGLRenderer;
        try {
            renderer = new THREE.WebGLRenderer({ antialias: true });
        } catch {
            setError('Interactive 3D is unavailable on this device. The forest preview is shown below.');
            return;
        }
        const mobile = window.innerWidth < 640;
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, mobile ? 1.25 : 1.75));
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.05;
        renderer.shadowMap.enabled = !mobile;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        const canvas = renderer.domElement;
        canvas.setAttribute('aria-label', '3D forest survey. Use the controls below to change the flight.');
        canvas.style.width = canvas.style.height = '100%';
        container.appendChild(canvas);
        const orbit = new OrbitControls(camera, canvas);
        orbit.target.set(0, -12, 0);
        orbit.enabled = false;
        canvas.style.touchAction = 'pan-y';
        orbit.listenToKeyEvents(canvas);
        orbit.minDistance = 25;
        orbit.maxDistance = 500;
        orbit.maxPolarAngle = Math.PI / 2 - .08;

        scene.add(new THREE.HemisphereLight('#f2f7ff', '#6e7959', 1.6));
        const sun = new THREE.DirectionalLight('#fff2d5', 2.6);
        sun.position.set(-80, 150, 60);
        sun.castShadow = true;
        sun.shadow.mapSize.set(2048, 2048);
        Object.assign(sun.shadow.camera, { left: -150, right: 150, top: 150, bottom: -150, far: 400 });
        sun.shadow.normalBias = .15;
        scene.add(sun);
        const sensing = createSensingLayer();
        const path = createSurveyPath();
        const route = new THREE.Line(new THREE.BufferGeometry().setFromPoints(path.getPoints(800)),
            new THREE.LineBasicMaterial({ color: '#176858', transparent: true, opacity: .8 }));
        const footprint = new THREE.Mesh(new THREE.PlaneGeometry(config.footprintWidth, config.footprintDepth),
            new THREE.MeshBasicMaterial({ color: '#bce6ce', transparent: true, opacity: .65, depthWrite: false, side: THREE.DoubleSide }));
        footprint.rotation.x = -Math.PI / 2;
        const beamGeo = new THREE.BufferGeometry();
        beamGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(24), 3));
        const beam = new THREE.LineSegments(beamGeo, new THREE.LineBasicMaterial({ color: '#397c86', transparent: true, opacity: .5 }));
        beam.frustumCulled = false;
        const cells = createCoverage(path).sort((a,b) => a.arrival - b.arrival);
        const visited = new THREE.InstancedMesh(new THREE.PlaneGeometry(5.8, 5.8),
            new THREE.MeshBasicMaterial({ color: '#61c3a7', transparent: true, opacity: .32, depthWrite: false, side: THREE.DoubleSide }), cells.length);
        const cellMatrix = new THREE.Matrix4().makeRotationX(-Math.PI/2);
        cells.forEach((cell, i) => visited.setMatrixAt(i, cellMatrix.setPosition(cell.x, .65, cell.z)));
        visited.frustumCulled = false;
        scene.add(route, footprint, beam, visited);

        let drone: THREE.Object3D | undefined;
        let updateMarker: ReturnType<typeof createMarker> | undefined;
        const rotors: THREE.Object3D[] = [];
        const position = new THREE.Vector3(), tangent = new THREE.Vector3(), ahead = new THREE.Vector3();
        const followOffset = new THREE.Vector3(18, 22, 0);

        function requestRender() {
            if (!disposed && loaded && visible && !document.hidden && !frame) frame = requestAnimationFrame(render);
        }
        function render(stamp: number) {
            frame = 0;
            const delta = last ? Math.min((stamp - last) / 1000, .1) : 0;
            last = state.playing ? stamp : 0;
            if (state.playing) {
                state.time += delta * state.speed;
                if (preview) state.time %= config.previewDuration;
                else if (state.time >= config.duration) {
                    state.time = config.duration;
                    state.playing = false;
                    setPlaying(false);
                }
            }
            const progress = state.time / config.duration;
            path.getPoint(progress, position);
            path.getPoint(Math.max(0, progress - .001), tangent);
            path.getPoint(Math.min(1, progress + .001), ahead);
            tangent.subVectors(ahead, tangent).normalize();
            sensing.layer.value = layerIndex[state.mode];
            sensing.swathZ.value = position.z;
            const follow = state.camera === 'follow';
            if (drone) {
                drone.position.copy(position);
                drone.rotation.y = Math.atan2(tangent.x, tangent.z);
                drone.scale.setScalar(follow ? 2 : 3.2);
            }
            rotors.forEach((rotor, i) => { rotor.rotation.y = state.time * 12 * (i % 2 ? 1 : -1); });
            footprint.position.set(position.x, .8, position.z);
            const points = beamGeo.attributes.position;
            for (let i = 0; i < 4; i++) {
                points.setXYZ(i*2, position.x, position.y-.7, position.z);
                points.setXYZ(i*2+1, position.x + (i%2 ? 1 : -1)*config.footprintWidth/2, .8, position.z + (i<2 ? -1 : 1)*config.footprintDepth/2);
            }
            points.needsUpdate = true;
            const tick = Math.floor(state.time * 10);
            if (tick !== lastUI || !state.playing) {
                let count = 0;
                while (count < cells.length && cells[count].arrival <= progress) count++;
                visited.count = count;
                setTime(state.time);
                setCoverage(Math.round(count / cells.length * 100));
                lastUI = tick;
            }
            if (state.camera !== lastCamera) {
                orbit.enabled = state.camera === 'orbit';
                canvas.style.touchAction = orbit.enabled ? 'none' : 'pan-y';
                canvas.tabIndex = orbit.enabled ? 0 : -1;
                if (!follow) {
                    camera.position.copy(overview);
                    orbit.target.set(0, -12, 0);
                    orbit.update();
                }
                lastCamera = state.camera;
            }
            if (follow) {
                camera.position.copy(position).addScaledVector(tangent, -38).add(followOffset);
                camera.lookAt(position.x, position.y-9, position.z);
            } else if (state.zoom !== 1) {
                camera.position.sub(orbit.target).multiplyScalar(state.zoom).add(orbit.target);
                state.zoom = 1;
                orbit.update();
            }
            const zoom = follow ? Math.min(1, camera.aspect) : 1.2 * Math.min(1, camera.aspect/1.45);
            if (camera.zoom !== zoom) {
                camera.zoom = zoom;
                camera.updateProjectionMatrix();
            }
            renderer.render(scene, camera);
            updateMarker?.(camera, width, height, follow);
            if (state.playing) requestRender();
        }

        invalidate.current = requestRender;
        orbit.addEventListener('change', requestRender);
        const resume = () => {
            cancelAnimationFrame(frame);
            frame = last = 0;
            requestRender();
        };
        const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; resume(); });
        observer.observe(container);
        document.addEventListener('visibilitychange', resume);
        const resize = new ResizeObserver(([entry]) => {
            width = Math.max(1, entry.contentRect.width);
            height = Math.max(1, entry.contentRect.height);
            camera.aspect = width / height;
            camera.updateProjectionMatrix();
            renderer.setSize(width, height, false);
            requestRender();
        });
        resize.observe(container);
        const syncTheme = () => {
            sky.setStyle(getComputedStyle(container).backgroundColor);
            requestRender();
        };
        const theme = new MutationObserver(syncTheme);
        theme.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
        syncTheme();
        const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
        const onMotion = () => {
            if (reducedMotion.matches) { state.playing = false; setPlaying(false); }
        };
        reducedMotion.addEventListener('change', onMotion);
        const onContextLost = (event: Event) => {
            event.preventDefault();
            loaded = state.playing = false;
            cancelAnimationFrame(frame);
            setPlaying(false);
            setError('The 3D view was interrupted. Reload to try again.');
        };
        canvas.addEventListener('webglcontextlost', onContextLost);
        function disposeObject(object: THREE.Object3D) {
            object.traverse(child => {
                if (child instanceof THREE.Mesh || child instanceof THREE.Line) {
                    child.geometry.dispose();
                    const materials = Array.isArray(child.material) ? child.material : [child.material];
                    for (const material of materials) material.dispose();
                    if (child instanceof THREE.InstancedMesh) child.dispose();
                }
            });
        }
        new GLTFLoader().load(assetPath(assets.model), gltf => {
            if (disposed) { disposeObject(gltf.scene); return; }
            scene.add(gltf.scene);
            gltf.scene.traverse(object => {
                if (!(object instanceof THREE.Mesh)) return;
                object.castShadow = object.receiveShadow = true;
                if (object instanceof THREE.InstancedMesh || object.name === 'Terrain') sensing.apply(object.material);
            });
            drone = gltf.scene.getObjectByName('SurveyDrone');
            if (drone) {
                drone.traverse(object => {
                    if (object.name.startsWith('Rotor_')) rotors.push(object);
                    if (object instanceof THREE.Mesh) {
                        object.receiveShadow = false;
                        if (object.name.startsWith('Rotor_')) object.castShadow = false;
                    }
                });
                updateMarker = createMarker(drone, label);
            }
            loaded = true;
            setReady(true);
            state.playing = preview && !reducedMotion.matches;
            setPlaying(state.playing);
            requestRender();
        }, undefined, () => {
            if (!disposed) setError('The model could not load. The forest preview is shown below.');
        });
        return () => {
            disposed = true;
            cancelAnimationFrame(frame);
            observer.disconnect();
            resize.disconnect();
            theme.disconnect();
            document.removeEventListener('visibilitychange', resume);
            reducedMotion.removeEventListener('change', onMotion);
            canvas.removeEventListener('webglcontextlost', onContextLost);
            orbit.removeEventListener('change', requestRender);
            orbit.dispose();
            disposeObject(scene);
            sun.shadow.dispose();
            renderer.dispose();
            canvas.remove();
        };
    }, [assets.model, preview]);

    function togglePlayback() {
        const state = playback.current;
        if (state.time >= config.duration) state.time = 0;
        state.playing = !state.playing;
        setPlaying(state.playing);
        invalidate.current();
    }
    function seek(value: number) {
        playback.current.time = value;
        setTime(value);
        invalidate.current();
    }
    const buttonClass = 'inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-primary/15 bg-background px-2.5 text-xs font-bold text-primary hover:border-accent disabled:opacity-50';
    return <>
        <div className="row-start-1 flex min-h-10 flex-wrap items-center justify-between gap-x-1 gap-y-1 px-3 py-2 text-xs font-bold text-primary">
            {error ? <p role="status">{error}</p> : <>
                <div aria-live="polite"><LayerLegend mode={mode} /></div>
                <span className="font-normal tabular-nums text-neutral-600">{ready ? coverage + '% surveyed' : 'Loading…'}</span>
            </>}
        </div>
        <div className="relative col-start-1 row-start-2 overflow-hidden">
            <div ref={host} className={`absolute inset-0 bg-[var(--survey-sky)] ${!ready || error ? 'invisible' : ''}`} />
            <div ref={droneLabel} aria-hidden className={`pointer-events-none invisible absolute left-0 top-0 rounded-sm border-2 border-[#ffe600] shadow-[0_0_0_1px_rgba(0,0,0,0.45)] will-change-transform ${error ? 'hidden' : ''}`}>
                <span className="absolute left-[var(--label-x)] top-[var(--label-y)] rounded-sm bg-[#ffe600] px-1 text-[10px] font-bold leading-4 tracking-wide text-black">UAV</span>
            </div>
        </div>
        {!error && <div role="group" aria-label="Flight controls" className="row-start-3 flex flex-wrap items-center gap-2 px-3 py-2">
            <button type="button" disabled={!ready} onClick={togglePlayback} className={buttonClass}>
                {playing ? <Pause size={13} fill="currentColor" /> : <Play size={13} fill="currentColor" />}{playing ? 'Pause' : 'Play'}
            </button>
            {!preview && <>
                <button type="button" disabled={!ready} onClick={() => seek(0)} className={buttonClass} aria-label="Restart"><RotateCcw size={15} /></button>
                <select aria-label="Flight speed" defaultValue="1" disabled={!ready} onChange={e => { playback.current.speed = Number(e.target.value); }} className={buttonClass}>
                    {[.5, 1, 2].map(value => <option key={value} value={value}>{value}×</option>)}
                </select>
                <select aria-label="Camera mode" value={cameraMode} disabled={!ready} onChange={e => {
                    const value = e.target.value as CameraMode;
                    setCameraMode(value);
                    playback.current.camera = value;
                    invalidate.current();
                }} className={buttonClass}>
                    <option value="overview">Overview</option><option value="orbit">Free orbit</option><option value="follow">Drone follow</option>
                </select>
                {cameraMode === 'orbit' && [0.8, 1.25].map(factor =>
                    <button type="button" key={factor} className={buttonClass} onClick={() => { playback.current.zoom = factor; invalidate.current(); }}
                        aria-label={factor < 1 ? 'Zoom in' : 'Zoom out'}>{factor < 1 ? '+' : '−'}</button>)}
            </>}
            <div className="flex min-w-[140px] flex-1 items-center gap-2">
                <input aria-label="Flight timeline" type="range" min="0" max={preview ? config.previewDuration : config.duration} step="0.1" value={time}
                    disabled={!ready} onChange={e => seek(Number(e.target.value))} className="min-w-0 flex-1 accent-[var(--accent)]" />
                <span className="text-xs tabular-nums text-primary">{Math.floor(time)} / {preview ? config.previewDuration : config.duration}s</span>
            </div>
        </div>}
    </>;
}
