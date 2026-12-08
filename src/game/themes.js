// Ambiances des 6 mondes (et du monde secret) : ciel, astres, décor, météo, éclairage, palette des tuiles, musique.
export const THEMES = {
  dawn: {
    label: 'AUBE', world: 1,
    sky: ['#0e1650', '#16206a', '#1f2e85', '#2f449e', '#4559b8', '#6273cc', '#8590dc', '#aaaee6', '#d1c8e6', '#f0d0cc', '#ffd6b0'],
    sun: { x: 0.72, y: 64, r: 16, color: '#fff1c9', glow: '255,214,160' },
    stars: 0.2, aurora: 0, layers: 'mountains',
    weather: 'snow', wind: -14, fog: 0,
    dark: 0, darkColor: '10,14,50',
    tiles: 'dawn', water: ['rgba(70,140,230,0.55)', '#9fd8ff'], music: 'w1',
  },
  storm: {
    label: 'TEMPETE', world: 2,
    sky: ['#161d2c', '#1c2436', '#232c40', '#2c364b', '#364156', '#424d62', '#4f5a6f', '#5c677c', '#6a7589', '#788396', '#8792a4'],
    sun: null, stars: 0, aurora: 0, layers: 'forest',
    weather: 'blizzard', wind: -120, fog: 0.6,
    dark: 0.12, darkColor: '16,22,36',
    tiles: 'storm', water: ['rgba(60,100,140,0.6)', '#a8c4dc'], music: 'w2',
  },
  glacier: {
    label: 'PLEIN JOUR', world: 3,
    sky: ['#1a6fd0', '#237cda', '#2f89e2', '#3e97e9', '#50a5ee', '#64b3f2', '#7bc1f5', '#93cef8', '#acdbfa', '#c6e8fc', '#e0f4fe'],
    sun: { x: 0.2, y: 42, r: 14, color: '#ffffff', glow: '255,255,240' },
    stars: 0, aurora: 0, layers: 'glacier',
    weather: 'sparkle', wind: -8, fog: 0,
    dark: 0, darkColor: '6,20,50',
    tiles: 'glacier', water: ['rgba(40,150,220,0.55)', '#c8f6ff'], music: 'w3',
  },
  night: {
    label: 'NUIT ETOILEE', world: 4,
    sky: ['#03040d', '#060818', '#0a0d24', '#0e1230', '#13173c', '#191c48', '#1f2154', '#272660', '#30296a', '#3a2c70', '#452e74'],
    moon: { x: 0.8, y: 46, r: 12 },
    sun: null, stars: 1, aurora: 1, layers: 'village',
    weather: 'snowLight', wind: -10, fog: 0,
    dark: 0.32, darkColor: '6,6,26',
    tiles: 'night', water: ['rgba(90,60,200,0.5)', '#ff9df0'], music: 'w4',
  },
  city: {
    label: 'VILLE', world: 5,
    sky: ['#1a1440', '#261a55', '#352068', '#4a2878', '#643080', '#7e3a84', '#9a4a84', '#b85e80', '#d4787a', '#ea9476', '#f8b47a'],
    sun: { x: 0.18, y: 70, r: 18, color: '#ffd8a8', glow: '255,170,120' },
    stars: 0.15, aurora: 0, layers: 'city',
    weather: 'snowLight', wind: -6, fog: 0,
    dark: 0.08, darkColor: '20,10,40',
    tiles: 'city', water: ['rgba(60,90,160,0.6)', '#a8c8ff'], music: 'w4',
  },
  site: {
    label: 'CHANTIER', world: 6,
    sky: ['#2a3a6a', '#34497a', '#40588a', '#50689a', '#6478a6', '#7c88ae', '#9898b2', '#b6a8ae', '#d0b4a6', '#e6c09a', '#f4cc8e'],
    sun: { x: 0.8, y: 50, r: 15, color: '#fff0c0', glow: '255,220,150' },
    stars: 0, aurora: 0, layers: 'site',
    weather: 'snowLight', wind: -10, fog: 0,
    dark: 0, darkColor: '20,20,40',
    tiles: 'site', water: ['rgba(110,90,60,0.65)', '#d8c8a0'], music: 'w1',
  },
  secret: {
    label: 'MONDE SECRET', world: 7,
    sky: ['#0a0418', '#140826', '#1e0c36', '#2a1046', '#361456', '#421866', '#4e1c74', '#5a2280', '#682a8a', '#763494', '#84409e'],
    moon: { x: 0.25, y: 44, r: 14 },
    sun: null, stars: 1, aurora: 0.8, layers: 'mountains',
    weather: 'sparkle', wind: -6, fog: 0,
    dark: 0.2, darkColor: '14,4,30',
    tiles: 'secret', water: ['rgba(150,60,220,0.5)', '#e0a8ff'], music: 'w3',
  },
};

/** Thèmes des pistes générées (Niveau du jour, Infini). */
export const THEME_ORDER = ['dawn', 'storm', 'glacier', 'night', 'city', 'site'];
export const getTheme = (name) => THEMES[name] || THEMES.dawn;
