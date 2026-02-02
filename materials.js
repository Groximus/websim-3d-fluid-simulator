export const MATERIALS = {
  water: {
    id: 'water',
    label: 'Water',
    color: '#4fa9ff',
    highlight: '#a9e5ff',
    density: 1.0,
    drag: 0.6,
    viscosity: 0.45,
    size: 1.0
  },
  lava: {
    id: 'lava',
    label: 'Lava',
    color: '#ff5b1f',
    highlight: '#ffd16a',
    density: 1.4,
    drag: 0.4,
    viscosity: 1.1,
    size: 1.1
  },
  smoke: {
    id: 'smoke',
    label: 'Smoke',
    color: '#f5f5f5',
    highlight: '#ffffff',
    density: 0.3,
    drag: 0.9,
    viscosity: 0.2,
    size: 0.9
  }
};

export function createMaterialConfig(base) {
  return {
    color: base.color,
    highlight: base.highlight,
    density: base.density,
    drag: base.drag,
    viscosity: base.viscosity,
    size: base.size
  };
}