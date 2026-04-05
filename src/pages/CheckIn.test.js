/**
 * CheckIn.test.js
 *
 * Automated tests for the Daily Check-in form.
 * Covers the three scenarios from the spec:
 *   1. Add daily check-in success  → saved + appears on dashboard
 *   2. Prevent duplicate check-in  → second submission becomes update/blocked
 *   3. Validation                  → sleep hours > 24 shows error, no save
 *
 * Run with: npm test
 */

import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import CheckIn from './CheckIn';

/* ── Mock the API utility ────────────────────────────────────── */
jest.mock('../utils/api', () => ({
  api: {
    get:  jest.fn(),
    post: jest.fn(),
    put:  jest.fn(),
  },
}));

import { api } from '../utils/api';

/* ── Mock react-router-dom useNavigate ───────────────────────── */
const mockNavigate = jest.fn();
jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: () => mockNavigate,
}));

const USER_ID = 'test_user_123';

const renderCheckin = (userId = USER_ID) =>
  render(
    <MemoryRouter>
      <CheckIn userId={userId} />
    </MemoryRouter>
  );

/* ──────────────────────────────────────────────────────────────── */
describe('CheckIn — Test 1: Successful daily check-in submission', () => {
  beforeEach(() => {
    // No existing check-in for today
    api.get.mockResolvedValue(null);
    api.post.mockResolvedValue({
      _id:         'new_entry_id',
      userId:      USER_ID,
      mood:        'good',
      sleepHours:  7,
      waterIntake: 2,
      stressLevel: 4,
      notes:       'Feeling productive',
    });
    mockNavigate.mockClear();
  });

  test('fills out and submits the check-in form successfully', async () => {
    renderCheckin();

    // Verify the "new check-in" title appears (not update mode)
    await waitFor(() =>
      expect(screen.getByText(/how are you feeling today/i)).toBeInTheDocument()
    );

    // Select mood: Good
    fireEvent.click(screen.getByText('Good'));

    // Set sleep hours to 7
    const sleepInput = screen.getByPlaceholderText('7.5');
    await userEvent.clear(sleepInput);
    await userEvent.type(sleepInput, '7');

    // Set water intake to 2
    const waterInput = screen.getByPlaceholderText('2.0');
    await userEvent.clear(waterInput);
    await userEvent.type(waterInput, '2');

    // Add notes
    const notesArea = screen.getByPlaceholderText(/how was your day/i);
    await userEvent.type(notesArea, 'Feeling productive');

    // Submit
    fireEvent.click(screen.getByRole('button', { name: /save check-in/i }));

    // Verify API was called
    await waitFor(() => expect(api.post).toHaveBeenCalledTimes(1));

    const [path, payload] = api.post.mock.calls[0];
    expect(path).toBe('/wellbeing');
    expect(payload.mood).toBe('good');
    expect(payload.sleepHours).toBe(7);
    expect(payload.waterIntake).toBe(2);
    expect(payload.userId).toBe(USER_ID);

    // Navigates to dashboard after success
    await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith('/'), { timeout: 2000 });
  });
});

/* ──────────────────────────────────────────────────────────────── */
describe('CheckIn — Test 2: Prevent duplicate check-in (update mode)', () => {
  const existingEntry = {
    _id:         'existing_id',
    userId:      USER_ID,
    mood:        'neutral',
    sleepHours:  6,
    waterIntake: 1.5,
    stressLevel: 6,
    notes:       'Tired today',
  };

  beforeEach(() => {
    // Simulate an existing entry for today
    api.get.mockResolvedValue(existingEntry);
    api.put.mockResolvedValue({ ...existingEntry, mood: 'good', sleepHours: 8 });
    mockNavigate.mockClear();
  });

  test('loads existing entry and shows Update title instead of creating new', async () => {
    renderCheckin();

    // Should show "Update Today's Check-in" title
    await waitFor(() =>
      expect(screen.getByText(/update today's check-in/i)).toBeInTheDocument()
    );

    // Form should be pre-filled with existing values
    expect(screen.getByPlaceholderText('7.5').value).toBe(String(existingEntry.sleepHours));
  });

  test('submits update (PUT) not create (POST) when entry exists', async () => {
    renderCheckin();

    await waitFor(() =>
      expect(screen.getByText(/update today's check-in/i)).toBeInTheDocument()
    );

    // Change mood to Great
    fireEvent.click(screen.getByText('Great'));

    // Submit update
    fireEvent.click(screen.getByRole('button', { name: /update check-in/i }));

    await waitFor(() => expect(api.put).toHaveBeenCalledTimes(1));

    // PUT should be called, NOT POST
    expect(api.post).not.toHaveBeenCalled();
    expect(api.put).toHaveBeenCalledWith(
      `/wellbeing/${existingEntry._id}`,
      expect.objectContaining({ mood: 'great' })
    );
  });
});

/* ──────────────────────────────────────────────────────────────── */
describe('CheckIn — Test 3: Validation — sleep hours > 24 shows error, no save', () => {
  beforeEach(() => {
    api.get.mockResolvedValue(null);
    api.post.mockClear();
  });

  test('shows error when sleep hours exceed 24 and does NOT save', async () => {
    renderCheckin();

    await waitFor(() =>
      expect(screen.getByText(/how are you feeling today/i)).toBeInTheDocument()
    );

    // Select a mood so validation reaches the sleep check
    fireEvent.click(screen.getByText('Good'));

    // Enter invalid sleep hours (> 24)
    const sleepInput = screen.getByPlaceholderText('7.5');
    await userEvent.clear(sleepInput);
    await userEvent.type(sleepInput, '25');

    fireEvent.click(screen.getByRole('button', { name: /save check-in/i }));

    // Error message should appear
    expect(
      screen.getByText(/sleep must be between 0 and 24/i)
    ).toBeInTheDocument();

    // API must NOT have been called
    expect(api.post).not.toHaveBeenCalled();
  });

  test('shows error when mood is not selected', async () => {
    renderCheckin();

    await waitFor(() =>
      expect(screen.getByText(/how are you feeling today/i)).toBeInTheDocument()
    );

    // Don't select mood — directly click submit
    const sleepInput = screen.getByPlaceholderText('7.5');
    await userEvent.clear(sleepInput);
    await userEvent.type(sleepInput, '8');

    fireEvent.click(screen.getByRole('button', { name: /save check-in/i }));

    expect(screen.getByText(/please select your mood/i)).toBeInTheDocument();
    expect(api.post).not.toHaveBeenCalled();
  });

  test('shows error when notes exceed 250 characters', async () => {
    renderCheckin();

    await waitFor(() =>
      expect(screen.getByText(/how are you feeling today/i)).toBeInTheDocument()
    );

    fireEvent.click(screen.getByText('Good'));

    const sleepInput = screen.getByPlaceholderText('7.5');
    await userEvent.clear(sleepInput);
    await userEvent.type(sleepInput, '7');

    const notesArea = screen.getByPlaceholderText(/how was your day/i);
    await userEvent.type(notesArea, 'A'.repeat(251));

    fireEvent.click(screen.getByRole('button', { name: /save check-in/i }));

    expect(screen.getByText(/notes too long/i)).toBeInTheDocument();
    expect(api.post).not.toHaveBeenCalled();
  });
});
