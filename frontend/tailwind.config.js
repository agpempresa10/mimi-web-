/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{html,ts}'],
  theme: {
    extend: {
      colors: {
        'paper': '#fdf7f5',        // fondo (blanco rosado)
        'stone': '#f6e6e6',        // fondo alterno (rosa empolvado)
        'blush': '#ecc8d2',        // cabecera rosa
        'wine': '#7a2333',         // franja 'quedan pocas'
        'ink': '#3a2a2e',          // texto
        'ink-soft': '#7a6468',
        'pine': '#c02050',         // acento principal: rosa frambuesa del logo (contraste AA con blanco)
        'pine-dark': '#9c1a44',
        'clay': '#b3261e',         // errores y precios rebajados
        'sage': '#8f9c7f',         // verde suave (flores)
      },
      fontFamily: {
        'display': ['"Cormorant Garamond"', 'Georgia', 'serif'],
        'hero': ['"Bodoni Moda"', 'Georgia', 'serif'],
        'script': ['"Dancing Script"', 'cursive'],
        'sans': ['Jost', 'sans-serif'],
      },
    },
  },
  plugins: [require('@tailwindcss/forms')],
}
