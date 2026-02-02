import * as THREE from 'three';

export class FluidSimulation {
  constructor({ scene, boxSize = 3, maxParticles = 800 }) {
    this.scene = scene;
    this.boxSize = boxSize;
    this.half = boxSize / 2;
    this.maxParticles = maxParticles;

    this.gravity = new THREE.Vector3(0, -4.8, 0);
    this.particles = [];

    this._initGeometry();
  }

  _initGeometry() {
    const radius = 0.04;
    this.particleRadius = radius;

    const geometry = new THREE.SphereGeometry(radius, 12, 12);
    const material = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.45,
      metalness: 0.1
    });

    this.instancedMesh = new THREE.InstancedMesh(
      geometry,
      material,
      this.maxParticles
    );
    this.instancedMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.instancedMesh.castShadow = false;
    this.instancedMesh.receiveShadow = false;

    this.scene.add(this.instancedMesh);
  }

  spawnBurst(materialConfig) {
    const count = 90;
    const remaining = this.maxParticles - this.particles.length;
    if (remaining <= 0) return;

    const spawnCount = Math.min(count, remaining);

    for (let i = 0; i < spawnCount; i++) {
      const jitter = 0.08;
      const pos = new THREE.Vector3(
        (Math.random() - 0.5) * jitter,
        this.half * 0.6 + (Math.random() - 0.5) * jitter,
        (Math.random() - 0.5) * jitter
      );

      const vel = new THREE.Vector3(
        (Math.random() - 0.5) * 0.8,
        (Math.random() - 0.5) * 0.2,
        (Math.random() - 0.5) * 0.8
      );

      this.particles.push({
        position: pos,
        velocity: vel,
        material: { ...materialConfig }
      });
    }

    // Update color gradient for dominant material
    this._updateMeshMaterial();
  }

  _updateMeshMaterial() {
    if (this.particles.length === 0) return;

    // Choose last spawned particle color as dominant
    const last = this.particles[this.particles.length - 1].material;
    const baseColor = new THREE.Color(last.color);
    const edgeColor = new THREE.Color(last.highlight);

    const mat = this.instancedMesh.material;
    mat.color.copy(baseColor);
    mat.emissive.copy(edgeColor).multiplyScalar(0.2);
  }

  step(dt) {
    if (this.particles.length === 0) return;

    const radius = this.particleRadius;
    const radius2 = radius * radius * 3.2;
    const stiffness = 14.0;
    const damping = 0.85;

    // Apply forces
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      const m = p.material;

      // Gravity with density factor
      p.velocity.addScaledVector(this.gravity, dt * m.density);

      // Drag
      p.velocity.multiplyScalar(1 - m.drag * dt * 2.5);
    }

    // Simple pairwise repulsion to mimic pressure
    const n = this.particles.length;
    for (let i = 0; i < n; i++) {
      const pi = this.particles[i];
      for (let j = i + 1; j < n; j++) {
        const pj = this.particles[j];

        const dx = pj.position.x - pi.position.x;
        const dy = pj.position.y - pi.position.y;
        const dz = pj.position.z - pi.position.z;
        const dist2 = dx * dx + dy * dy + dz * dz;

        if (dist2 > radius2 || dist2 === 0) continue;

        const dist = Math.sqrt(dist2);
        const overlap = radius * 1.4 - dist;
        if (overlap <= 0) continue;

        const nx = dx / dist;
        const ny = dy / dist;
        const nz = dz / dist;

        const strength = overlap * stiffness * dt;
        const invMassI = 1 / pi.material.density;
        const invMassJ = 1 / pj.material.density;
        const totalInv = invMassI + invMassJ;

        const moveI = strength * invMassI / totalInv;
        const moveJ = strength * invMassJ / totalInv;

        pi.position.x -= nx * moveI;
        pi.position.y -= ny * moveI;
        pi.position.z -= nz * moveI;

        pj.position.x += nx * moveJ;
        pj.position.y += ny * moveJ;
        pj.position.z += nz * moveJ;
      }
    }

    // Integrate & boundaries
    for (let i = 0; i < n; i++) {
      const p = this.particles[i];

      p.position.addScaledVector(p.velocity, dt);

      // Bounds collision
      const b = this.half - radius * 0.6;
      if (p.position.x < -b) {
        p.position.x = -b;
        p.velocity.x *= -damping;
      } else if (p.position.x > b) {
        p.position.x = b;
        p.velocity.x *= -damping;
      }

      if (p.position.y < -b) {
        p.position.y = -b;
        p.velocity.y *= -damping;
      } else if (p.position.y > b) {
        p.position.y = b;
        p.velocity.y *= -damping * 0.6;
      }

      if (p.position.z < -b) {
        p.position.z = -b;
        p.velocity.z *= -damping;
      } else if (p.position.z > b) {
        p.position.z = b;
        p.velocity.z *= -damping;
      }

      // Extra damping based on viscosity
      p.velocity.multiplyScalar(1 - p.material.viscosity * dt * 4.0);
    }

    this._updateInstances();
  }

  _updateInstances() {
    const dummy = new THREE.Object3D();
    const count = this.particles.length;

    for (let i = 0; i < count; i++) {
      const p = this.particles[i];
      dummy.position.copy(p.position);
      dummy.scale.setScalar(p.material.size);
      dummy.updateMatrix();
      this.instancedMesh.setMatrixAt(i, dummy.matrix);
    }

    this.instancedMesh.count = count;
    this.instancedMesh.instanceMatrix.needsUpdate = true;
  }
}