import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './main.jsx'
import './style.css'

const rootEl = document.getElementById('root')
createRoot(rootEl).render(<App />)

