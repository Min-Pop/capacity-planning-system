---
name: react-migration-flow
description: Step-by-step guide for migrating from vanilla HTML/CSS/JS to React with Vite and Tailwind CSS. Use when modernizing the frontend of the capacity planning system.
---

# React Migration Flow

## Overview

This flow guides the migration from vanilla HTML/CSS/JS to React 18 with Vite and Tailwind CSS.

```mermaid
flowchart TD
    A[Analyze Current Pages] --> B[Setup React Project]
    B --> C[Configure Tailwind]
    C --> D[Create Base Components]
    D --> E[Build Layout System]
    E --> F[Migrate Pages]
    F --> G1[Dashboard]
    F --> G2[Import]
    F --> G3[Config]
    G1 --> H[Integrate APIs]
    G2 --> H
    G3 --> H
    H --> I[Test & Optimize]
    I --> J{Pass?}
    J -->|No| K[Fix Issues]
    K --> I
    J -->|Yes| L[Deploy]
```

## Phase 1: Analysis

### 1.1 Inventory Current Pages

```markdown
| Page | Path | Components | Charts | Complexity |
|------|------|-----------|--------|------------|
| Dashboard | /views/dashboard.html | KPI cards, charts | ECharts, GridStack | High |
| Import | /views/import.html | Upload form, preview | - | Medium |
| Config | /config | Forms, tables | - | Medium |
| ... | ... | ... | ... | ... |
```

### 1.2 Identify Reusable Components

```markdown
- Card containers
- Navigation header
- Form inputs
- Data tables
- Chart containers
- Modal dialogs
- Loading states
- Error boundaries
```

### 1.3 API Inventory

Document all API calls from existing pages:

```javascript
// Current API calls from dashboard.html
const apis = {
  getStats: 'GET /api/stats/phase',
  getProjects: 'GET /api/projects',
  getViews: 'GET /api/views',
  saveView: 'POST /api/views',
  // ...
};
```

## Phase 2: Project Setup

### 2.1 Initialize React Project

```bash
# Create with Vite
cd d:\WPS-Project
npm create vite@latest client -- --template react

# Or with TypeScript
npm create vite@latest client -- --template react-ts
```

### 2.2 Install Dependencies

```bash
cd client

# Core
npm install react-router-dom
npm install axios
npm install zustand

# UI
npm install -D tailwindcss postcss autoprefixer
npm install lucide-react  # Icons
npm install clsx tailwind-merge  # Class utilities

# Charts
npm install echarts
npm install gridstack

# Forms (optional)
npm install react-hook-form
npm install zod @hookform/resolvers

# Dev tools
npm install -D @types/react @types/react-dom
npm install -D eslint-plugin-react-hooks
```

### 2.3 Configure Tailwind

```bash
npx tailwindcss init -p
```

```javascript
// tailwind.config.js
/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          bg: '#0a0e1a',
          surface: '#0d1220',
          panel: '#111827',
        },
        accent: {
          blue: '#38bdf8',
          green: '#10b981',
          red: '#ef4444',
          yellow: '#f59e0b',
        }
      }
    },
  },
  plugins: [],
}
```

```css
/* src/index.css */
@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  body {
    @apply bg-primary-bg text-slate-100 antialiased;
  }
}

@layer components {
  .card {
    @apply bg-slate-800/70 border border-slate-700/50 rounded-xl;
  }
  
  .btn-primary {
    @apply bg-gradient-to-r from-sky-500 to-cyan-600 text-white px-4 py-2 rounded-lg 
           hover:opacity-90 transition-opacity;
  }
}
```

## Phase 3: Create Base Components

### 3.1 Layout Components

```jsx
// src/components/layout/Layout.jsx
import { Outlet } from 'react-router-dom';
import { Header } from './Header';
import { Sidebar } from './Sidebar';

export function Layout() {
  return (
    <div className="min-h-screen bg-primary-bg">
      <Header />
      <div className="flex">
        <Sidebar />
        <main className="flex-1 p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
```

```jsx
// src/components/layout/Header.jsx
import { Link } from 'react-router-dom';
import { useAuthStore } from '../../stores/auth';

const navItems = [
  { path: '/', label: '看板', icon: '📊' },
  { path: '/projects', label: '项目', icon: '📁' },
  { path: '/import', label: '导入', icon: '📥' },
  { path: '/config', label: '配置', icon: '⚙️' },
];

export function Header() {
  const { user, logout } = useAuthStore();
  
  return (
    <header className="h-16 bg-slate-900/80 border-b border-slate-800 flex items-center justify-between px-6">
      <div className="flex items-center gap-3">
        <span className="text-2xl">⚡</span>
        <span className="text-lg font-semibold">产能规划系统</span>
      </div>
      
      <nav className="flex gap-1">
        {navItems.map(item => (
          <Link
            key={item.path}
            to={item.path}
            className="px-4 py-2 rounded-lg text-slate-300 hover:bg-slate-800 hover:text-white transition-colors"
          >
            <span className="mr-2">{item.icon}</span>
            {item.label}
          </Link>
        ))}
      </nav>
      
      <div className="flex items-center gap-4">
        <span className="text-slate-400">{user?.name}</span>
        <button onClick={logout} className="text-slate-400 hover:text-white">
          退出
        </button>
      </div>
    </header>
  );
}
```

### 3.2 Card Component

```jsx
// src/components/ui/Card.jsx
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function Card({ 
  children, 
  className,
  title,
  icon,
  actions 
}: {
  children: React.ReactNode;
  className?: string;
  title?: string;
  icon?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className={cn("bg-slate-800/70 border border-slate-700/50 rounded-xl overflow-hidden", className)}>
      {(title || actions) && (
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-700/30 bg-slate-900/30">
          <div className="flex items-center gap-2">
            {icon && (
              <span className="w-7 h-7 flex items-center justify-center bg-sky-500/15 rounded-md text-sm">
                {icon}
              </span>
            )}
            {title && <span className="text-sm font-semibold text-slate-100">{title}</span>}
          </div>
          {actions && <div className="flex items-center gap-2">{actions}</div>}
        </div>
      )}
      <div className="p-3">{children}</div>
    </div>
  );
}
```

### 3.3 Chart Component

```jsx
// src/components/charts/EChart.jsx
import { useEffect, useRef } from 'react';
import * as echarts from 'echarts';

const defaultTheme = {
  backgroundColor: 'transparent',
  textStyle: { color: '#94a3b8' },
  title: { textStyle: { color: '#f1f5f9' } },
  legend: { textStyle: { color: '#94a3b8' } },
  tooltip: {
    backgroundColor: 'rgba(17, 24, 39, 0.9)',
    borderColor: '#1e3a5f',
    textStyle: { color: '#f1f5f9' }
  },
  xAxis: {
    axisLine: { lineStyle: { color: '#1e3a5f' } },
    axisLabel: { color: '#64748b' },
    splitLine: { show: false }
  },
  yAxis: {
    axisLine: { show: false },
    axisLabel: { color: '#64748b' },
    splitLine: { lineStyle: { color: '#1e3a5f', opacity: 0.3 } }
  }
};

export function EChart({ option, className }) {
  const chartRef = useRef<HTMLDivElement>(null);
  const chartInstance = useRef<echarts.ECharts | null>(null);

  useEffect(() => {
    if (!chartRef.current) return;
    
    chartInstance.current = echarts.init(chartRef.current);
    chartInstance.current.setOption({ ...defaultTheme, ...option });
    
    const handleResize = () => chartInstance.current?.resize();
    window.addEventListener('resize', handleResize);
    
    return () => {
      window.removeEventListener('resize', handleResize);
      chartInstance.current?.dispose();
    };
  }, []);

  useEffect(() => {
    if (chartInstance.current) {
      chartInstance.current.setOption(option, true);
    }
  }, [option]);

  return <div ref={chartRef} className={className} />;
}
```

## Phase 4: State Management

### 4.1 Auth Store

```jsx
// src/stores/auth.js
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      
      login: async (username, password) => {
        const response = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username, password })
        });
        const data = await response.json();
        
        if (data.success) {
          set({ 
            user: data.data.user, 
            token: data.data.token,
            isAuthenticated: true 
          });
        }
        return data;
      },
      
      logout: () => {
        set({ user: null, token: null, isAuthenticated: false });
      }
    }),
    {
      name: 'auth-storage'
    }
  )
);
```

### 4.2 Dashboard Store

```jsx
// src/stores/dashboard.js
import { create } from 'zustand';

export const useDashboardStore = create((set, get) => ({
  // State
  stats: null,
  projects: [],
  views: [],
  currentView: 'default',
  isLoading: false,
  
  // Filters
  filters: {
    base: 'all',
    timeRange: '12'
  },
  
  // Actions
  setFilter: (key, value) => set(state => ({
    filters: { ...state.filters, [key]: value }
  })),
  
  fetchStats: async () => {
    set({ isLoading: true });
    const { filters } = get();
    const query = new URLSearchParams(filters).toString();
    const response = await fetch(`/api/stats/phase?${query}`);
    const data = await response.json();
    set({ stats: data.data, isLoading: false });
  },
  
  fetchProjects: async () => {
    const response = await fetch('/api/projects');
    const data = await response.json();
    set({ projects: data.data });
  }
}));
```

## Phase 5: Page Migration

### 5.1 Dashboard Page

```jsx
// src/pages/Dashboard.jsx
import { useEffect } from 'react';
import { Card } from '../components/ui/Card';
import { EChart } from '../components/charts/EChart';
import { useDashboardStore } from '../stores/dashboard';
import { StatsGrid } from '../components/dashboard/StatsGrid';
import { ViewManager } from '../components/dashboard/ViewManager';

export function Dashboard() {
  const { stats, fetchStats, isLoading } = useDashboardStore();
  
  useEffect(() => {
    fetchStats();
  }, []);
  
  if (isLoading) return <div>Loading...</div>;
  
  return (
    <div className="space-y-6">
      <ViewManager />
      <StatsGrid stats={stats} />
      
      <div className="grid grid-cols-2 gap-4">
        <Card title="惠州-机装" icon="📊">
          <EChart 
            option={{
              xAxis: { type: 'category', data: ['1月', '2月', '3月'] },
              yAxis: { type: 'value' },
              series: [{
                data: [120, 200, 150],
                type: 'bar',
                itemStyle: { color: '#38bdf8' }
              }]
            }}
            className="h-64"
          />
        </Card>
        
        {/* More charts... */}
      </div>
    </div>
  );
}
```

### 5.2 Router Setup

```jsx
// src/App.jsx
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Layout } from './components/layout/Layout';
import { Dashboard } from './pages/Dashboard';
import { Projects } from './pages/Projects';
import { Import } from './pages/Import';
import { Login } from './pages/Login';
import { ProtectedRoute } from './components/auth/ProtectedRoute';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route element={<ProtectedRoute />}>
          <Route element={<Layout />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/projects" element={<Projects />} />
            <Route path="/import" element={<Import />} />
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
```

## Phase 6: API Integration

### 6.1 API Client

```jsx
// src/lib/api.js
import { useAuthStore } from '../stores/auth';

const API_BASE = '/api';

export async function api(endpoint, options = {}) {
  const token = useAuthStore.getState().token;
  
  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
      ...options.headers
    }
  });
  
  if (!response.ok) {
    throw new Error(`API error: ${response.status}`);
  }
  
  return response.json();
}

// Helper methods
export const apiClient = {
  get: (endpoint) => api(endpoint),
  post: (endpoint, data) => api(endpoint, { method: 'POST', body: JSON.stringify(data) }),
  put: (endpoint, data) => api(endpoint, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (endpoint) => api(endpoint, { method: 'DELETE' })
};
```

## Phase 7: Testing

### 7.1 Component Tests

```jsx
// src/components/ui/__tests__/Card.test.jsx
import { render, screen } from '@testing-library/react';
import { Card } from '../Card';

describe('Card', () => {
  it('renders with title', () => {
    render(<Card title="Test Title">Content</Card>);
    expect(screen.getByText('Test Title')).toBeInTheDocument();
  });
  
  it('renders with icon', () => {
    render(<Card title="Test" icon="📊">Content</Card>);
    expect(screen.getByText('📊')).toBeInTheDocument();
  });
});
```

### 7.2 Page Tests

```jsx
// src/pages/__tests__/Dashboard.test.jsx
import { render, screen } from '@testing-library/react';
import { Dashboard } from '../Dashboard';

// Mock the store
jest.mock('../../stores/dashboard');

describe('Dashboard', () => {
  it('displays loading state', () => {
    render(<Dashboard />);
    expect(screen.getByText('Loading...')).toBeInTheDocument();
  });
});
```

## Phase 8: Build & Deploy

### 8.1 Vite Config

```javascript
// vite.config.js
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src')
    }
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true
      }
    }
  },
  build: {
    outDir: '../public/dist',
    emptyOutDir: true
  }
});
```

### 8.2 Build Script

```bash
# Build for production
cd client
npm run build

# This creates ../public/dist with compiled assets
```

### 8.3 Server Integration

Update Express to serve React build:

```javascript
// src/app.js
// Add this after API routes
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../public/dist')));
  
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/dist/index.html'));
  });
}
```

## Migration Checklist

```markdown
- [ ] Project initialized with Vite
- [ ] Tailwind CSS configured
- [ ] Base components created (Layout, Card, Button)
- [ ] State management (Zustand) setup
- [ ] API client implemented
- [ ] Pages migrated:
  - [ ] Dashboard
  - [ ] Projects
  - [ ] Import
  - [ ] Config
- [ ] Routing configured
- [ ] Authentication implemented
- [ ] Tests written
- [ ] Build pipeline configured
- [ ] Performance optimized
- [ ] Deployed to production
```

---

**Note**: Migrate one page at a time. Keep the old pages functional until the new React version is fully tested.
