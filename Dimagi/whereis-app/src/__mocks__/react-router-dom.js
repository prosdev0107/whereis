const React = require('react');

module.exports = {
  BrowserRouter: ({ children }) => React.createElement('div', null, children),
  MemoryRouter: ({ children }) => React.createElement('div', null, children),
  Routes: ({ children }) => React.createElement('div', null, children),
  Route: ({ element }) => React.createElement('div', null, element),
  NavLink: ({ children, to, className, end, ...rest }) =>
    React.createElement('a', { href: to, ...rest }, children),
  Link: ({ children, to, ...rest }) =>
    React.createElement('a', { href: to, ...rest }, children),
  useNavigate: () => jest.fn(),
  useLocation: () => ({ pathname: '/' }),
  useParams: () => ({}),
};
