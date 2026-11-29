import { ref, onUnmounted } from 'vue';

/**
 * Pure ES2024 Second-Order Hooke's Law Damped Harmonic Oscillator ODE Solver:
 * x'' = -k * (x - x_target) - c * x'
 */
export function useSpringPhysics(initial = 1.0, options = {}) {
  const stiffness = options.stiffness ?? 210;
  const damping = options.damping ?? 19;
  const mass = options.mass ?? 1.0;

  const value = ref(initial);
  let target = initial;
  let velocity = 0;
  let rafId = null;
  let lastTime = performance.now();

  function step(now) {
    const dt = Math.min((now - lastTime) / 1000, 0.032);
    lastTime = now;

    const displacement = value.value - target;
    const force = -stiffness * displacement - damping * velocity;
    const accel = force / mass;

    velocity += accel * dt;
    value.value += velocity * dt;

    if (Math.abs(displacement) < 0.0005 && Math.abs(velocity) < 0.0005) {
      value.value = target;
      velocity = 0;
      rafId = null;
      return;
    }
    rafId = requestAnimationFrame(step);
  }

  function setTarget(nextTarget) {
    target = nextTarget;
    if (!rafId) {
      lastTime = performance.now();
      rafId = requestAnimationFrame(step);
    }
  }

  onUnmounted(() => {
    if (rafId) cancelAnimationFrame(rafId);
  });

  return { value, setTarget };
}
