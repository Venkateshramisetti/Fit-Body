import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Header from './components/Header/Header';
import Hero from './components/Hero/Hero';
import Footer from './components/Footer/Footer';
import Login from './components/auth/Login';
import Signup from './components/auth/Signup';
import Profile from './components/Profile/Profile';
import About from './components/Layout/About';
import Contact from './components/Layout/Contact';
import { AuthProvider } from './contexts/AuthContext';
import { QuestionnaireProvider } from './contexts/QuestionnaireContext';
import Questionnaire from './components/Questionnaire/Questionnaire';
import ProtectedRoute from './components/auth/ProtectedRoute';
import Notes from './components/Notes/Notes';
import Yoga from './components/Yoga/Yoga';
import Meals from './components/Meals/Meals';
import AIAgent from './components/AIAgent/AIAgent';
import VoiceWakeListener from './components/VoiceWakeListener';
import AgentCreation from './components/Onboarding/AgentCreation';
import GoalSelection from './components/GoalSelection/GoalSelection';
import BulkBody from './components/WorkoutPages/BulkBody';
import CutBody from './components/WorkoutPages/CutBody';
import RecompositionBody from './components/WorkoutPages/RecompositionBody';
import PlanPage from './components/WorkoutPlan/PlanPage';
import LandingPage from './components/LandingPage/LandingPage';
import GeminiChat from './components/ChatBot/GeminiChat';

function App() {
  // Function to render main layout with header and footer
  const MainLayout = ({ children }) => {
    return (
      <>
        <Header />
        <main className="bg-dark text-white">{children}</main>
        <Footer />
      </>
    );
  };

  // Function to render layout without footer for About and Contact pages
  const NoFooterLayout = ({ children }) => {
    return (
      <>
        <Header />
        <main className="bg-dark text-white">{children}</main>
      </>
    );
  };

  return (
    <AuthProvider>
      <QuestionnaireProvider>
        <Router>
          <div className="App">
            <Routes>
              {/* Landing page (shown before login) */}
              <Route path="/" element={
                <MainLayout>
                  <LandingPage />
                </MainLayout>
              } />
              {/* Home page (shown after login) */}
              <Route path="/home" element={
                <ProtectedRoute>
                  <MainLayout>
                    <Hero />
                  </MainLayout>
                </ProtectedRoute>
              } />
              <Route path="/login" element={
                <MainLayout>
                  <Login />
                </MainLayout>
              } />
              <Route path="/signup" element={
                <MainLayout>
                  <Signup />
                </MainLayout>
              } />
              <Route path="/agent-creation" element={
                <ProtectedRoute>
                  <MainLayout>
                    <AgentCreation />
                  </MainLayout>
                </ProtectedRoute>
              } />
              <Route path="/profile" element={
                <ProtectedRoute>
                  <MainLayout>
                    <Profile />
                  </MainLayout>
                </ProtectedRoute>
              } />
              <Route path="/notes" element={
                <ProtectedRoute>
                  <MainLayout>
                    <Notes />
                  </MainLayout>
                </ProtectedRoute>
              } />
              <Route path="/yoga" element={
                <ProtectedRoute>
                  <MainLayout>
                    <Yoga />
                  </MainLayout>
                </ProtectedRoute>
              } />
              <Route path="/meals" element={
                <ProtectedRoute>
                  <MainLayout>
                    <Meals />
                  </MainLayout>
                </ProtectedRoute>
              } />
              <Route path="/about" element={
                <NoFooterLayout>
                  <About />
                </NoFooterLayout>
              } />
              <Route path="/contact" element={
                <NoFooterLayout>
                  <Contact />
                </NoFooterLayout>
              } />
              <Route path="/goals" element={
                <ProtectedRoute>
                  <MainLayout>
                    <GoalSelection />
                  </MainLayout>
                </ProtectedRoute>
              } />
              <Route path="/cut-body" element={
                <ProtectedRoute>
                  <MainLayout>
                    <CutBody />
                  </MainLayout>
                </ProtectedRoute>
              } />
              <Route path="/cut-body-ai" element={
                <ProtectedRoute>
                  <MainLayout>
                    <GoalSelection type="cut" isAI={true} />
                  </MainLayout>
                </ProtectedRoute>
              } />
              <Route path="/bulk-body" element={
                <ProtectedRoute>
                  <MainLayout>
                    <BulkBody />
                  </MainLayout>
                </ProtectedRoute>
              } />
              <Route path="/bulk-body-ai" element={
                <ProtectedRoute>
                  <MainLayout>
                    <GoalSelection type="bulk" isAI={true} />
                  </MainLayout>
                </ProtectedRoute>
              } />
              <Route path="/recomposition-body" element={
                <ProtectedRoute>
                  <MainLayout>
                    <RecompositionBody />
                  </MainLayout>
                </ProtectedRoute>
              } />
              <Route path="/plan/:goalType" element={
                <ProtectedRoute>
                  <MainLayout>
                    <PlanPage />
                  </MainLayout>
                </ProtectedRoute>
              } />
              <Route path="/recomposition-body-ai" element={
                <ProtectedRoute>
                  <MainLayout>
                    <GoalSelection type="recomposition" isAI={true} />
                  </MainLayout>
                </ProtectedRoute>
              } />
              <Route path="/GeminiChat" element={
                <ProtectedRoute>
                  <MainLayout>
                    <GeminiChat />
                  </MainLayout>
                </ProtectedRoute>
              } />
              {/* Default route */}
              <Route path="*" element={<Navigate to="/" />} />
            </Routes>
          </div>
          {/* Questionnaire component is always rendered but only visible when active */}
          <Questionnaire />
          {/* Global AIAgent component - visible on all pages after login */
          }
          <AIAgent />
          {/* Always-on wake listener: no UI, activates agent by greeting */}
          <VoiceWakeListener />
        </Router>
      </QuestionnaireProvider>
    </AuthProvider>
  );
}

export default App;
