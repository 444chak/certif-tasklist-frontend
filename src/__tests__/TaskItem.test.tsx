import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { TaskItem } from '../components/TaskItem';
import type { Task } from '../types/task';

const task: Task = {
	id: 7,
	title: 'Écrire les tests',
	description: 'Couvrir les interactions',
	completed: false,
	createdAt: '2026-01-15T10:00:00Z',
	updatedAt: '2026-01-15T10:00:00Z',
};

describe('TaskItem', () => {
	afterEach(() => {
		vi.useRealTimers();
	});

	it('renders task content and toggles completion', async () => {
		const onToggle = vi.fn();
		const user = userEvent.setup();

		render(
			<TaskItem task={task} onToggle={onToggle} onDelete={vi.fn()} onEdit={vi.fn()} />
		);

		expect(screen.getByText('Écrire les tests')).toBeInTheDocument();
		expect(screen.getByText('Couvrir les interactions')).toBeInTheDocument();
		expect(screen.getByText('15 janvier 2026')).toBeInTheDocument();

		await user.click(screen.getByRole('checkbox'));
		expect(onToggle).toHaveBeenCalledWith(7);
	});

	it('shows completed state and hides missing description', () => {
		render(
			<TaskItem
				task={{ ...task, completed: true, description: null }}
				onToggle={vi.fn()}
				onDelete={vi.fn()}
				onEdit={vi.fn()}
			/>
		);

		expect(screen.getByTestId('task-item')).toHaveClass('task-completed');
		expect(screen.queryByText('Couvrir les interactions')).not.toBeInTheDocument();
		expect(screen.getByRole('checkbox')).toBeChecked();
	});

	it('edits a task with trimmed values', async () => {
		const onEdit = vi.fn();
		const user = userEvent.setup();

		render(
			<TaskItem task={task} onToggle={vi.fn()} onDelete={vi.fn()} onEdit={onEdit} />
		);

		await user.click(screen.getByRole('button', { name: 'Modifier' }));
		await user.clear(screen.getByLabelText('Modifier le titre'));
		await user.type(screen.getByLabelText('Modifier le titre'), '  Tests complets  ');
		await user.clear(screen.getByLabelText('Modifier la description'));
		await user.type(screen.getByLabelText('Modifier la description'), '  Avec détails  ');
		await user.click(screen.getByRole('button', { name: 'Enregistrer' }));

		expect(onEdit).toHaveBeenCalledWith(7, {
			title: 'Tests complets',
			description: 'Avec détails',
		});
		expect(screen.queryByLabelText('Modifier le titre')).not.toBeInTheDocument();
	});

	it('does not save an empty edited title', async () => {
		const onEdit = vi.fn();
		const user = userEvent.setup();

		render(
			<TaskItem task={task} onToggle={vi.fn()} onDelete={vi.fn()} onEdit={onEdit} />
		);

		await user.click(screen.getByRole('button', { name: 'Modifier' }));
		await user.clear(screen.getByLabelText('Modifier le titre'));
		await user.click(screen.getByRole('button', { name: 'Enregistrer' }));

		expect(onEdit).not.toHaveBeenCalled();
		expect(screen.getByLabelText('Modifier le titre')).toBeInTheDocument();
	});

	it('cancels editing and restores initial values', async () => {
		const user = userEvent.setup();

		render(
			<TaskItem task={task} onToggle={vi.fn()} onDelete={vi.fn()} onEdit={vi.fn()} />
		);

		await user.click(screen.getByRole('button', { name: 'Modifier' }));
		await user.clear(screen.getByLabelText('Modifier le titre'));
		await user.type(screen.getByLabelText('Modifier le titre'), 'Brouillon');
		await user.click(screen.getByRole('button', { name: 'Annuler' }));

		expect(screen.queryByLabelText('Modifier le titre')).not.toBeInTheDocument();

		await user.click(screen.getByRole('button', { name: 'Modifier' }));
		expect(screen.getByLabelText('Modifier le titre')).toHaveValue('Écrire les tests');
	});

	it('requires a second click to delete and resets confirmation after timeout', async () => {
		const onDelete = vi.fn();
		vi.useFakeTimers();

		render(
			<TaskItem task={task} onToggle={vi.fn()} onDelete={onDelete} onEdit={vi.fn()} />
		);

		fireEvent.click(screen.getByRole('button', { name: 'Supprimer' }));
		expect(onDelete).not.toHaveBeenCalled();
		expect(screen.getByRole('button', { name: 'Supprimer' })).toHaveTextContent('⚠️');

		act(() => {
			vi.advanceTimersByTime(3000);
		});
		expect(screen.getByRole('button', { name: 'Supprimer' })).toHaveTextContent('🗑️');

		fireEvent.click(screen.getByRole('button', { name: 'Supprimer' }));
		fireEvent.click(screen.getByRole('button', { name: 'Supprimer' }));
		expect(onDelete).toHaveBeenCalledWith(7);
	});

	it('sends undefined description when edited description is blank', async () => {
		const onEdit = vi.fn();
		const user = userEvent.setup();

		render(
			<TaskItem task={task} onToggle={vi.fn()} onDelete={vi.fn()} onEdit={onEdit} />
		);

		await user.click(screen.getByRole('button', { name: 'Modifier' }));
		await user.clear(screen.getByLabelText('Modifier la description'));
		await user.click(screen.getByRole('button', { name: 'Enregistrer' }));

		expect(onEdit).toHaveBeenCalledWith(7, {
			title: 'Écrire les tests',
			description: undefined,
		});
	});
});
