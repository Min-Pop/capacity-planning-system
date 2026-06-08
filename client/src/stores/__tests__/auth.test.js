import { describe, it, expect, beforeEach } from 'vitest';
import { useAuthStore } from '../auth';

describe('Auth Store', () => {
    beforeEach(() => {
    // Reset store state
    useAuthStore.setState({
            user: null,
            token: null,
            isAuthenticated: false,
            isLoading: false,
            error: null
    });
    });

    it('should have initial state', () => {
    const state = useAuthStore.getState();
    expect(state.user).toBeNull();
    expect(state.token).toBeNull();
    expect(state.isAuthenticated).toBe(false);
    });

    it('should update user', () => {
    const { updateUser } = useAuthStore.getState();
    updateUser({ name: 'Test User' });
    
    const state = useAuthStore.getState();
    expect(state.user?.name).toBe('Test User');
    });

    it('should clear error', () => {
    useAuthStore.setState({ error: 'Some error' });
    
    const { clearError } = useAuthStore.getState();
    clearError();
    
    const state = useAuthStore.getState();
    expect(state.error).toBeNull();
    });
});
