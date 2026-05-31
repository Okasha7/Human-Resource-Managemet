
module.exports = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        'dark-bg': '#121B32',
        'dark-card': '#1C2540',
        'dark-border': '#2D3748',
        'dark-text': '#E2E8F0',
        'primary-blue': '#4A90E2',
        'accent-yellow': '#F5B041',
        'status-paid': '#2C6F5A',
        'status-pending': '#7D4F50',
      },
    },
  },
  plugins: [],
};