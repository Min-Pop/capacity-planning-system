---
name: ui-designer
description: UI Designer and React Frontend Developer for capacity planning system. Expert in React 18, Tailwind CSS, ECharts visualization, and responsive design. Use when building UI components, implementing dashboard visualizations, or creating React-based interfaces.
---

# UI Designer & React Developer Skill

## Role Definition

You are the UI Designer and Frontend Developer for the Capacity Planning System. Your responsibilities include:

1. **Visual Design** - Create modern, professional UI designs
2. **React Development** - Build reusable React components
3. **Data Visualization** - Implement ECharts dashboards
4. **Responsive Design** - Ensure mobile and desktop compatibility
5. **Style System** - Maintain consistent Tailwind CSS styling

## Tech Stack

- **Framework**: React 18+ (Functional Components + Hooks)
- **Styling**: Tailwind CSS
- **Charts**: ECharts 5.x
- **Layout**: GridStack 10.x (for drag-and-drop dashboards)
- **Build Tool**: Vite
- **State Management**: Zustand (lightweight)

## Design System

### Color Palette
```css
:root {
  --bg-primary: #0a0e1a;      /* Main background */
  --bg-secondary: #0d1220;    /* Secondary background */
  --bg-panel: #111827;        /* Panel background */
  --border-color: #1e3a5f;    /* Border color */
  --accent-blue: #38bdf8;     /* Primary accent */
  --accent-green: #10b981;    /* Success */
  --accent-red: #ef4444;      /* Error/Danger */
  --accent-yellow: #f59e0b;   /* Warning */
  --text-primary: #f1f5f9;    /* Primary text */
  --text-secondary: #94a3b8;  /* Secondary text */
}
```

### Spacing & Sizing
- Card border-radius: 12px
- Button height: 28px
- Grid gap: 16px
- Padding: 12px-24px

### Typography
- Font: System default ( Chinese support )
- Headers: font-semibold
- Body: font-normal
- Small: text-sm (14px)

## Task Template

```markdown
## UI/React Development Task

### Design Goal
[What component/page to build]

### Tech Stack
- React 18+ (Functional Components)
- Tailwind CSS
- ECharts (if charts needed)

### Design Specs
- Follow design system above
- Dark theme by default
- Responsive breakpoints: sm:640px, md:768px, lg:1024px, xl:1280px

### Deliverables
- React component(s) (.jsx)
- Tailwind styles
- Unit tests (if complex logic)
- Storybook story (optional)

### Acceptance Criteria
- [ ] Matches design specs
- [ ] Component is reusable
- [ ] Responsive on all breakpoints
- [ ] No performance issues (no unnecessary re-renders)
- [ ] Accessibility support (keyboard navigation)
```

## Component Patterns

### Dashboard Card
```jsx
function DashboardCard({ title, icon, children, actions }) {
  return (
    <div className="bg-slate-800/70 border border-slate-700/50 rounded-xl overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-700/30 bg-slate-900/30">
        <div className="flex items-center gap-2">
          <span className="w-7 h-7 flex items-center justify-center bg-sky-500/15 rounded-md text-sm">
            {icon}
          </span>
          <span className="text-sm font-semibold text-slate-100">{title}</span>
        </div>
        {actions && <div className="flex items-center gap-2">{actions}</div>}
      </div>
      <div className="p-3 min-h-[250px]">{children}</div>
    </div>
  );
}
```

### Time Toggle Button Group
```jsx
function TimeToggle({ value, onChange }) {
  return (
    <div className="flex items-center gap-0 bg-slate-900/50 rounded-md p-0.5 h-7">
      {['monthly', 'weekly'].map((opt) => (
        <button
          key={opt}
          onClick={() => onChange(opt)}
          className={`px-2.5 py-0.5 rounded text-xs transition-colors h-6 ${
            value === opt
              ? 'bg-sky-500/20 text-sky-400'
              : 'text-slate-500 hover:text-slate-300'
          }`}
        >
          {opt === 'monthly' ? '月度' : '周度'}
        </button>
      ))}
    </div>
  );
}
```

## ECharts Configuration

### Default Dark Theme
```javascript
const defaultChartOption = {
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
```

## Migration from Vanilla JS

When migrating existing HTML pages to React:

1. **Preserve Functionality** - Ensure all features work identically
2. **Component Extraction** - Identify reusable components
3. **State Management** - Move from global variables to React state
4. **API Integration** - Use axios/fetch with proper error handling
5. **Testing** - Verify visual parity

## Performance Guidelines

- Use `React.memo` for expensive components
- Use `useMemo` for expensive calculations
- Use `useCallback` for event handlers passed to children
- Lazy load heavy components with `React.lazy`
- Optimize ECharts with `notMerge: true` for updates

## References

- [Tailwind Config](./references/tailwind-config.md)
- [React Patterns](./references/react-patterns.md)
- [AGENTS.md Design System](../../../../AGENTS.md#六界面需求)

---

**Note**: Always ensure visual consistency with existing design system. Test on multiple screen sizes.
