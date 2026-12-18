import { lazy, useEffect } from 'react'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import { Layout } from '../components/layout/Layout'
import { useApplySettings } from './useApplySettings'
import { useProxy } from '../store/proxy'

const Home = lazy(() => import('../pages/Home'))
const Games = lazy(() => import('../pages/Games'))
const GamePlay = lazy(() => import('../pages/GamePlay'))
const Movies = lazy(() => import('../pages/Movies'))
const MovieWatch = lazy(() => import('../pages/MovieWatch'))
const YouTube = lazy(() => import('../pages/YouTube'))
const Browser = lazy(() => import('../pages/Browser'))
const Proxy = lazy(() => import('../pages/Proxy'))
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
      { path: '/proxy', element: <Proxy /> },
      { path: '/settings', element: <Settings /> },
      { path: '*', element: <NotFound /> },
    ],
  },
])

export default function App() {
  useApplySettings()

  // A proxy the user left connected is re-verified on every visit rather than assumed to still work.
  useEffect(() => {
    const { wantConnected, activeId, connect } = useProxy.getState()
    if (wantConnected && activeId) void connect(activeId)
  }, [])

  return <RouterProvider router={router} />
}
