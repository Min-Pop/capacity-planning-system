import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Card, StatCard, Button } from '../Card';

describe('Card Component', () => {
    it('renders with title', () => {
    render(<Card title="Test Title">Content</Card>);
    expect(screen.getByText('Test Title')).toBeInTheDocument();
    });

    it('renders with icon', () => {
    render(<Card title="Test" icon="📊">Content</Card>);
    expect(screen.getByText('📊')).toBeInTheDocument();
    });

    it('renders children', () => {
    render(<Card>Child Content</Card>);
    expect(screen.getByText('Child Content')).toBeInTheDocument();
    });
});

describe('StatCard Component', () => {
    it('renders title and value', () => {
    render(<StatCard title="Total" value="100" />);
    expect(screen.getByText('Total')).toBeInTheDocument();
    expect(screen.getByText('100')).toBeInTheDocument();
    });

    it('renders change with positive indicator', () => {
    render(<StatCard title="Test" value="100" change="+10%" isPositive={true} />);
    expect(screen.getByText('↑ +10%')).toBeInTheDocument();
    });

    it('renders change with negative indicator', () => {
    render(<StatCard title="Test" value="100" change="-10%" isPositive={false} />);
    expect(screen.getByText('↓ -10%')).toBeInTheDocument();
    });
});

describe('Button Component', () => {
    it('renders children', () => {
    render(<Button>Click Me</Button>);
    expect(screen.getByText('Click Me')).toBeInTheDocument();
    });

    it('is disabled when disabled prop is true', () => {
    render(<Button disabled>Disabled</Button>);
    expect(screen.getByText('Disabled')).toBeDisabled();
    });
});
