import DA_SDK from 'https://da.live';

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
  if (ratio >= 3) return { label: `${ratio.toFixed(1)}:1 Large Text Only`, cls: 'large' };
  return { label: `${ratio.toFixed(1)}:1 Fail`, cls: 'fail' };
}

function hsvToHex(h, s, v) {
  const c = v * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - c;
  let [r, g, b] =;

  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else[r, g, b] = [c, 0, x];

  const toHex = (n) => Math.round((n + m) * 255).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function hexToHsv(hex) {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  const r = ((num >> 16) & 255) / 255;
  const g = ((num >> 8) & 255) / 255;
  const b = (num & 255) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;

  if (d !== 0) {
    if (max === r) h = 60 * (((g - b) / d) % 6);
    else if (max === g) h = 60 * ((b - r) / d + 2);
    else h = 60 * ((r - g) / d + 4);
  }
  if (h < 0) h += 360;

  const s = max === 0 ? 0 : d / max;
  return { h: Math.round(h), s, v: max };
}

(async function init() {
  const { actions } = await DA_SDK;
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
  const ctx = canvas?.getContext('2d');

  let activeTarget = 'fg';
  let currentHsv = hexToHsv(fgInput.value.trim() || '#3ab4ff');
  let isDragging = false;

  const drawCanvas = () => {
    if (!canvas || !ctx) return;
    const { width, height } = canvas;

    // Base hue fill
    ctx.fillStyle = `hsl(${currentHsv.h}, 100%, 50%)`;
    ctx.fillRect(0, 0, width, height);

    // White horizontal gradient (saturation)
    const whiteGrad = ctx.createLinearGradient(0, 0, width, 0);
    whiteGrad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    whiteGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = whiteGrad;
    ctx.fillRect(0, 0, width, height);

    // Black vertical gradient (brightness)
    const blackGrad = ctx.createLinearGradient(0, 0, 0, height);
    blackGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
    blackGrad.addColorStop(1, 'rgba(0, 0, 0, 1)');
    ctx.fillStyle = blackGrad;
    ctx.fillRect(0, 0, width, height);

    // Picker reticle
    const x = currentHsv.s * width;
    const y = (1 - currentHsv.v) * height;
    ctx.beginPath();
    ctx.arc(x, y, 6, 0, Math.PI * 2);
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, 7, 0, Math.PI * 2);
    ctx.lineWidth = 1;
    ctx.strokeStyle = '#000000';
    ctx.stroke();
  };

  const syncPickerToHex = (hex) => {
    if (!/^#[0-9a-fA-F]{6}$/.test(hex)) return;
    currentHsv = hexToHsv(hex);
    if (hueSlider) hueSlider.value = currentHsv.h;
    drawCanvas();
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
      <span>Contrast Ratio:</span>
      <span class="badge ${rating.cls}">${rating.label}</span>
    `;
  };

  const setColor = (hex, syncVisuals = true) => {
    if (activeTarget === 'fg') {
      fgInput.value = hex;
    } else {
      bgInput.value = hex;
    }
    if (syncVisuals) syncPickerToHex(hex);
    updateContrast();
  };

  const pickFromCanvas = (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = Math.max(0, Math.min(e.clientX - rect.left, rect.width));
    const y = Math.max(0, Math.min(e.clientY - rect.top, rect.height));
    currentHsv.s = x / rect.width;
    currentHsv.v = 1 - y / rect.height;
    drawCanvas();
    setColor(hsvToHex(currentHsv.h, currentHsv.s, currentHsv.v), false);
  };

  if (canvas) {
    canvas.width = canvas.offsetWidth || 260;
    canvas.height = canvas.offsetHeight || 90;

    canvas.addEventListener('pointerdown', (e) => {
      isDragging = true;
      canvas.setPointerCapture(e.pointerId);
      pickFromCanvas(e);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (isDragging) pickFromCanvas(e);
    });
    canvas.addEventListener('pointerup', () => {
      isDragging = false;
    });
  }

  if (hueSlider) {
    hueSlider.addEventListener('input', () => {
      currentHsv.h = Number(hueSlider.value);
      drawCanvas();
      setColor(hsvToHex(currentHsv.h, currentHsv.s, currentHsv.v), false);
    });
  }

  targetFgBtn.addEventListener('click', () => {
    activeTarget = 'fg';
    targetFgBtn.classList.add('active');
    targetBgBtn.classList.remove('active');
    syncPickerToHex(fgInput.value.trim());
  });

  targetBgBtn.addEventListener('click', () => {
    activeTarget = 'bg';
    targetBgBtn.classList.add('active');
    targetFgBtn.classList.remove('active');
    syncPickerToHex(bgInput.value.trim());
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
    btn.addEventListener('click', () => setColor(hex, true));
    grid.append(btn);
  });

  [fgInput, bgInput].forEach((input) => {
    input.addEventListener('input', () => {
      let val = input.value.trim();
      if (val && !val.startsWith('#')) {
        val = `#${val}`;
        input.value = val;
      }
      if ((input === fgInput && activeTarget === 'fg') || (input === bgInput && activeTarget === 'bg')) {
        syncPickerToHex(val);
      }
      updateContrast();
    });
  });

  document.getElementById('insert-fg').addEventListener('click', () => {
    actions.sendText(fgInput.value.trim());
  });

  document.getElementById('insert-bg').addEventListener('click', () => {
    actions.sendText(bgInput.value.trim());
  });

  syncPickerToHex(fgInput.value.trim());
  updateContrast();
}());
