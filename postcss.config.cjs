const shadowRemToPx = () => ({
  postcssPlugin: 'shadow-rem-to-px',
  Once(root) {
    const file = root.source && root.source.input && root.source.input.file;
    if (!file || !file.endsWith('shadow.css')) return;
    const basePx = 17;
    root.walkDecls((decl) => {
      if (decl.value && decl.value.includes('rem')) {
        decl.value = decl.value.replace(/(-?\d*\.?\d+)rem/g, (_, num) => {
          const px = Math.round(parseFloat(num) * basePx * 100) / 100;
          return `${px}px`;
        });
      }
    });
  },
});
shadowRemToPx.postcss = true;

module.exports = {
  plugins: [
    require('tailwindcss'),
    require('autoprefixer'),
    shadowRemToPx(),
  ],
};
