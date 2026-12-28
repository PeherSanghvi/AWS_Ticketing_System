export default {
  content: ['./index.html', './src/**/*.{vue,js}'],
  theme: { extend: {
    colors: { primary: '#0866F5', primaryDark: '#0653C9', appbg: '#F5F7FA' },
    fontFamily: { sans: ['Inter', 'system-ui', 'sans-serif'] },
    boxShadow: { card: '0 1px 3px rgba(16,24,40,.08), 0 1px 2px rgba(16,24,40,.04)' }
  } },
  plugins: []
};
