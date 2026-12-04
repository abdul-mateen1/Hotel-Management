import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useState } from 'react';
import './App.css';
import { Outlet } from "react-router-dom";
import MainLayout from './layout/MainLayout';
import HomePage from '@/components/public/HomePage';
import Login from '@/components/public/Login';
import MultiForm from "@/components/public/MultiForm";

import DashboardLayout from './layout/DashboardLayout';
import MainPage from "@/components/private/MainPage";
import EmployeeForm from "@/components/private/EmployeeForm";
import { AuthProvider } from './context/AuthContext';
import CustomerDashboardCards from './components/private/CustomerDashboardCards';
import FoodCentre from '@/components/private/FoodCentre';
import FoodAddToCart from '@/components/private/FoodAddToCart';
import PaginatedUsers from '@/components/private/PaginatedUsers';
import PaginatedRooms from '@/components/private/PaginatedRooms';
import Reservations from '@/components/private/Reservations';
import AI from  '@/components/private/AI';


const ProtectedRoute = () => {
  const token = localStorage.getItem("token");
  return token ? <Outlet /> : <Navigate to="/staff/login" replace />;
};

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>

        <Routes>
          <Route element={<MainLayout />}>
            <Route path="/" element={<HomePage />} />
          </Route>

          <Route path="/staff/login" element={<Login />} />
          <Route path="/form" element={<MultiForm />} />

          <Route element={<ProtectedRoute />}>

            <Route path="/dashboard" element={<DashboardLayout />}>
              <Route index element={<CustomerDashboardCards />} />
              <Route path="/dashboard/users" element={<PaginatedUsers />} />
              <Route path="/dashboard/employee-form" element={<EmployeeForm />} />
              <Route path="/dashboard/ai" element={<AI />} />
              <Route path="/dashboard/rooms" element={<PaginatedRooms />} />
              <Route path="/dashboard/reservations" element={<Reservations />} />
              
            </Route>
            <Route path="/food" element={<FoodCentre />} />

          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />

        </Routes>

      </BrowserRouter>
    </AuthProvider>
  )
}