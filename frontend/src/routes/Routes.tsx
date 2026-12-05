import { createBrowserRouter } from 'react-router'
import Root from '../layout/Root.tsx'
import Home from '../pages/Home.tsx'
import Login from '../pages/Login.tsx'
import SignUp from '../pages/SignUpPage.tsx'
import Account from '../pages/Account.tsx'
import ProtectedRoute from '../components/ProtectedRoute.tsx'

const router = createBrowserRouter([
  {
    path: '/',
    element: <Root />,
    children: [
      {
        path: '/',
        element: <Home />,
      },
      {
        path: '/login',
        element: <Login />,
      },
      {
        path: '/signup',
        element: <SignUp />,
      },
      {
        // CHANGED: only the account page clearly needs login, so it is the
        // only route wrapped by ProtectedRoute.
        element: <ProtectedRoute />,
        children: [
          {
            path: '/account',
            element: <Account />,
          },
        ],
      },
    ],
  },
])

export default router
