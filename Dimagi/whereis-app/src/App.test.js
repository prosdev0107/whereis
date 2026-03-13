import React from 'react';
import { render, screen } from '@testing-library/react';

// Mock leaflet to avoid CSS/image import issues
jest.mock('leaflet', () => ({
  Icon: { Default: { prototype: { _getIconUrl: '' }, mergeOptions: jest.fn() } },
  icon: jest.fn(() => ({})),
}));

jest.mock('react-leaflet', () => ({
  MapContainer: ({ children }) => <div data-testid="map">{children}</div>,
  TileLayer: () => null,
  Marker: () => null,
  Popup: ({ children }) => <div>{children}</div>,
}));

import App from './App';

test('renders app header with title', () => {
  render(<App />);
  const heading = screen.getByRole('heading', { level: 1 });
  expect(heading).toHaveTextContent(/Whereis/i);
});

test('renders all navigation links in the nav bar', () => {
  render(<App />);
  const nav = document.querySelector('.app-nav');
  expect(nav).toBeInTheDocument();
  const links = nav.querySelectorAll('a');
  const linkTexts = Array.from(links).map((a) => a.textContent);
  expect(linkTexts.some((t) => /Check In/i.test(t))).toBe(true);
  expect(linkTexts.some((t) => /Monitor/i.test(t))).toBe(true);
  expect(linkTexts.some((t) => /Map/i.test(t))).toBe(true);
  expect(linkTexts.some((t) => /Badges/i.test(t))).toBe(true);
});

test('renders footer', () => {
  render(<App />);
  const footer = document.querySelector('.app-footer');
  expect(footer).toBeInTheDocument();
});
