import os
import json

os.makedirs('frontend/app', exist_ok=True)
os.makedirs('frontend/components/ui', exist_ok=True)
os.makedirs('frontend/lib', exist_ok=True)

package_json = {
  "name": "crimeverse-frontend",
  "version": "0.1.0",
  "private": True,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint"
  },
  "dependencies": {
    "next": "15.0.0",
    "react": "19.0.0",
    "react-dom": "19.0.0",
    "lucide-react": "^0.344.0",
    "framer-motion": "^11.0.0",
    "axios": "^1.6.7",
    "zod": "^3.22.4",
    "react-hook-form": "^7.51.0",
    "@hookform/resolvers": "^3.3.4",
    "@tanstack/react-query": "^5.24.1",
    "recharts": "^2.12.2",
    "reactflow": "^11.10.3",
    "leaflet": "^1.9.4",
    "react-leaflet": "^4.2.1",
    "mapbox-gl": "^3.1.2",
    "cytoscape": "^3.28.1",
    "pdfjs-dist": "^4.0.379",
    "socket.io-client": "^4.7.4",
    "clsx": "^2.1.0",
    "tailwind-merge": "^2.2.1"
  },
  "devDependencies": {
    "@types/node": "^20",
    "@types/react": "19.0.0",
    "@types/react-dom": "19.0.0",
    "@types/leaflet": "^1.9.8",
    "@types/mapbox-gl": "^2.7.21",
    "@types/cytoscape": "^3.21.0",
    "typescript": "^5",
    "tailwindcss": "^3.4.1",
    "postcss": "^8",
    "eslint": "^8",
    "eslint-config-next": "15.0.0"
  }
}
with open('frontend/package.json', 'w') as f:
    json.dump(package_json, f, indent=2)

layout_tsx = """import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Crimeverse AI',
  description: 'Advanced Investigation Workflow',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang='en' className='dark'>
      <body className={`${inter.className} min-h-screen bg-background text-foreground`}>{children}</body>
    </html>
  );
}
"""
with open('frontend/app/layout.tsx', 'w') as f:
    f.write(layout_tsx)

page_tsx = """export default function Home() {
  return (
    <main className='flex min-h-screen flex-col items-center justify-center p-24'>
      <h1 className='text-4xl font-bold mb-4'>Crimeverse AI</h1>
      <p className='text-xl text-muted-foreground'>Frontend and Backend successfully separated.</p>
    </main>
  );
}
"""
with open('frontend/app/page.tsx', 'w') as f:
    f.write(page_tsx)

globals_css = """@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  :root {
    --background: 0 0% 100%;
    --foreground: 222.2 84% 4.9%;
    --card: 0 0% 100%;
    --card-foreground: 222.2 84% 4.9%;
    --popover: 0 0% 100%;
    --popover-foreground: 222.2 84% 4.9%;
    --primary: 222.2 47.4% 11.2%;
    --primary-foreground: 210 40% 98%;
    --secondary: 210 40% 96.1%;
    --secondary-foreground: 222.2 47.4% 11.2%;
    --muted: 210 40% 96.1%;
    --muted-foreground: 215.4 16.3% 46.9%;
    --accent: 210 40% 96.1%;
    --accent-foreground: 222.2 47.4% 11.2%;
    --destructive: 0 84.2% 60.2%;
    --destructive-foreground: 210 40% 98%;
    --border: 214.3 31.8% 91.4%;
    --input: 214.3 31.8% 91.4%;
    --ring: 222.2 84% 4.9%;
    --radius: 0.5rem;
  }

  .dark {
    --background: 222.2 84% 4.9%;
    --foreground: 210 40% 98%;
    --card: 222.2 84% 4.9%;
    --card-foreground: 210 40% 98%;
    --popover: 222.2 84% 4.9%;
    --popover-foreground: 210 40% 98%;
    --primary: 210 40% 98%;
    --primary-foreground: 222.2 47.4% 11.2%;
    --secondary: 217.2 32.6% 17.5%;
    --secondary-foreground: 210 40% 98%;
    --muted: 217.2 32.6% 17.5%;
    --muted-foreground: 215 20.2% 65.1%;
    --accent: 217.2 32.6% 17.5%;
    --accent-foreground: 210 40% 98%;
    --destructive: 0 62.8% 30.6%;
    --destructive-foreground: 210 40% 98%;
    --border: 217.2 32.6% 17.5%;
    --input: 217.2 32.6% 17.5%;
    --ring: 212.7 26.8% 83.9%;
  }
}

@layer base {
  * {
    @apply border-border;
  }
  body {
    @apply bg-background text-foreground;
  }
}
"""
with open('frontend/app/globals.css', 'w') as f:
    f.write(globals_css)

tailwind = """import type { Config } from 'tailwindcss'

const config = {
  darkMode: ['class'],
  content: [
    './pages/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './app/**/*.{ts,tsx}',
    './src/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
      }
    }
  },
  plugins: [],
} satisfies Config

export default config
"""
with open('frontend/tailwind.config.ts', 'w') as f:
    f.write(tailwind)

postcss_cfg = """export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
};
"""
with open('frontend/postcss.config.mjs', 'w') as f:
    f.write(postcss_cfg)

tsconfig = {
  "compilerOptions": {
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": True,
    "skipLibCheck": True,
    "strict": True,
    "noEmit": True,
    "esModuleInterop": True,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": True,
    "isolatedModules": True,
    "jsx": "preserve",
    "incremental": True,
    "plugins": [{"name": "next"}],
    "paths": {"@/*": ["./*"]}
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules"]
}
with open('frontend/tsconfig.json', 'w') as f:
    json.dump(tsconfig, f, indent=2)

utils_ts = """import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
"""
with open('frontend/lib/utils.ts', 'w') as f:
    f.write(utils_ts)


os.makedirs('backend', exist_ok=True)
requirements = """fastapi>=0.109.0
uvicorn[standard]>=0.27.0
sqlalchemy>=2.0.25
alembic>=1.13.1
pydantic>=2.6.1
python-socketio>=5.11.1
"""
with open('backend/requirements.txt', 'w') as f:
    f.write(requirements)

main_py = """from fastapi import FastAPI

app = FastAPI(title='Crimeverse AI', version='0.1.0')

@app.get('/')
def read_root():
    return {'status': 'ok', 'message': 'Backend is running'}
"""
with open('backend/main.py', 'w') as f:
    f.write(main_py)

models_py = """from sqlalchemy import Column, Integer, String
from sqlalchemy.orm import declarative_base

Base = declarative_base()

class ExampleModel(Base):
    __tablename__ = 'examples'
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True)
"""
with open('backend/models.py', 'w') as f:
    f.write(models_py)

database_py = """from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

SQLALCHEMY_DATABASE_URL = 'sqlite:///./crimeverse.db'

engine = create_engine(
    SQLALCHEMY_DATABASE_URL, connect_args={'check_same_thread': False}
)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
"""
with open('backend/database.py', 'w') as f:
    f.write(database_py)
