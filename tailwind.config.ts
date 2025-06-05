
import type { Config } from "tailwindcss";

export default {
	darkMode: ["class"],
	content: [
		"./pages/**/*.{ts,tsx}",
		"./components/**/*.{ts,tsx}",
		"./app/**/*.{ts,tsx}",
		"./src/**/*.{ts,tsx}",
	],
	prefix: "",
	theme: {
		container: {
			center: true,
			padding: '2rem',
			screens: {
				'2xl': '1400px'
			}
		},
		extend: {
			colors: {
				border: 'hsl(var(--border))',
				input: 'hsl(var(--input))',
				ring: 'hsl(var(--ring))',
				background: 'hsl(var(--background))',
				foreground: 'hsl(var(--foreground))',
				primary: {
					DEFAULT: 'hsl(var(--primary))',
					foreground: 'hsl(var(--primary-foreground))'
				},
				secondary: {
					DEFAULT: 'hsl(var(--secondary))',
					foreground: 'hsl(var(--secondary-foreground))'
				},
				destructive: {
					DEFAULT: 'hsl(var(--destructive))',
					foreground: 'hsl(var(--destructive-foreground))'
				},
				muted: {
					DEFAULT: 'hsl(var(--muted))',
					foreground: 'hsl(var(--muted-foreground))'
				},
				accent: {
					DEFAULT: 'hsl(var(--accent))',
					foreground: 'hsl(var(--accent-foreground))'
				},
				popover: {
					DEFAULT: 'hsl(var(--popover))',
					foreground: 'hsl(var(--popover-foreground))'
				},
				card: {
					DEFAULT: 'hsl(var(--card))',
					foreground: 'hsl(var(--card-foreground))'
				},
				sidebar: {
					DEFAULT: 'hsl(var(--sidebar-background))',
					foreground: 'hsl(var(--sidebar-foreground))',
					primary: 'hsl(var(--sidebar-primary))',
					'primary-foreground': 'hsl(var(--sidebar-primary-foreground))',
					accent: 'hsl(var(--sidebar-accent))',
					'accent-foreground': 'hsl(var(--sidebar-accent-foreground))',
					border: 'hsl(var(--sidebar-border))',
					ring: 'hsl(var(--sidebar-ring))'
				},
				// Subtle wash colors with very light tints
				gym: {
					purple: '#a855f7',
					blue: '#3b82f6',
					teal: '#14b8a6',
					coral: '#f97316',
					yellow: '#facc15',
					// Very light wash colors
					wash: {
						purple: '#faf7ff',
						blue: '#f8faff',
						teal: '#f7fffe',
						gray: '#fafbfc'
					},
					gradient: {
						from: '#a855f7',
						via: '#3b82f6',
						to: '#14b8a6'
					}
				}
			},
			borderRadius: {
				lg: 'var(--radius)',
				md: 'calc(var(--radius) - 2px)',
				sm: 'calc(var(--radius) - 4px)'
			},
			keyframes: {
				'accordion-down': {
					from: {
						height: '0'
					},
					to: {
						height: 'var(--radix-accordion-content-height)'
					}
				},
				'accordion-up': {
					from: {
						height: 'var(--radix-accordion-content-height)'
					},
					to: {
						height: '0'
					}
				},
				'pulse-slight': {
					'0%, 100%': { opacity: '1' },
					'50%': { opacity: '0.9' }
				},
				'gradient-flow': {
					'0%, 100%': { 
						'background-position': '0% 50%'
					},
					'50%': { 
						'background-position': '100% 50%'
					}
				}
			},
			animation: {
				'accordion-down': 'accordion-down 0.2s ease-out',
				'accordion-up': 'accordion-up 0.2s ease-out',
				'pulse-slight': 'pulse-slight 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
				'gradient-flow': 'gradient-flow 3s ease infinite'
			},
			backgroundImage: {
				'gradient-primary': 'linear-gradient(135deg, #a855f7, #3b82f6, #14b8a6)',
				'gradient-secondary': 'linear-gradient(135deg, #3b82f6, #14b8a6, #10b981)',
				'gradient-accent': 'linear-gradient(135deg, #a855f7, #ec4899, #f59e0b)',
				'wash-gradient': 'linear-gradient(135deg, #faf7ff, #f8faff, #f7fffe)'
			}
		}
	},
	plugins: [require("tailwindcss-animate")],
} satisfies Config;
