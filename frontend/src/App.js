import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import CreateSurvey from './pages/CreateSurvey';
import EditSurvey from './pages/EditSurvey';
import FillSurvey from './pages/FillSurvey';
import SurveyResults from './pages/SurveyResults';
import Landing from './pages/Landing';
import './App.css';

const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();
  
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }
  
  return user ? children : <Navigate to="/login" replace />;
};

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/surveys/create" element={<ProtectedRoute><CreateSurvey /></ProtectedRoute>} />
          <Route path="/surveys/:id/edit" element={<ProtectedRoute><EditSurvey /></ProtectedRoute>} />
          <Route path="/surveys/:id/results" element={<ProtectedRoute><SurveyResults /></ProtectedRoute>} />
          <Route path="/s/:id" element={<FillSurvey />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;