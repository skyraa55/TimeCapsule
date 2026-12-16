/** Design tokens from the TimeCapsule brief. */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#F8F7F3',
        surface: '#FFFFFF',
        ink: '#20243A',
        muted: '#6B7086',
        accent: { DEFAULT: '#8174D9', soft: '#EFEDFB', dark: '#6A5DC4' },
        success: { DEFAULT: '#3E9B72', soft: '#E6F4EC' },
        warning: { DEFAULT: '#C98A1B', soft: '#FBF1DC' },
        danger: { DEFAULT: '#D2504B', soft: '#FBE8E7' },
        line: '#E8E6DF',
      },
      fontFamily: { sans: ['Manrope', 'Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'] },
      borderRadius: { card: '14px' },
      boxShadow: { card: '0 1px 2px rgba(32,36,58,0.04), 0 4px 12px rgba(32,36,58,0.04)' },
    },
  },
  plugins: [],
};
