const BRAND_PALETTE = [
  { name: 'Cyan Accent', hex: '#3ab4ff' },
  { name: 'Deep Navy', hex: '#0a111d' },
  { name: 'Midnight Blue', hex: '#0e121b' },
  { name: 'Card Dark', hex: '#111827' },
  { name: 'Purple Accent', hex: '#7c3aed' },
  { name: 'Rose Accent', hex: '#f43f5e' },
  { name: 'Slate Text', hex: '#cbd5e1' },
  { name: 'Muted Gray', hex: '#374151' },
  { name: 'Pure White', hex: '#ffffff' },
  { name: 'Pure Black', hex: '#000000' },
];

const grid = document.getElementById('swatches');
let sdkActions = null;

const insertHex = async (hex) => {
  if (sdkActions?.sendText) {
    sdkActions.sendText(hex);
    sdkActions.closeLibrary?.();
  } else {
    await navigator.clipboard?.writeText(hex);
  }
};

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
  btn.addEventListener('click', () => insertHex(hex));
  grid.append(btn);
});

document.getElementById('insert-custom').addEventListener('click', () => {
  const picker = document.getElementById('custom-color');
  insertHex(picker.value);
});

try {
  const sdkUrl = ['https://da.live/nx/utils/sdk.js', 'nx', 'utils', 'sdk.js'].join('/');
  const { default: DA_SDK } = await import(sdkUrl);
  const { actions } = await DA_SDK;
  sdkActions = actions;
} catch (err) {
  console.error('DA_SDK failed to load:', err);
}
