import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';

// Layouts
import PublicLayout from './layouts/PublicLayout';
import PortalLayout from './layouts/PortalLayout';
import ProtectedRoute from './layouts/ProtectedRoute';

// Public Pages
import Home from './pages/public/Home';
import Internships from './pages/public/Internships';
import InternshipDetail from './pages/public/InternshipDetail';
import About from './pages/public/About';
import Contact from './pages/public/Contact';
import NotFound from './pages/public/NotFound';

// Auth Pages
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';

// Student Pages
import StudentDashboard from './pages/student/Dashboard';
import StudentBrowse from './pages/student/Browse';
import StudentApplications from './pages/student/Applications';
import MyInternship from './pages/student/MyInternship';
import Certificate from './pages/student/Certificate';
import StudentProfile from './pages/student/Profile';
import StudentSettings from './pages/student/Settings';

// Company Pages
import CompanyDashboard from './pages/company/Dashboard';
import CompanyInternships from './pages/company/Internships';
import CreateInternship from './pages/company/CreateInternship';
import EditInternship from './pages/company/EditInternship';
import CompanyApplications from './pages/company/Applications';
import SelectedStudents from './pages/company/SelectedStudents';
import CompanyProfile from './pages/company/Profile';
import CompanySettings from './pages/company/Settings';

// Admin Pages
import AdminDashboard from './pages/admin/Dashboard';
import AdminStudents from './pages/admin/Students';
import AdminCompanies from './pages/admin/Companies';
import AdminInternships from './pages/admin/Internships';
import AdminExternalInternships from './pages/admin/ExternalInternships';
import AdminApplications from './pages/admin/Applications';
import AdminReports from './pages/admin/Reports';
import AdminSettings from './pages/admin/Settings';

// CSS Imports
import './styles/tokens.css';
import './styles/globals.css';
import './styles/public.css';
import './styles/dashboard.css';
import './styles/forms.css';
import './styles/responsive.css';

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          {/* Public Routes */}
          <Route element={<PublicLayout />}>
            <Route path="/" element={<Home />} />
            <Route path="/internships" element={<Internships />} />
            <Route path="/internships/external/:id" element={<InternshipDetail />} />
            <Route path="/internships/:id" element={<InternshipDetail />} />
            <Route path="/about" element={<About />} />
            <Route path="/contact" element={<Contact />} />
          </Route>

          {/* Standalone Split Auth Pages */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Protected Student Portal */}
          <Route element={<ProtectedRoute allowedRoles={['student']} />}>
            <Route element={<PortalLayout role="student" />}>
              <Route path="/student/dashboard" element={<StudentDashboard />} />
              <Route path="/student/internships" element={<StudentBrowse />} />
              <Route path="/student/applications" element={<StudentApplications />} />
              <Route path="/student/my-internship" element={<MyInternship />} />
              <Route path="/student/certificate/:id" element={<Certificate />} />
              <Route path="/student/profile" element={<StudentProfile />} />
              <Route path="/student/settings" element={<StudentSettings />} />
            </Route>
          </Route>

          {/* Protected Employer Portal */}
          <Route element={<ProtectedRoute allowedRoles={['company']} />}>
            <Route element={<PortalLayout role="company" />}>
              <Route path="/company/dashboard" element={<CompanyDashboard />} />
              <Route path="/company/internships" element={<CompanyInternships />} />
              <Route path="/company/create-internship" element={<CreateInternship />} />
              <Route path="/company/edit-internship/:id" element={<EditInternship />} />
              <Route path="/company/applications" element={<CompanyApplications />} />
              <Route path="/company/selected-students" element={<SelectedStudents />} />
              <Route path="/company/profile" element={<CompanyProfile />} />
              <Route path="/company/settings" element={<CompanySettings />} />
            </Route>
          </Route>

          {/* Protected Administrator Operations Portal */}
          <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
            <Route element={<PortalLayout role="admin" />}>
              <Route path="/admin/dashboard" element={<AdminDashboard />} />
              <Route path="/admin/students" element={<AdminStudents />} />
              <Route path="/admin/companies" element={<AdminCompanies />} />
              <Route path="/admin/internships" element={<AdminInternships />} />
              <Route path="/admin/external-internships" element={<AdminExternalInternships />} />
              <Route path="/admin/applications" element={<AdminApplications />} />
              <Route path="/admin/reports" element={<AdminReports />} />
              <Route path="/admin/settings" element={<AdminSettings />} />
            </Route>
          </Route>

          {/* Fallback & Not Found */}
          <Route path="/404" element={<NotFound />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}
