const sdkPath = ['/nx', 'utils', 'sdk.js'].join('');
const { default: DA_SDK } = await import(new URL(sdkPath, 'https://da.live/nx/utils/sdk.js').href);

const BRAND_PALETTE = [
  { name: 'Pure White', hex: '#ffffff' },
  { name: 'Slate Text', hex: '#cbd5e1' },
  { name: 'Cyan Accent', hex: '#3ab4ff' },
  { name: 'Sky 300', hex: '#7dd3fc' },
  { name: 'Violet 300', hex: '#c4b5fd' },
  { name: 'Rose Accent', hex: '#f43f5e' },
  { name: 'Pure Black', hex: '#000000' },
  { name: 'Deep Navy', hex: '#0a111d' },
  { name: 'Midnight Blue', hex: '#0e121b' },
  { name: 'Card Dark', hex: '#111827' },
  { name: 'Muted Gray', hex: '#374151' },
  { name: 'Purple Accent', hex: '#7c3aed' },
];

function hsvToHex(h, s, v) {
  const c = v * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - c;
  let r = 0;
  let g = 0;
  let b = 0;
  if (h < 60) { r = c; g = x; }
  else if (h < 120) { r = x; g = c; }
  else if (h < 180) { g = c; b = x; }
  else if (h < 240) { g = x; b = c; }
  else if (h < 300) { r = x; b = c; }
  else { r = c; b = x; }
  const toHex = (n) => Math.round((n + m) * 255).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function hexToLuminance(hex) {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.replace(/(.)/g, '$1$1') : clean;
  const num = parseInt(full, 16);
  const channels = [(num >> 16) & 255, (num >> 8) & 255, num & 255].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function getContrastRatio(hex1, hex2) {
  const l1 = hexToLuminance(hex1);
  const l2 = hexToLuminance(hex2);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

function formatRating(ratio) {
  if (ratio >= 7) return { label: `${ratio.toFixed(1)}:1 AAA (Pass)`, cls: 'pass' };
  if (ratio >= 4.5) return { label: `${ratio.toFixed(1)}:1 AA (Pass)`, cls: 'pass' };
  if (ratio >= 3) return { label: `${ratio.toFixed(1)}:1 Large Only`, cls: 'large' };
  return { label: `${ratio.toFixed(1)}:1 Fail`, cls: 'fail' };
}

(async function init() {
  const grid = document.getElementById('swatches');
  const fgInput = document.getElementById('fg-hex');
  const bgInput = document.getElementById('bg-hex');
  const fgPreview = document.getElementById('fg-preview');
  const bgPreview = document.getElementById('bg-preview');
  const banner = document.getElementById('preview-banner');
  const readout = document.getElementById('wcag-readout');
  const targetFgBtn = document.getElementById('target-fg');
  const targetBgBtn = document.getElementById('target-bg');
  const canvas = document.getElementById('sb-canvas');
  const hueSlider = document.getElementById('hue-slider');
  const ctx = canvas.getContext('2d');

  let activeTarget = 'fg';
  let currentHue = 203;
  let currentSat = 0.77;
  let currentVal = 1.0;

  const drawSpectrum = () => {
    const w = canvas.width;
    const h = canvas.height;
    ctx.fillStyle = `hsl(${currentHue}, 100%, 50%)`;
    ctx.fillRect(0, 0, w, h);

    const whiteGrad = ctx.createLinearGradient(0, 0, w, 0);
    whiteGrad.addColorStop(0, '#fff');
    whiteGrad.addColorStop(1, 'transparent');
    ctx.fillStyle = whiteGrad;
    ctx.fillRect(0, 0, w, h);

    const blackGrad = ctx.createLinearGradient(0, 0, 0, h);
    blackGrad.addColorStop(0, 'transparent');
    blackGrad.addColorStop(1, '#000');
    ctx.fillStyle = blackGrad;
    ctx.fillRect(0, 0, w, h);
  };

  const updateContrast = () => {
    const fg = fgInput.value.trim();
    const bg = bgInput.value.trim();
    if (!/^#[0-9a-fA-F]{6}$/.test(fg) || !/^#[0-9a-fA-F]{6}$/.test(bg)) return;

    fgPreview.style.background = fg;
    bgPreview.style.background = bg;
    banner.style.color = fg;
    banner.style.background = bg;

    const rating = formatRating(getContrastRatio(fg, bg));
    readout.innerHTML = `
      <span>Contrast Result:</span>
      <span class="badge ${rating.cls}">${rating.label}</span>
    `;
  };

  const applyHex = (hex) => {
    if (activeTarget === 'fg') fgInput.value = hex;
    else bgInput.value = hex;
    updateContrast();
  };

  const pickFromCanvas = (e) => {
    const rect = canvas.getBoundingClientRect();
    currentSat = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    currentVal = Math.max(0, Math.min(1, 1 - (e.clientY - rect.top) / rect.height));
    applyHex(hsvToHex(currentHue, currentSat, currentVal));
  };

  let dragging = false;
  canvas.addEventListener('mousedown', (e) => { dragging = true; pickFromCanvas(e); });
  window.addEventListener('mousemove', (e) => { if (dragging) pickFromCanvas(e); });
  window.addEventListener('mouseup', () => { dragging = false; });

  hueSlider.addEventListener('input', () => {
    currentHue = Number(hueSlider.value);
    drawSpectrum();
    applyHex(hsvToHex(currentHue, currentSat, currentVal));
  });

  targetFgBtn.addEventListener('click', () => {
    activeTarget = 'fg';
    targetFgBtn.classList.add('active');
    targetBgBtn.classList.remove('active');
  });

  targetBgBtn.addEventListener('click', () => {
    activeTarget = 'bg';
    targetBgBtn.classList.add('active');
    targetFgBtn.classList.remove('active');
  });

  BRAND_PALETTE.forEach(({ name, hex }) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'swatch-btn';
    btn.innerHTML = `
      <span class="swatch-dot" style="background:${hex}"></span>
      <span class="swatch-info">
        <span class="swatch-name">${name}</span>
        <span class="swatch-hex">${hex}</span>
      </span>
    `;
    btn.addEventListener('click', () => applyHex(hex));
    grid.append(btn);
  });

  [fgInput, bgInput].forEach((input) => {
    input.addEventListener('input', () => {
      let val = input.value.trim();
      if (val && !val.startsWith('#')) {
        val = `#${val}`;
        input.value = val;
      }
      updateContrast();
    });
  });

  drawSpectrum();
  updateContrast();

  const { actions } = await DA_SDK;
  document.getElementById('insert-fg').addEventListener('click', () => actions.sendText(fgInput.value.trim()));
  document.getElementById('insert-bg').addEventListener('click', () => actions.sendText(bgInput.value.trim()));
}());
