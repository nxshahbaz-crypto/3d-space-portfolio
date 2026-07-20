/**
 * Cosmic Dev Studio - Interactive 3D Portfolio Logic
 * Powered by Three.js & GSAP
 */

// Global Variables
let scene, camera, renderer, starField, crystal, outerCrystal, skillGroup;
let raycaster, mouse;
let cursorLight;
let audioContext, ambientDrone, droneGain;
let isAudioPlaying = false;
let currentScrollY = 0;
let scrollTargetY = 0;
let scrollPercent = 0;

// Constellation Coordinates for Skills
const skillNodes = [
  { name: 'Three.js / WebGL', x: -3, y: 1, z: -2, color: 0x00f3ff },
  { name: 'JavaScript', x: 3, y: 2, z: -1, color: 0xb900ff },
  { name: 'GSAP Animations', x: -2, y: -2, z: 2, color: 0x0066ff },
  { name: 'HTML5 / CSS3', x: 2, y: -2, z: 1, color: 0x00f3ff }
];

// Initialize application
window.addEventListener('DOMContentLoaded', () => {
  initThree();
  createStarfield();
  createCentralCrystal();
  createSkillsConstellation();
  setupEventListeners();
  setupScrollAnimation();
  setupTiltEffect();
  animate();
});

// Setup Three.js environment
function initThree() {
  const container = document.getElementById('canvas-container');
  const canvas = document.getElementById('canvas3d');

  // Scene
  scene = new THREE.Scene();

  // Fog to create space depth
  scene.fog = new THREE.FogExp2(0x03000c, 0.015);

  // Camera
  camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
  camera.position.z = 12;

  // Renderer
  renderer = new THREE.WebGLRenderer({
    canvas: canvas,
    antialias: true,
    alpha: true
  });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;

  // Lighting
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.2);
  scene.add(ambientLight);

  const keyLight = new THREE.DirectionalLight(0xb900ff, 1.5);
  keyLight.position.set(5, 5, 5);
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0x00f3ff, 1.2);
  fillLight.position.set(-5, -5, 5);
  scene.add(fillLight);

  // Cursor glowing point light
  cursorLight = new THREE.PointLight(0x00f3ff, 0, 15);
  scene.add(cursorLight);

  // Interaction variables
  raycaster = new THREE.Raycaster();
  mouse = new THREE.Vector2();
}

// Create stardust particle field
function createStarfield() {
  const particleCount = 2000;
  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array(particleCount * 3);
  const colors = new Float32Array(particleCount * 3);
  const sizes = new Float32Array(particleCount);

  const colorPalette = [
    new THREE.Color(0x00f3ff), // Cyan
    new THREE.Color(0xb900ff), // Purple
    new THREE.Color(0x0066ff), // Blue
    new THREE.Color(0xffffff)  // White
  ];

  for (let i = 0; i < particleCount; i++) {
    // Spherical distribution
    const r = 20 + Math.random() * 40;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);

    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
    positions[i * 3 + 2] = r * Math.cos(phi);

    // Color variation
    const col = colorPalette[Math.floor(Math.random() * colorPalette.length)];
    colors[i * 3] = col.r;
    colors[i * 3 + 1] = col.g;
    colors[i * 3 + 2] = col.b;

    sizes[i] = 1.0 + Math.random() * 2.5;
  }

  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  // Custom transparent circle point shader behavior via material
  const material = new THREE.PointsMaterial({
    size: 0.15,
    vertexColors: true,
    transparent: true,
    opacity: 0.8,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });

  starField = new THREE.Points(geometry, material);
  scene.add(starField);
}

// Create dynamic 3D morphing central crystal
function createCentralCrystal() {
  const crystalGroup = new THREE.Group();

  // 1. Core mesh (Octahedron)
  const geomInner = new THREE.OctahedronGeometry(2.5, 1);
  const matInner = new THREE.MeshStandardMaterial({
    color: 0x07070c,
    roughness: 0.1,
    metalness: 0.9,
    flatShading: true,
    bumpScale: 0.05
  });
  crystal = new THREE.Mesh(geomInner, matInner);
  crystalGroup.add(crystal);

  // 2. Wireframe shell
  const geomOuter = new THREE.IcosahedronGeometry(2.8, 1);
  const matOuter = new THREE.MeshBasicMaterial({
    color: 0x00f3ff,
    wireframe: true,
    transparent: true,
    opacity: 0.25,
    blending: THREE.AdditiveBlending
  });
  outerCrystal = new THREE.Mesh(geomOuter, matOuter);
  crystalGroup.add(outerCrystal);

  // Positioning relative to hero
  crystalGroup.position.set(3, 0, 0);
  scene.add(crystalGroup);
}

// Create 3D Nodes representing Skills
function createSkillsConstellation() {
  skillGroup = new THREE.Group();
  skillGroup.position.set(0, -18, -2); // Lower section position

  const nodeGeometry = new THREE.SphereGeometry(0.3, 16, 16);
  const lineMaterial = new THREE.LineBasicMaterial({
    color: 0x0066ff,
    transparent: true,
    opacity: 0.3
  });

  const connectionPoints = [];

  skillNodes.forEach(node => {
    // Material custom to each node
    const nodeMaterial = new THREE.MeshStandardMaterial({
      color: node.color,
      emissive: node.color,
      emissiveIntensity: 0.8,
      roughness: 0.2,
      metalness: 0.8
    });

    const mesh = new THREE.Mesh(nodeGeometry, nodeMaterial);
    mesh.position.set(node.x, node.y, node.z);
    mesh.userData = { name: node.name }; // Store skill name for raycasting
    skillGroup.add(mesh);

    connectionPoints.push(mesh.position);
  });

  // Connect nodes with holographic lines
  for (let i = 0; i < connectionPoints.length; i++) {
    for (let j = i + 1; j < connectionPoints.length; j++) {
      const lineGeom = new THREE.BufferGeometry().setFromPoints([
        connectionPoints[i],
        connectionPoints[j]
      ]);
      const line = new THREE.Line(lineGeom, lineMaterial);
      skillGroup.add(line);
    }
  }

  scene.add(skillGroup);
}

// Map scroll movement to camera tracking
function setupScrollAnimation() {
  window.addEventListener('scroll', () => {
    scrollTargetY = window.scrollY;
    
    // Header state scroll detection
    const header = document.querySelector('header');
    if (window.scrollY > 50) {
      header.classList.add('scrolled');
    } else {
      header.classList.remove('scrolled');
    }
  });
}

// 3D Mouse tilt effect for Project Cards
function setupTiltEffect() {
  const cards = document.querySelectorAll('.tilt-element');
  cards.forEach(card => {
    card.addEventListener('mousemove', e => {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left; // x coordinate inside element
      const y = e.clientY - rect.top;  // y coordinate inside element
      
      const centerX = rect.width / 2;
      const centerY = rect.height / 2;
      
      const rotateX = ((centerY - y) / centerY) * 12; // Max tilt angle X
      const rotateY = ((x - centerX) / centerX) * 12; // Max tilt angle Y
      
      card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.02, 1.02, 1.02)`;
      
      // Play a very subtle high-pitch blip synth sound once on hover
      if (!card.dataset.hovered && isAudioPlaying) {
        card.dataset.hovered = 'true';
        playBlip(600 + Math.random() * 200, 0.05);
      }
    });

    card.addEventListener('mouseleave', () => {
      card.style.transform = `perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)`;
      card.dataset.hovered = '';
    });
  });
}

// User interactions (Resizing, Mouse cursor parallax, Nav tracking)
function setupEventListeners() {
  // Viewport resize
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  // Mouse move updates coordinates
  window.addEventListener('mousemove', (event) => {
    mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
    mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;

    // Smoothly align stardust light to cursor
    cursorLight.position.x = mouse.x * 10;
    cursorLight.position.y = mouse.y * 10;
  });

  // Focus Button (Toggles UI elements HUD visibility)
  const focusBtn = document.getElementById('focus-toggle');
  const mainOverlay = document.querySelector('main');
  let focusActive = false;

  focusBtn.addEventListener('click', () => {
    focusActive = !focusActive;
    if (focusActive) {
      mainOverlay.style.opacity = '0.08';
      mainOverlay.style.pointerEvents = 'none';
      focusBtn.classList.add('active');
      focusBtn.innerHTML = '<i class="fa-solid fa-eye-slash"></i>';
      // Make cursor light bright when viewing 3D environment only
      cursorLight.intensity = 3;
    } else {
      mainOverlay.style.opacity = '1';
      mainOverlay.style.pointerEvents = 'auto';
      focusBtn.classList.remove('active');
      focusBtn.innerHTML = '<i class="fa-solid fa-eye"></i>';
      cursorLight.intensity = 0;
    }
    if (isAudioPlaying) playBlip(400, 0.1);
  });

  // Audio Button Logic
  const audioBtn = document.getElementById('audio-toggle');
  audioBtn.addEventListener('click', () => {
    if (!audioContext) {
      initAudioSynth();
    }
    
    isAudioPlaying = !isAudioPlaying;
    if (isAudioPlaying) {
      audioContext.resume();
      droneGain.gain.linearRampToValueAtTime(0.08, audioContext.currentTime + 1.5);
      audioBtn.classList.add('active');
      audioBtn.innerHTML = '<i class="fa-solid fa-volume-high fa-beat-fade"></i>';
      playBlip(520, 0.15);
    } else {
      droneGain.gain.linearRampToValueAtTime(0, audioContext.currentTime + 0.5);
      audioBtn.classList.remove('active');
      audioBtn.innerHTML = '<i class="fa-solid fa-volume-xmark"></i>';
    }
  });

  // Navigation Click Sound & active scroll state
  const navLinks = document.querySelectorAll('nav a');
  navLinks.forEach(link => {
    link.addEventListener('click', () => {
      if (isAudioPlaying) playBlip(750, 0.08);
    });
  });

  // Scroll section highlight integration
  const sections = document.querySelectorAll('section');
  window.addEventListener('scroll', () => {
    let current = '';
    const scrollPos = window.scrollY + 200;

    sections.forEach(section => {
      if (scrollPos >= section.offsetTop) {
        current = section.getAttribute('id');
      }
    });

    navLinks.forEach(link => {
      link.classList.remove('active');
      if (link.getAttribute('href') === `#${current}`) {
        link.classList.add('active');
      }
    });
  });
}

// Ambient Cosmic Synth Drone Setup (using Web Audio API)
function initAudioSynth() {
  audioContext = new (window.AudioContext || window.webkitAudioContext)();
  
  // Create volume node
  droneGain = audioContext.createGain();
  droneGain.gain.setValueAtTime(0, audioContext.currentTime);
  droneGain.connect(audioContext.destination);

  // 1. Low frequency drone generator
  const osc1 = audioContext.createOscillator();
  const osc2 = audioContext.createOscillator();
  const filter = audioContext.createBiquadFilter();

  osc1.type = 'sawtooth';
  osc1.frequency.setValueAtTime(55, audioContext.currentTime); // A1 note
  
  osc2.type = 'sine';
  osc2.frequency.setValueAtTime(55.5, audioContext.currentTime); // detuned

  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(120, audioContext.currentTime);
  filter.Q.setValueAtTime(5, audioContext.currentTime);

  osc1.connect(filter);
  osc2.connect(filter);
  filter.connect(droneGain);

  osc1.start();
  osc2.start();

  // Subtle LFO modulation for filtering to make the sound breathe
  const lfo = audioContext.createOscillator();
  const lfoGain = audioContext.createGain();
  
  lfo.frequency.setValueAtTime(0.15, audioContext.currentTime); // 0.15Hz rate
  lfoGain.gain.setValueAtTime(40, audioContext.currentTime); // Mod depth
  
  lfo.connect(lfoGain);
  lfoGain.connect(filter.frequency);
  lfo.start();
}

// Generate synthesizer beep/blip sound effects
function playBlip(freq, duration) {
  if (!audioContext || !isAudioPlaying) return;

  const osc = audioContext.createOscillator();
  const gain = audioContext.createGain();

  osc.type = 'triangle';
  osc.frequency.setValueAtTime(freq, audioContext.currentTime);
  
  gain.gain.setValueAtTime(0.12, audioContext.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + duration);

  osc.connect(gain);
  gain.connect(audioContext.destination);

  osc.start();
  osc.stop(audioContext.currentTime + duration);
}

// Main Frame Rendering Loop
function animate() {
  requestAnimationFrame(animate);

  // Smooth scroll interpolation (Lerping)
  currentScrollY += (scrollTargetY - currentScrollY) * 0.08;
  scrollPercent = currentScrollY / (document.documentElement.scrollHeight - window.innerHeight);

  // 1. Move camera based on scrolling down the cosmic grid
  camera.position.y = -scrollPercent * 25;
  camera.position.x = mouse.x * 0.5; // Subtle camera horizontal parallax
  camera.rotation.y = scrollPercent * Math.PI * 0.25;

  // 2. Crystal morphing geometry animation
  if (crystal) {
    crystal.rotation.x += 0.005;
    crystal.rotation.y += 0.008;

    // Dynamic scale wave (crystal breathes)
    const time = Date.now() * 0.001;
    const scale = 1.0 + Math.sin(time * 2.0) * 0.06;
    crystal.scale.set(scale, scale, scale);
  }

  if (outerCrystal) {
    outerCrystal.rotation.x -= 0.003;
    outerCrystal.rotation.y -= 0.004;
  }

  // 3. Stardust drifting
  if (starField) {
    starField.rotation.y += 0.0006;
    starField.rotation.x += 0.0002;
  }

  // 4. Skills constellation subtle float & nodes hover test
  if (skillGroup) {
    const time = Date.now() * 0.001;
    skillGroup.rotation.y = time * 0.15;
    
    // Float nodes up/down
    skillGroup.children.forEach((child, index) => {
      if (child.type === 'Mesh') {
        child.position.y += Math.sin(time * 1.5 + index) * 0.001;
      }
    });

    // Raycast hover test
    raycaster.setFromCamera(mouse, camera);
    const intersects = raycaster.intersectObjects(skillGroup.children);
    
    // Reset all nodes
    skillGroup.children.forEach(child => {
      if (child.type === 'Mesh') {
        child.material.emissiveIntensity = 0.8;
      }
    });

    // Highlight hovered node
    if (intersects.length > 0) {
      const hoveredNode = intersects[0].object;
      if (hoveredNode.type === 'Mesh') {
        hoveredNode.material.emissiveIntensity = 2.0;
        // Subtle glow beacon blip on hover entrance
        if (!hoveredNode.dataset) hoveredNode.dataset = {};
        if (!hoveredNode.dataset.hovered && isAudioPlaying) {
          hoveredNode.dataset.hovered = 'true';
          playBlip(900, 0.06);
        }
      }
    } else {
      // Clear hover states
      skillGroup.children.forEach(child => {
        if (child.type === 'Mesh' && child.dataset) {
          child.dataset.hovered = '';
        }
      });
    }
  }

  renderer.render(scene, camera);
}
