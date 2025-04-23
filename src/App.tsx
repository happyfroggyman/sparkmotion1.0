
import React, { useEffect, useState } from 'react';
import {
  BrowserRouter as Router,
  Route,
  Routes,
  Navigate
} from 'react-router-dom';
import { useAuth } from './contexts/AuthContext';
// Remove Auth import since we're not using it directly here anymore
// import { Auth } from '@supabase/auth-ui-react';
// import { ThemeSupa } from '@supabase/auth-ui-shared';
import { supabase } from './integrations/supabase/client';
import Dashboard from './pages/Dashboard';
import Students from './pages/Students';
import Classes from './pages/Classes';
import Reports from './pages/Reports';
import Settings from './pages/Settings';
import Payroll from './pages/Payroll';
import Staff from './pages/Staff';
import Inventory from './pages/Inventory';
import Login from './pages/Login';
import SignUp from './pages/SignUp';
import ForgotPassword from './pages/ForgotPassword';
import Profile from './pages/Profile';
import ClassTypes from './pages/ClassTypes';
import ClassScheduling from './pages/ClassScheduling';
import ParentPortal from './pages/ParentPortal';

function App() {
  const { authUser, loading } = useAuth();
  const [showAuth, setShowAuth] = useState(false);

  useEffect(() => {
    const checkFirstTime = async () => {
      if (authUser) {
        const { data, error } = await supabase
          .from('users')
          .select('*')
          .eq('id', authUser?.id)
          .single()

        if (error) {
          console.error("Error fetching user data:", error);
        } else if (!data) {
          setShowAuth(true);
        }
      } else {
        setShowAuth(false);
      }
    };

    checkFirstTime();
  }, [authUser]);

  if (loading) {
    return <div>Loading...</div>;
  }

  return (
    <Router>
      <Routes>
        <Route path="/login" element={authUser ? <Navigate to="/dashboard" /> : <Login />} />
        <Route path="/signup" element={authUser ? <Navigate to="/dashboard" /> : <SignUp />} />
        <Route path="/forgot-password" element={authUser ? <Navigate to="/dashboard" /> : <ForgotPassword />} />
        <Route
          path="/profile"
          element={
            authUser ? (
              <Profile showAuth={showAuth} />
            ) : (
              <Navigate to="/login" />
            )
          }
        />
        <Route path="/dashboard" element={authUser ? <Dashboard /> : <Navigate to="/login" />} />
        <Route path="/students" element={authUser ? <Students /> : <Navigate to="/login" />} />
        <Route path="/classes" element={authUser ? <Classes /> : <Navigate to="/login" />} />
        <Route path="/class-scheduling" element={authUser ? <ClassScheduling /> : <Navigate to="/login" />} />
        <Route path="/reports" element={authUser ? <Reports /> : <Navigate to="/login" />} />
        <Route path="/settings" element={authUser ? <Settings /> : <Navigate to="/login" />} />
        <Route path="/payroll" element={authUser ? <Payroll /> : <Navigate to="/login" />} />
        <Route path="/staff" element={authUser ? <Staff /> : <Navigate to="/login" />} />
        <Route path="/inventory" element={authUser ? <Inventory /> : <Navigate to="/login" />} />
        <Route path="/gym/class-types" element={authUser ? <ClassTypes /> : <Navigate to="/login" />} />
        <Route path="/parent-portal" element={authUser ? <ParentPortal /> : <Navigate to="/login" />} />
        <Route path="/" element={<Navigate to="/dashboard" />} />
      </Routes>
    </Router>
  );
}

export default App;
