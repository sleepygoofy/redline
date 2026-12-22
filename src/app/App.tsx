import { lazy, useEffect } from 'react'
import { createBrowserRouter, Navigate, RouterProvider } from 'react-router-dom'
import { Layout } from '../components/layout/Layout'
import { useApplySettings } from './useApplySettings'
import { DEFAULT_PROXY, useProxy } from '../store/proxy'

const Home = lazy(() => import('../pages/Home'))
const Games = lazy(() => import('../pages/Games'))
const GamePlay = lazy(() => import('../pages/GamePlay'))
const Movies = lazy(() => import('../pages/Movies'))
const MovieWatch = lazy(() => import('../pages/MovieWatch'))
const YouTube = lazy(() => import('../pages/YouTube'))
const Browser = lazy(() => import('../pages/Browser'))
const Settings = lazy(() => import('../pages/Settings'))
const NotFound = lazy(() => import('../pages/NotFound'))

const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: '/', element: <Home /> },
      { path: '/games', element: <Games /> },
      { path: '/games/:id', element: <GamePlay /> },
      { path: '/movies', element: <Movies /> },
      { path: '/movies/:id', element: <MovieWatch /> },
      { path: '/youtube', element: <YouTube /> },
      { path: '/browser', element: <Browser /> },
      { path: '/proxy', element: <Navigate to="/" replace /> },
      { path: '/settings', element: <Settings /> },
      { path: '*', element: <NotFound /> },
    ],
  },
])

export default function App() {
  useApplySettings()

  // no settings page for it anymore: always use the built-in connection, checked fresh each visit
  useEffect(() => {
    void useProxy.getState().connect(DEFAULT_PROXY.id)
  }, [])

  return <RouterProvider router={router} />
}
