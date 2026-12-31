const BRAND_PALETTE = [
  { name: 'Pure White', hex: '#ffffff', tag: 'AAA Dark' },
  { name: 'Slate Text', hex: '#cbd5e1', tag: 'AAA Dark' },
  { name: 'Cyan Accent', hex: '#3ab4ff', tag: 'AAA Dark' },
  { name: 'Sky 300', hex: '#7dd3fc', tag: 'AAA Dark' },
  { name: 'Violet 300', hex: '#c4b5fd', tag: 'AAA Dark' },
  { name: 'Rose Accent', hex: '#f43f5e', tag: 'AA Dark' },
  { name: 'Pure Black', hex: '#000000', tag: 'AAA Light' },
  { name: 'Deep Navy', hex: '#0a111d', tag: 'AAA Light' },
  { name: 'Card Dark', hex: '#111827', tag: 'AAA Light' },
  { name: 'Muted Gray', hex: '#374151', tag: 'AAA Light' },
  { name: 'Deep Cyan', hex: '#0369a1', tag: 'AA Light' },
  { name: 'Purple Accent', hex: '#7c3aed', tag: 'AA Light' },
];

const grid = document.getElementById('swatches');
const hint = document.querySelector('.hint');
let sdkActions = null;

const insertHex = async (hex) => {
  if (sdkActions?.sendText) {
    sdkActions.sendText(hex);
    sdkActions.closeLibrary();
  } else {
    await navigator.clipboard?.writeText(hex);
    if (hint) hint.textContent = `Copied ${hex} — press Cmd+V in cell`;
  }
};

BRAND_PALETTE.forEach(({ name, hex, tag }) => {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'swatch-btn';
  btn.innerHTML = `
    <span class="swatch-dot" style="background:${hex}"></span>
    <span class="swatch-info">
      <span class="swatch-name">${name}</span>
      <span class="swatch-hex">${hex} · ${tag}</span>
    </span>
  `;
  btn.addEventListener('click', () => insertHex(hex));
  grid.append(btn);
});

const insertCustom = document.getElementById('insert-custom');
if (insertCustom) {
  insertCustom.addEventListener('click', () => {
    const picker = document.getElementById('custom-color');
    if (picker) insertHex(picker.value);
  });
}

const sdkUrl = ['https://da.live', 'nx', 'utils', 'sdk.js'].join('/');
const { default: DA_SDK } = await import(sdkUrl);
const { actions } = await DA_SDK;
sdkActions = actions;
