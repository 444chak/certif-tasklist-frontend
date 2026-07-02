import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { TaskForm } from '../components/TaskForm';

describe('TaskForm', () => {
	it('validates that title is required', async () => {
		const onSubmit = vi.fn();
		const user = userEvent.setup();

		render(<TaskForm onSubmit={onSubmit} />);

		await user.click(screen.getByRole('button', { name: 'Ajouter' }));

		expect(screen.getByRole('alert')).toHaveTextContent('Le titre est requis');
		expect(onSubmit).not.toHaveBeenCalled();
	});

	it('submits trimmed values and clears the create form', async () => {
		const onSubmit = vi.fn();
		const user = userEvent.setup();

		render(<TaskForm onSubmit={onSubmit} />);

		await user.type(screen.getByLabelText('Titre'), '  Nouvelle tâche  ');
		await user.type(screen.getByLabelText('Description'), '  Description utile  ');
		await user.click(screen.getByRole('button', { name: 'Ajouter' }));

		expect(onSubmit).toHaveBeenCalledWith({
			title: 'Nouvelle tâche',
			description: 'Description utile',
		});
		expect(screen.getByLabelText('Titre')).toHaveValue('');
		expect(screen.getByLabelText('Description')).toHaveValue('');
	});

	it('submits undefined description when it is blank', async () => {
		const onSubmit = vi.fn();
		const user = userEvent.setup();

		render(<TaskForm onSubmit={onSubmit} />);

		await user.type(screen.getByLabelText('Titre'), 'Sans description');
		await user.click(screen.getByRole('button', { name: 'Ajouter' }));

		expect(onSubmit).toHaveBeenCalledWith({
			title: 'Sans description',
			description: undefined,
		});
	});

	it('uses edit labels, keeps values after submit, and can cancel', async () => {
		const onSubmit = vi.fn();
		const onCancel = vi.fn();
		const user = userEvent.setup();

		render(
			<TaskForm
				mode="edit"
				initialValues={{ title: 'Titre initial', description: 'Texte initial' }}
				onSubmit={onSubmit}
				onCancel={onCancel}
			/>
		);

		expect(screen.getByRole('heading', { name: 'Modifier la tâche' })).toBeInTheDocument();
		await user.clear(screen.getByLabelText('Titre'));
		await user.type(screen.getByLabelText('Titre'), 'Titre modifié');
		await user.click(screen.getByRole('button', { name: 'Modifier' }));

		expect(onSubmit).toHaveBeenCalledWith({
			title: 'Titre modifié',
			description: 'Texte initial',
		});
		expect(screen.getByLabelText('Titre')).toHaveValue('Titre modifié');

		await user.click(screen.getByRole('button', { name: 'Annuler' }));
		expect(onCancel).toHaveBeenCalledTimes(1);
	});

	it('clears validation error when the user edits the title', async () => {
		const user = userEvent.setup();

		render(<TaskForm onSubmit={vi.fn()} />);

		await user.click(screen.getByRole('button', { name: 'Ajouter' }));
		expect(screen.getByRole('alert')).toBeInTheDocument();

		await user.type(screen.getByLabelText('Titre'), 'A');
		expect(screen.queryByRole('alert')).not.toBeInTheDocument();
	});
});
