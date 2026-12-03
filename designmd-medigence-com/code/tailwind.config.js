// Tailwind CSS v3 config measured by DesignMD from https://medigence.com/ on 2026-11-18.
/** @type {import('tailwindcss').Config} */
module.exports = {
  theme: {
    // measured breakpoints replace the defaults
    screens: {
      'sm': '414px',
      'md': '540px',
      'lg': '576px',
      'xl': '640px',
      '2xl': '736px',
    },
    extend: {
      colors: {
        'bg-canvas': '#ffffff', // Canvas
        'text-primary': '#212529', // Primary Text
        'text-secondary': '#6c757d', // Secondary Text
        'text-muted': '#7b859c', // Muted Text
        'accent': '#2f7b62', // Brand Accent
        'bg-surface': '#f0fdfa', // Surface
        'border': '#dee2e6', // Border
        'border-strong': '#0000002d', // Border Strong
        'gray-deep': '#000000', // Gray Near-black
        'gray-light': '#f8f9fa', // Gray Light
        'gray-dark': '#363e49', // Gray Dark
        'blue-dark': '#0d6efd', // Blue Dark
        'gray-dark-2': '#374151', // Gray Dark 2
      },
      fontFamily: {
        display: ['DM Sans', 'sans-serif'],
        body: ['DM Sans', 'sans-serif'],
      },
      fontSize: {
        'display': ['56px', { lineHeight: '1.2', fontWeight: '900' }],
        'heading-xl': ['45px', { lineHeight: '1.19', fontWeight: '700' }],
        'heading-lg': ['39px', { lineHeight: '1.2', fontWeight: '700' }],
        'heading': ['32px', { lineHeight: '1.2', fontWeight: '700' }],
        'heading-sm': ['28px', { lineHeight: '1.21', fontWeight: '700' }],
        'subheading': ['24px', { lineHeight: '1.49', fontWeight: '700' }],
        'subheading-2': ['20px', { lineHeight: '1.2', fontWeight: '700' }],
        'subheading-3': ['16px', { lineHeight: '1.5', fontWeight: '400' }],
        'body': ['14px', { lineHeight: '1.5', fontWeight: '400' }],
        'small': ['12px', { lineHeight: '1.5', fontWeight: '400' }],
      },
      borderRadius: {
        'xs': '4px', // input
        'sm': '6px', // button, input
        'md': '8px', // button, tag
        'lg': '10px', // button
        'xl': '16px', // card, image
        '2xl': '32px', // card
        full: '9999px',
      },
      boxShadow: {
        'sm': 'rgba(0, 0, 0, 0.075) 0px 2px 4px 0px',
        'md': 'rgba(255, 255, 255, 0.15) 0px 1px 0px 0px inset, rgba(0, 0, 0, 0.075) 0px 1px 1px 0px',
        'lg': 'rgba(0, 0, 0, 0.15) 0px 8px 16px 0px',
        'xl': 'rgba(0, 0, 0, 0.075) 0px 1px 2px 0px inset',
        '2xl': 'rgba(0, 0, 0, 0.08) 0px 8px 32px 0px, rgba(0, 0, 0, 0.04) 0px 2px 8px 0px, rgba(255, 255, 255, 0.6) 0px 1px 1p',
      },
      maxWidth: { container: '1140px' },
      transitionDuration: {
        'instant': '100ms',
        'fast': '200ms',
        'base': '300ms',
        'moderate': '420ms',
        'slow': '2800ms',
      },
      transitionTimingFunction: {
        'custom-1': 'ease-in-out',
        'custom-2': 'ease',
        'custom-3': 'linear',
        'in-out-standard': 'cubic-bezier(0.40, 0.00, 0.20, 1.00)',
      },
    },
  },
};
