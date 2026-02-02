import nipplejs from 'nipplejs';

export function setupKeyboardControls(target) {
  const state = {
    forward: 0,
    right: 0
  };

  function onKey(e, down) {
    switch (e.code) {
      case 'KeyW':
      case 'ArrowUp':
        state.forward = down ? 1 : (state.forward === 1 ? 0 : state.forward);
        break;
      case 'KeyS':
      case 'ArrowDown':
        state.forward = down ? -1 : (state.forward === -1 ? 0 : state.forward);
        break;
      case 'KeyA':
      case 'ArrowLeft':
        state.right = down ? -1 : (state.right === -1 ? 0 : state.right);
        break;
      case 'KeyD':
      case 'ArrowRight':
        state.right = down ? 1 : (state.right === 1 ? 0 : state.right);
        break;
      default:
        return;
    }
    e.preventDefault();
  }

  target.addEventListener('keydown', (e) => onKey(e, true));
  target.addEventListener('keyup', (e) => onKey(e, false));

  return state;
}

export function setupMobileJoystick(container) {
  const state = { forward: 0, right: 0 };

  if (!container) return state;

  const manager = nipplejs.create({
    zone: container,
    mode: 'static',
    position: { left: '50%', top: '50%' },
    color: 'white',
    size: 90,
    restOpacity: 0.2
  });

  manager.on('move', (evt, data) => {
    const rad = data.angle.radian;
    const dist = Math.min(data.distance / 40, 1);
    const x = Math.cos(rad) * dist;
    const y = Math.sin(rad) * dist;

    state.forward = y;      // up is negative angle, but we keep natural
    state.right = x;
  });

  manager.on('end', () => {
    state.forward = 0;
    state.right = 0;
  });

  return state;
}

export function updateCameraFromControls(camera, orbitControls, keyboard, joystick, dt) {
  const moveSpeed = 1.9;
  const totalForward = (keyboard.forward || 0) + (joystick.forward || 0);
  const totalRight = (keyboard.right || 0) + (joystick.right || 0);

  if (totalForward === 0 && totalRight === 0) return;

  const dir = new THREE.Vector3();
  orbitControls.object.getWorldDirection(dir);

  const forward = dir.clone();
  forward.y = 0;
  forward.normalize();

  const right = new THREE.Vector3().crossVectors(forward, orbitControls.object.up).negate();

  const move = new THREE.Vector3();
  move.addScaledVector(forward, totalForward * moveSpeed * dt);
  move.addScaledVector(right, totalRight * moveSpeed * dt);

  camera.position.add(move);
  orbitControls.target.add(move);
}