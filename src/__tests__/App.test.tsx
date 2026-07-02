import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import App from '../App';
import type { Task } from '../types/task';

const task: Task = {
	id: 1,
	title: 'Tâche affichée',
	description: null,
	completed: true,
	createdAt: '2026-01-15T10:00:00Z',
	updatedAt: '2026-01-15T10:00:00Z',
};

const useTasksMock = vi.fn();

vi.mock('../hooks/useTasks', () => ({
	useTasks: () => useTasksMock(),
}));

describe('App', () => {
	beforeEach(() => {
		useTasksMock.mockReset();
		useTasksMock.mockReturnValue({
			tasks: [task, { ...task, id: 2, title: 'À faire', completed: false }],
			loading: false,
			error: null,
			addTask: vi.fn().mockResolvedValue(undefined),
			editTask: vi.fn(),
			removeTask: vi.fn(),
			toggleComplete: vi.fn(),
		});
	});

	it('renders header stats and the task list', () => {
		render(<App />);

		expect(screen.getByRole('heading', { name: 'Mes Tâches' })).toBeInTheDocument();
		expect(screen.getByText('Total')).toBeInTheDocument();
		expect(screen.getByText('Terminées')).toBeInTheDocument();
		expect(screen.getByText('En cours')).toBeInTheDocument();
		expect(screen.getByText('Tâche affichée')).toBeInTheDocument();
		expect(screen.getByText('2 tâches')).toBeInTheDocument();
	});

	it('does not render stats when there are no tasks', () => {
		useTasksMock.mockReturnValueOnce({
			tasks: [],
			loading: false,
			error: null,
			addTask: vi.fn(),
			editTask: vi.fn(),
			removeTask: vi.fn(),
			toggleComplete: vi.fn(),
		});

		render(<App />);

		expect(screen.queryByText('Total')).not.toBeInTheDocument();
		expect(screen.getByTestId('empty')).toBeInTheDocument();
	});

	it('submits new tasks through the hook', async () => {
		const addTask = vi.fn().mockResolvedValue(undefined);
		const user = userEvent.setup();
		useTasksMock.mockReturnValueOnce({
			tasks: [],
			loading: false,
			error: null,
			addTask,
			editTask: vi.fn(),
			removeTask: vi.fn(),
			toggleComplete: vi.fn(),
		});

		render(<App />);

		await user.type(screen.getByLabelText('Titre'), 'Depuis App');
		await user.click(screen.getByRole('button', { name: 'Ajouter' }));

		await waitFor(() => {
			expect(addTask).toHaveBeenCalledWith({
				title: 'Depuis App',
				description: undefined,
			});
		});
	});

	it('swallows add errors because the hook owns error state', async () => {
		const addTask = vi.fn().mockRejectedValue(new Error('Échec'));
		const user = userEvent.setup();
		useTasksMock.mockReturnValueOnce({
			tasks: [],
			loading: false,
			error: null,
			addTask,
			editTask: vi.fn(),
			removeTask: vi.fn(),
			toggleComplete: vi.fn(),
		});

		render(<App />);

		await user.type(screen.getByLabelText('Titre'), 'Erreur attendue');
		await user.click(screen.getByRole('button', { name: 'Ajouter' }));

		await waitFor(() => expect(addTask).toHaveBeenCalledTimes(1));
		expect(screen.getByRole('heading', { name: 'Mes Tâches' })).toBeInTheDocument();
	});
});
