import { renderHook, waitFor, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as taskApi from '../api/taskApi';
import { useTasks } from '../hooks/useTasks';
import type { Task } from '../types/task';

vi.mock('../api/taskApi', () => ({
	getTasks: vi.fn(),
	createTask: vi.fn(),
	updateTask: vi.fn(),
	deleteTask: vi.fn(),
}));

const taskOne: Task = {
	id: 1,
	title: 'Première',
	description: null,
	completed: false,
	createdAt: '2026-01-15T10:00:00Z',
	updatedAt: '2026-01-15T10:00:00Z',
};

const taskTwo: Task = {
	id: 2,
	title: 'Deuxième',
	description: 'Avec une description',
	completed: true,
	createdAt: '2026-01-16T10:00:00Z',
	updatedAt: '2026-01-16T10:00:00Z',
};

describe('useTasks', () => {
	beforeEach(() => {
		vi.clearAllMocks();
		vi.mocked(taskApi.getTasks).mockResolvedValue([taskOne]);
	});

	it('loads tasks on mount', async () => {
		const { result } = renderHook(() => useTasks());

		expect(result.current.loading).toBe(true);

		await waitFor(() => expect(result.current.loading).toBe(false));

		expect(result.current.tasks).toEqual([taskOne]);
		expect(result.current.error).toBeNull();
		expect(taskApi.getTasks).toHaveBeenCalledTimes(1);
	});

	it('stores API errors from loadTasks', async () => {
		vi.mocked(taskApi.getTasks).mockRejectedValueOnce(new Error('API indisponible'));

		const { result } = renderHook(() => useTasks());

		await waitFor(() => expect(result.current.loading).toBe(false));

		expect(result.current.tasks).toEqual([]);
		expect(result.current.error).toBe('API indisponible');
	});

	it('uses a fallback message for non Error failures', async () => {
		vi.mocked(taskApi.getTasks).mockRejectedValueOnce('boom');

		const { result } = renderHook(() => useTasks());

		await waitFor(() => expect(result.current.loading).toBe(false));

		expect(result.current.error).toBe('Une erreur est survenue');
	});

	it('can add, edit, remove and toggle tasks', async () => {
		const created = { ...taskTwo, id: 3, completed: false };
		const edited = { ...taskOne, title: 'Première modifiée' };
		const toggled = { ...created, completed: true };

		vi.mocked(taskApi.createTask).mockResolvedValue(created);
		vi.mocked(taskApi.updateTask)
			.mockResolvedValueOnce(edited)
			.mockResolvedValueOnce(toggled);
		vi.mocked(taskApi.deleteTask).mockResolvedValue(undefined);

		const { result } = renderHook(() => useTasks());
		await waitFor(() => expect(result.current.loading).toBe(false));

		await act(async () => {
			await result.current.addTask({ title: 'Troisième' });
		});

		expect(result.current.tasks).toEqual([created, taskOne]);

		await act(async () => {
			await result.current.editTask(1, { title: 'Première modifiée' });
		});

		expect(result.current.tasks).toEqual([created, edited]);

		await act(async () => {
			await result.current.toggleComplete(3);
		});

		expect(taskApi.updateTask).toHaveBeenLastCalledWith(3, { completed: true });
		expect(result.current.tasks).toEqual([toggled, edited]);

		await act(async () => {
			await result.current.removeTask(1);
		});

		expect(taskApi.deleteTask).toHaveBeenCalledWith(1);
		expect(result.current.tasks).toEqual([toggled]);
	});

	it('does nothing when toggling an unknown task', async () => {
		const { result } = renderHook(() => useTasks());
		await waitFor(() => expect(result.current.loading).toBe(false));

		await act(async () => {
			await result.current.toggleComplete(999);
		});

		expect(taskApi.updateTask).not.toHaveBeenCalled();
		expect(result.current.tasks).toEqual([taskOne]);
	});

	it('can reload tasks and clear a previous error', async () => {
		vi.mocked(taskApi.getTasks)
			.mockRejectedValueOnce(new Error('Premier échec'))
			.mockResolvedValueOnce([taskTwo]);

		const { result } = renderHook(() => useTasks());
		await waitFor(() => expect(result.current.error).toBe('Premier échec'));

		await act(async () => {
			await result.current.loadTasks();
		});

		expect(result.current.error).toBeNull();
		expect(result.current.tasks).toEqual([taskTwo]);
	});
});
