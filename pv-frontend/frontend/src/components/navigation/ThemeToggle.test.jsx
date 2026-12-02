// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import ThemeProvider from '../../context/ThemeProvider.jsx'
import ThemeToggle from './ThemeToggle.jsx'

describe('ThemeToggle', () => {
  beforeEach(() => {
    localStorage.removeItem('pv.theme')
  })

  afterEach(cleanup)

  it('switches themes through the theme context', async () => {
    render(
      <ThemeProvider>
        <ThemeToggle />
      </ThemeProvider>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Switch to dark theme' }))

    expect(screen.getByRole('button', { name: 'Switch to light theme' }).getAttribute('aria-pressed')).toBe('true')
    await waitFor(() => {
      expect(document.documentElement.getAttribute('data-theme')).toBe('dark')
    })
  })
})
