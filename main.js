import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import nipplejs from 'nipplejs';
import { FluidSimulation } from './simulation.js';
import { MATERIALS, createMaterialConfig } from './materials.js';
import { setupKeyboardControls, setupMobileJoystick, updateCameraFromControls } from './controls.js';

const appEl = document.getElementById('app');

// Renderer
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setClearColor(0x07080b, 1);
appEl.appendChild(renderer.domElement);

// Scene & camera
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x050608, 0.22);

const camera = new THREE.PerspectiveCamera(
  55,
  window.innerWidth / window.innerHeight,
  0.1,
  100
);
camera.position.set(0, 2.4, 4.5);

// Lights
const hemiLight = new THREE.HemisphereLight(0xf5f5f5, 0x202020, 0.7);
scene.add(hemiLight);

const dirLight = new THREE.DirectionalLight(0xffffff, 0.5);
dirLight.position.set(3, 6, 2);
scene.add(dirLight);

// Container box
const boxSize = 3;
const boxGeo = new THREE.BoxGeometry(boxSize, boxSize, boxSize);
const boxMat = new THREE.MeshStandardMaterial({
  color: 0x14171c,
  roughness: 0.7,
  metalness: 0.1,
  transparent: true,
  opacity: 0.2,
  side: THREE.BackSide
});
const boxMesh = new THREE.Mesh(boxGeo, boxMat);
scene.add(boxMesh);

// Floor
const floorGeo = new THREE.PlaneGeometry(10, 10);
const floorMat = new THREE.MeshStandardMaterial({
  color: 0x11151b,
  roughness: 0.9,
  metalness: 0.05
});
const floor = new THREE.Mesh(floorGeo, floorMat);
floor.rotation.x = -Math.PI / 2;
floor.position.y = -boxSize / 2 - 0.01;
scene.add(floor);

// Controls
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.target.set(0, 0.4, 0);
controls.maxDistance = 10;
controls.minDistance = 1.4;
controls.maxPolarAngle = Math.PI * 0.49;
controls.minPolarAngle = 0.1;

// Fluid simulation
const sim = new FluidSimulation({
  scene,
  boxSize,
  maxParticles: 900
});

// UI elements
const pauseToggleBtn = document.getElementById('pauseToggle');
const addMaterialBtn = document.getElementById('addMaterial');
const materialSelect = document.getElementById('materialSelect');
let isPaused = true;

function updatePauseButton() {
  if (isPaused) {
    pauseToggleBtn.textContent = 'Start';
    pauseToggleBtn.classList.add('ui-button-toggle');
  } else {
    pauseToggleBtn.textContent = 'Pause';
    pauseToggleBtn.classList.add('ui-button-toggle');
  }
}
updatePauseButton();

pauseToggleBtn.addEventListener('click', () => {
  isPaused = !isPaused;
  updatePauseButton();
});

addMaterialBtn.addEventListener('click', () => {
  const materialId = materialSelect.value;
  const config = createMaterialConfig(MATERIALS[materialId]);
  sim.spawnBurst(config);
});

// Controls: desktop + mobile
const keyboardState = setupKeyboardControls(window);
const joystickState = setupMobileJoystick(document.getElementById('joystick-container'));

// Handle resize
function onResize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', onResize);

// Animation loop
let lastTime = performance.now();
function animate() {
  requestAnimationFrame(animate);

  const now = performance.now();
  const dt = Math.min((now - lastTime) / 1000, 0.033);
  lastTime = now;

  updateCameraFromControls(camera, controls, keyboardState, joystickState, dt);

  if (!isPaused) {
    sim.step(dt);
  }

  controls.update();
  renderer.render(scene, camera);
}
animate();