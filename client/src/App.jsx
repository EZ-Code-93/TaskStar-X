import { Routes, Route } from 'react-router'
import Home from './pages/Home.jsx' 
import Profile from './pages/Profile.jsx'
import Task from './pages/Task.jsx'
import Notes from './pages/Notes.jsx'
import Assistant from './pages/Assistant.jsx'
import Journal from './pages/Journal.jsx'
import './App.css'

function App() {

  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/profile" element={<Profile />} />
      <Route path="/task" element={<Task />} />
      <Route path="/notes" element={<Notes />} />
      <Route path="/assistant" element={<Assistant />} />
      <Route path="/journal" element={<Journal />} />
    </Routes>
  )
}

export default App
